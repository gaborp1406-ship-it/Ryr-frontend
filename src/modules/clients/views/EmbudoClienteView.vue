<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useToast } from 'vue-toastification';
import { obtenerEmbudoCliente } from '../actions/clients.action';
import type { IEmbudoCliente } from '../interfaces/clients.interface';

const route = useRoute();
const router = useRouter();
const toast = useToast();

const cargando = ref(true);
const e = ref<IEmbudoCliente | null>(null);
const chatAbierto = ref(false);

onMounted(async () => {
  try {
    e.value = await obtenerEmbudoCliente(Number(route.params.id));
  } catch (err: any) {
    toast.error(err.message);
  } finally {
    cargando.value = false;
  }
});

// ---------- Formato (desde el texto, sin desfase de zona horaria) ----------
const parse = (v?: string | null) => {
  const m = v?.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  return m ? { y: m[1], mo: m[2], d: m[3], h: +m[4], mi: m[5] } : null;
};
const hora = (p: { h: number; mi: string }) => `${p.h % 12 || 12}:${p.mi} ${p.h < 12 ? 'am' : 'pm'}`;
const corto = (v?: string | null) => { const p = parse(v); return p ? `${p.d}/${p.mo} · ${hora(p)}` : '—'; };
const largo = (v?: string | null) => { const p = parse(v); return p ? `${p.d}/${p.mo}/${p.y} · ${hora(p)}` : '—'; };
const diaLargo = (v: string) => { const p = parse(v)!; return `${+p.d} de ${MESES[+p.mo - 1]} de ${p.y}`; };
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const dia = (v?: string | null) => v?.slice(0, 10) ?? null;
const duracion = (s?: number | null) => {
  if (s == null) return '—';
  const a = Math.abs(s);
  return `${Math.floor(a / 3600)} h ${Math.floor((a % 3600) / 60)} min ${a % 60} s`;
};
const pct = (ok: number, total: number) => (total ? Math.round((ok / total) * 100) : 0);

// ---------- Derivados ----------
const esDirecto = computed(() => /directo/i.test(e.value?.tipo_credito ?? ''));
const neg = computed(() => e.value?.negociacion ?? null);
const cie = computed(() => e.value?.cierre ?? null);
const reu = computed(() => e.value?.reunion ?? null);

const negOk = computed(() => !!neg.value && neg.value.pasos_total > 0 && neg.value.pasos_ok === neg.value.pasos_total);
const cieOk = computed(() => !!cie.value && cie.value.pasos_ok === cie.value.pasos_total);
const reuOk = computed(() => !!reu.value?.realizada_fecha);
const atnOk = computed(() => !!e.value?.atencion.ultima_llamada || (e.value?.atencion.reuniones_historial ?? 0) > 0);

const resultadoTxt = computed(() => {
  const r = neg.value?.resultado;
  if (!r) return null;
  return esDirecto.value ? `Proforma ${r.toLowerCase()}` : r;
});

const completadas = computed(() =>
  [!!e.value?.ingreso, !!e.value?.primer_contacto, reuOk.value, atnOk.value, negOk.value, cieOk.value].filter(Boolean).length
);

const leadVisita = computed(() => {
  const a = dia(e.value?.ingreso), b = dia(reu.value?.fecha_hora);
  if (!a || !b) return '—';
  if (a === b) return 'Mismo día';
  const n = Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
  return `${n} día${n === 1 ? '' : 's'}`;
});

const etapasEmbudo = computed(() => {
  if (!e.value) return [];
  const v = e.value;
  const canal = v.canal_primer_contacto ? `${v.canal_primer_contacto} enviado` : 'Sin contacto';
  return [
    { t: 'Lead (Candidato · Asignación)', s: corto(v.ingreso), ok: !!v.ingreso },
    { t: 'Contacto', s: v.primer_contacto ? `${corto(v.primer_contacto)} · ${canal}` : canal, ok: !!v.primer_contacto, wa: true },
    { t: `Reunión programada${reu.value?.tipo ? ` (${reu.value.tipo})` : ''}`,
      s: reu.value ? `${corto(reu.value.realizada_fecha ?? reu.value.fecha_hora)} · ${reu.value.estado ?? ''}` : 'Sin reunión', ok: reuOk.value },
    { t: 'Atención (Oportunidad)',
      s: v.atencion.ultima_llamada ? `Llamada registrada ${corto(v.atencion.ultima_llamada)}` : 'Sin llamadas registradas', ok: atnOk.value },
    { t: 'Negociación',
      s: neg.value ? [v.tipo_credito, resultadoTxt.value, `${neg.value.pasos_ok}/${neg.value.pasos_total}`].filter(Boolean).join(' · ') : 'Sin negociación',
      ok: negOk.value },
    { t: 'Cierre',
      s: cie.value ? `Formalización ${cie.value.pasos_ok}/${cie.value.pasos_total}${cie.value.fecha ? ` · evidencia ${corto(cie.value.fecha).split(' · ')[0]}` : ''}` : 'Sin cierre',
      ok: cieOk.value },
  ];
});

const anchoEtapa = (i: number) => 100 - i * 10;

// Perfil = primer comentario
const perfil = computed(() => e.value?.notas[0] ?? null);

const telFormateado = computed(() => {
  const t = (e.value?.telefono ?? '').replace(/\D/g, '');
  return t.length === 9 ? `+51 ${t.slice(0, 3)} ${t.slice(3, 6)} ${t.slice(6)}` : e.value?.telefono ?? '';
});
const waLink = computed(() => {
  const t = (e.value?.telefono ?? '').replace(/\D/g, '');
  return t ? `https://wa.me/${t.length === 9 ? '51' + t : t}` : '#';
});

// Conversación: mensajes de WhatsApp + notas internas, con separador por día
const chat = computed(() => {
  if (!e.value) return [];
  const items = [
    ...e.value.whatsapp.map((w) => ({ tipo: 'out', f: w.fecha, m: w.mensaje })),
    ...e.value.notas.map((n) => ({ tipo: 'nt', f: n.fecha, m: n.mensaje })),
  ].sort((a, b) => a.f.localeCompare(b.f));
  const out: { tipo: string; f: string; m: string | null; dd?: string }[] = [];
  let ult = '';
  for (const it of items) {
    if (dia(it.f) !== ult) { ult = dia(it.f)!; out.push({ tipo: 'dd', f: it.f, m: null, dd: diaLargo(it.f) }); }
    out.push(it);
  }
  return out;
});

// Línea de tiempo
const linea = computed(() => {
  if (!e.value) return [];
  const v = e.value;
  const L: { t: string; x?: string; s: string }[] = [];
  if (v.ingreso) L.push({ t: 'Lead ingresa', x: v.fuente ? `(${v.fuente})` : '', s: largo(v.ingreso) });
  if (v.primer_contacto) L.push({ t: `${v.canal_primer_contacto} enviado`, x: '(1.er contacto)', s: largo(v.primer_contacto) });
  if (reu.value) L.push({
    t: `${reu.value.tipo}: ${reu.value.titulo ?? 'Reunión'}`,
    x: reu.value.estado ? `(${reu.value.estado.toLowerCase()})` : '', s: largo(reu.value.realizada_fecha ?? reu.value.fecha_hora),
  });
  if (v.atencion.ultima_llamada) L.push({ t: 'Llamada registrada', s: largo(v.atencion.ultima_llamada) });
  if (neg.value?.proforma_enviada) {
    const r = neg.value.resultado;
    L.push({
      t: 'Proforma enviada' + (r && esDirecto.value ? ` → cliente ${r.toLowerCase()}` : r ? ` → ${r}` : ''),
      x: v.tipo_credito ? `(${v.tipo_credito})` : '', s: 'Etapa Negociación',
    });
  }
  if (cie.value) {
    const pasos = [
      cie.value.abono_inicial && 'Abono de inicial',
      cie.value.firma_minuta && 'firma de minuta',
      cie.value.subida_documentos && 'documentos en Sperant',
    ].filter(Boolean);
    if (pasos.length) L.push({
      t: pasos.join(' → '),
      s: cie.value.fecha ? `${cie.value.fecha_es_real ? 'Cierre' : 'Captura de evidencia'}: ${largo(cie.value.fecha)}${cie.value.fecha_es_real ? '' : '*'}` : '',
    });
  }
  return L;
});

// Tabla "Detalle por etapa"
const filas = computed(() => {
  if (!e.value) return [];
  const v = e.value;
  const des = v.desistio;
  const negDet = neg.value
    ? [`${v.tipo_credito} seleccionado`,
       neg.value.proforma_enviada ? 'proforma enviada (paso 1)' : null,
       neg.value.resultado ? `resultado: ${neg.value.resultado}` : null].filter(Boolean).join('; ') + '.'
    : 'Sin negociación registrada.';
  const cieDet = cie.value
    ? [cie.value.abono_inicial && 'Abono de cuota inicial', cie.value.firma_minuta && 'firma de minuta',
       cie.value.subida_documentos && `subida de documentos a Sperant (${cie.value.documentos} archivo${cie.value.documentos === 1 ? '' : 's'} de evidencia)`]
        .filter(Boolean).join(', ') + '.'
    : 'Sin cierre registrado.';
  return [
    { n: 'Lead · Asignación', tag: v.ingreso ? 'Completada' : 'Pendiente', warn: !v.ingreso, f: corto(v.ingreso), d: `Fuente ${v.fuente ?? '—'}.` },
    { n: 'Contacto', tag: v.primer_contacto ? 'Completada' : 'Pendiente', warn: !v.primer_contacto, f: corto(v.primer_contacto),
      d: v.primer_contacto ? `${v.canal_primer_contacto} enviado; tiempo de contacto ${duracion(v.segundos_primer_contacto)}.` : 'Aún sin contacto.' },
    { n: 'Desistió', tag: des ? 'Desistió' : 'No aplica', warn: true, f: des ? corto(des.fecha) : '—',
      d: des ? `El cliente desistió${des.motivo ? `: ${des.motivo}` : ''}.` : 'El cliente no desistió.' },
    { n: 'Agendar reunión', tag: reu.value?.estado ?? 'Sin reunión', warn: !reuOk.value, f: corto(reu.value?.realizada_fecha ?? reu.value?.fecha_hora),
      d: reu.value ? `Tipo ${reu.value.tipo}, «${reu.value.titulo ?? ''}». ${reu.value.descripcion ?? ''}`.trim() : '—' },
    { n: 'Oportunidad · Atención', tag: atnOk.value ? 'Completada' : 'Pendiente', warn: !atnOk.value, f: corto(v.atencion.ultima_llamada),
      d: `${v.atencion.ultima_llamada ? 'Llamada registrada; ' : ''}${v.atencion.reuniones_historial} reunión${v.atencion.reuniones_historial === 1 ? '' : 'es'} en historial.` },
    { n: 'Negociación', tag: neg.value ? `${neg.value.pasos_ok}/${neg.value.pasos_total} · ${pct(neg.value.pasos_ok, neg.value.pasos_total)} %` : 'Pendiente',
      warn: !negOk.value, f: corto(neg.value?.fecha), d: negDet },
    { n: 'Cierre', tag: cie.value ? `${cie.value.pasos_ok}/${cie.value.pasos_total} · ${pct(cie.value.pasos_ok, cie.value.pasos_total)} %` : 'Pendiente',
      warn: !cieOk.value, f: cie.value?.fecha ? `${cie.value.fecha_es_real ? '' : '~'}${corto(cie.value.fecha)}${cie.value.fecha_es_real ? '' : '*'}` : '—', d: cieDet },
  ];
});

const cicloTxt = computed(() => (e.value?.ciclo_dias != null ? `${cie.value?.fecha_es_real ? '' : '~'}${e.value.ciclo_dias} días${cie.value?.fecha_es_real ? '' : '*'}` : '—'));
const hayAsterisco = computed(() => !!cie.value?.fecha && !cie.value.fecha_es_real);

const descargarPdf = () => {
  const previo = document.title;
  document.title = `Embudo de ventas - ${e.value?.nombre ?? ''}`;
  chatAbierto.value = true;
  setTimeout(() => { window.print(); document.title = previo; }, 100);
};
</script>

<template>
  <div class="embudo">
    <div class="barra noprint">
    
      <button type="button" class="btn pri" :disabled="!e" @click="descargarPdf">Descargar PDF</button>
    </div>

    <p v-if="cargando" class="note">Cargando embudo…</p>
    <p v-else-if="!e" class="note">No se encontró información del embudo para este lead.</p>

    <div v-else class="w">
      <h1>Embudo de ventas · {{ e.nombre }}</h1>
      <div class="sub">
        Proyecto {{ e.proyecto }} · Fuente: {{ e.fuente }}<template v-if="e.tipo_credito"> · {{ e.tipo_credito }}</template>
        · Estado: <span class="tag">{{ e.estado_label }}</span>
      </div>

      <div class="grid kpis">
        <div class="k"><small>Ingreso del lead</small><b>{{ largo(e.ingreso).replace(' am', '').replace(' pm', '') }}</b></div>
        <div class="k"><small>Tiempo a 1.er contacto</small><b>{{ duracion(e.segundos_primer_contacto) }}</b></div>
        <div class="k"><small>Lead → visita</small><b>{{ leadVisita }}</b></div>
        <div class="k"><small>Ciclo lead → cierre{{ hayAsterisco ? '*' : '' }}</small><b>{{ cicloTxt }}</b></div>
        <div class="k"><small>Etapas completadas</small><b>{{ completadas }} / 6</b></div>
      </div>

      <div class="card">
        <h2>Embudo</h2>
        <div class="fn">
          <div v-for="(s, i) in etapasEmbudo" :key="i" class="st" :class="{ off: !s.ok }" :style="{ width: anchoEtapa(i) + '%' }">
            <b>{{ i + 1 }} · {{ s.t }}</b>
            <span>{{ s.s }}</span>
            <template v-if="s.wa && chat.length">
              <br>
              <button class="wb noprint" type="button" :aria-expanded="chatAbierto" @click="chatAbierto = !chatAbierto">
                {{ chatAbierto ? '✖ Cerrar conversación' : '💬 Abrir conversación por WhatsApp' }}
              </button>
            </template>
          </div>
        </div>
        <div class="note">
          Al ser un solo cliente, cada etapa está al 100 %.
          {{ e.desistio ? 'El cliente desistió en este proceso.' : 'La etapa «Desistió» nunca se activó.' }}
        </div>
      </div>

      <div v-if="chatAbierto" class="wp on">
        <div class="wh">
          <span><b>{{ e.nombre }}</b> · {{ telFormateado }}</span>
          <a class="noprint" :href="waLink" target="_blank" rel="noopener">Continuar en WhatsApp ↗</a>
        </div>
        <div class="cb">
          <template v-for="(c, i) in chat" :key="i">
            <div v-if="c.tipo === 'dd'" class="dd">{{ c.dd }}</div>
            <div v-else class="bb" :class="c.tipo">
              <template v-if="c.tipo === 'nt'"><b>Nota interna · {{ hora(parse(c.f)!) }}</b><br>{{ c.m }}</template>
              <template v-else>
                <template v-if="c.m">{{ c.m }}</template>
                <em v-else>WhatsApp enviado</em>
                <small>{{ hora(parse(c.f)!) }} ✓✓</small>
              </template>
            </div>
          </template>
        </div>
      </div>

      <div class="grid two">
        <div class="card">
          <h2>Datos del lead</h2>
          <dl>
            <dt>Nombre</dt><dd>{{ e.nombre }}</dd>
            <dt>DNI</dt><dd>{{ e.dni || '—' }}</dd>
            <dt>Teléfono</dt><dd>{{ e.telefono || '—' }}</dd>
            <dt>Proyecto</dt><dd>{{ e.proyecto }}</dd>
            <dt>Fuente</dt><dd>{{ e.fuente }}</dd>
            <dt>Ingreso</dt><dd>{{ largo(e.ingreso) }}</dd>
          </dl>
          <div v-if="perfil" class="q">
            <b>Perfil (comentario {{ corto(perfil.fecha).replace(' · ', ', ') }}):</b> {{ perfil.mensaje }}
          </div>
        </div>

        <div class="card">
          <h2>Línea de tiempo</h2>
          <ul class="tl">
            <li v-for="(l, i) in linea" :key="i">
              <b>{{ l.t }}</b> <template v-if="l.x">{{ l.x }}</template>
              <small>{{ l.s }}</small>
            </li>
          </ul>
        </div>
      </div>

      <div class="card">
        <h2>Detalle por etapa</h2>
        <div class="tw">
          <table>
            <thead><tr><th>Etapa</th><th>Estado</th><th>Fecha / hora</th><th>Detalle</th></tr></thead>
            <tbody>
              <tr v-for="f in filas" :key="f.n">
                <td>{{ f.n }}</td>
                <td><span class="tag" :class="{ w2: f.warn }">{{ f.tag }}</span></td>
                <td>{{ f.f }}</td>
                <td>{{ f.d }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="hayAsterisco" class="note">
          * Fecha de la última evidencia subida; el sistema aún no marcó el cierre como realizado.
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.embudo{--bg:#f6f8f7;--card:#fff;--tx:#14231c;--mut:#6b7c74;--bd:#e0e8e4;--g1:#10b981;--g2:#047857;--soft:#e8f6ef;--warn:#f59e0b;color:var(--tx);line-height:1.45}
.barra{display:flex;justify-content:space-between;max-width:980px;margin:0 auto 12px}
.btn{border:1px solid var(--bd);background:#fff;color:var(--mut);border-radius:99px;padding:8px 16px;font-size:12px;font-weight:600;cursor:pointer}
.btn.pri{background:#2d8c4a;border-color:#2d8c4a;color:#fff}
.btn:disabled{opacity:.5}
.w{max-width:980px;margin:0 auto}
h1{font-size:22px;margin:0 0 4px}
.sub{color:var(--mut);font-size:14px;margin-bottom:18px}
.grid{display:grid;gap:12px}
.kpis{grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-bottom:18px}
.k{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:12px 14px}
.k small{display:block;color:var(--mut);font-size:11px;text-transform:uppercase;letter-spacing:.04em}
.k b{font-size:19px}
.card{background:var(--card);border:1px solid var(--bd);border-radius:14px;padding:16px;margin-bottom:16px;break-inside:avoid}
h2{font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:0 0 12px;color:var(--g2)}
.fn{display:flex;flex-direction:column;align-items:center;gap:6px}
.st{color:#fff;border-radius:10px;padding:10px 14px;text-align:center;background:linear-gradient(90deg,var(--g1),var(--g2));max-width:100%}
.st.off{background:#f1f5f3;color:var(--mut);border:1px dashed var(--bd)}
.st b{display:block;font-size:14px}.st span{font-size:12px;opacity:.92}
.tw{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:13px;min-width:640px}
th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--bd);vertical-align:top}
th{color:var(--mut);font-size:11px;text-transform:uppercase;letter-spacing:.04em}
.tag{display:inline-block;background:var(--soft);color:var(--g2);border-radius:99px;padding:2px 9px;font-size:11px;font-weight:600;white-space:nowrap}
.tag.w2{background:rgba(245,158,11,.15);color:var(--warn)}
.two{grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-size:13px}
dt{color:var(--mut)}dd{margin:0;font-weight:600}
.q{background:var(--soft);border-radius:10px;padding:10px 12px;font-size:13px;margin-top:10px}
.tl{list-style:none;margin:0;padding:0 0 0 18px;border-left:2px solid var(--g1)}
.tl li{position:relative;padding:0 0 14px 12px;font-size:13px}
.tl li::before{content:"";position:absolute;left:-25px;top:4px;width:10px;height:10px;border-radius:50%;background:var(--g1);border:2px solid var(--card)}
.tl small{color:var(--mut);display:block}
.note{color:var(--mut);font-size:12px;margin-top:8px}
.wb{margin-top:8px;border:0;cursor:pointer;background:#fff;color:#047857;font-weight:700;font-size:12px;border-radius:99px;padding:6px 14px}
.wp{margin-bottom:16px;break-inside:avoid}
.wh{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:#075e54;color:#fff;border-radius:12px 12px 0 0;padding:10px 14px;font-size:13px}
.wh a{background:#25d366;color:#053b2a;text-decoration:none;font-weight:700;border-radius:99px;padding:5px 12px;font-size:12px}
.cb{background:#ece5dd;border-radius:0 0 12px 12px;padding:14px;display:flex;flex-direction:column;gap:8px}
.dd{align-self:center;background:rgba(0,0,0,.12);color:#444;font-size:11px;border-radius:8px;padding:3px 10px}
.bb{max-width:80%;padding:7px 10px;border-radius:10px;font-size:13px;color:#111;box-shadow:0 1px 1px rgba(0,0,0,.12);white-space:pre-wrap}
.bb.out{align-self:flex-end;background:#d9fdd3}
.bb.nt{align-self:center;max-width:92%;background:#fff3c4;font-size:12px}
.bb small{display:block;text-align:right;color:#667;font-size:10px;margin-top:2px}
.bb em{color:#667}

@media print{
  .noprint{display:none !important}
  .embudo{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  table{min-width:0}
}
</style>

<style>
@media print{ @page{size:A4;margin:12mm} }
</style>