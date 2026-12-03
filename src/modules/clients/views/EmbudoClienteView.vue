<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useToast } from 'vue-toastification';
import { obtenerEmbudoCliente } from '../actions/clients.action';
// Ajusta estas rutas a donde tengas la API y los tipos de WhatsApp
import { obtenerConversacion } from '../components/whatsapp/whatsapp.action';
import type { IEmbudoCliente } from '../interfaces/clients.interface';
import type { ConversacionWsp,EstadoMensajeWsp } from '../components/whatsapp/whatsapp.action';

const route = useRoute();
const toast = useToast();

const cargando = ref(true);
const e = ref<IEmbudoCliente | null>(null);

onMounted(async () => {
  try {
    e.value = await obtenerEmbudoCliente(Number(route.params.id));
  } catch (err: any) {
    toast.error(err.message);
  } finally {
    cargando.value = false;
  }
});

// ---------- Clases reutilizables ----------
const cardCls = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm';
const h2Cls = 'text-[13px] font-semibold uppercase tracking-wider text-emerald-700';
const tagCls = 'inline-block whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700';
const tagWarnCls = 'inline-block whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600';

// ---------- Panel lateral de WhatsApp ----------
type TabPanel = 'mensajes' | 'dias';
const panelAbierto = ref(false);
const tab = ref<TabPanel>('mensajes');
const cargandoChat = ref(false);
const conv = ref<ConversacionWsp | null>(null);
const chatBody = ref<HTMLElement | null>(null);

const cargarConversacion = async () => {
  if (!conv.value) {
    cargandoChat.value = true;
    try {
      conv.value = await obtenerConversacion(Number(route.params.id));
    } catch (err: any) {
      toast.error(err.message ?? 'No se pudo cargar la conversación.');
    } finally {
      cargandoChat.value = false;
    }
  }
  await nextTick();
  if (chatBody.value) chatBody.value.scrollTop = chatBody.value.scrollHeight;
};

const cambiarTab = async (t: TabPanel) => {
  tab.value = t;
  if (t === 'mensajes') await cargarConversacion();
};

// Botones de "Datos del lead": abren el panel en la pestaña indicada (o lo cierran si ya está ahí)
const alternarPanel = async (t: TabPanel) => {
  if (panelAbierto.value && tab.value === t) {
    panelAbierto.value = false;
    return;
  }
  panelAbierto.value = true;
  await cambiarTab(t);
};

const ticks = (s: EstadoMensajeWsp) =>
  ({ ENVIADO: '✓', ENTREGADO: '✓✓', LEIDO: '✓✓', FALLIDO: '⚠', RECIBIDO: '' }[s] ?? '');

// ---------- Formato (desde el texto, sin desfase de zona horaria) ----------
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const parse = (v?: string | null) => {
  const m = v?.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  return m ? { y: m[1], mo: m[2], d: m[3], h: +m[4], mi: m[5] } : null;
};
const hora = (p: { h: number; mi: string }) => `${p.h % 12 || 12}:${p.mi} ${p.h < 12 ? 'am' : 'pm'}`;
const corto = (v?: string | null) => { const p = parse(v); return p ? `${p.d}/${p.mo} · ${hora(p)}` : '—'; };
const largo = (v?: string | null) => { const p = parse(v); return p ? `${p.d}/${p.mo}/${p.y} · ${hora(p)}` : '—'; };
// Funcionan con 'YYYY-MM-DD' y con 'YYYY-MM-DDTHH:MM:SS'
const soloDia = (v: string) => `${v.slice(8, 10)}/${v.slice(5, 7)}`;
const diaLargo = (v: string) => `${+v.slice(8, 10)} de ${MESES[+v.slice(5, 7) - 1]} de ${v.slice(0, 4)}`;
const dia = (v?: string | null) => v?.slice(0, 10) ?? null;
const duracion = (s?: number | null) => {
  if (s == null) return '—';
  const a = Math.abs(s);
  return `${Math.floor(a / 3600)} h ${Math.floor((a % 3600) / 60)} min ${a % 60} s`;
};
const pct = (ok: number, total: number) => (total ? Math.round((ok / total) * 100) : 0);
const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;
const estrellas = (g?: number | null) => (g ? '★'.repeat(g) + '☆'.repeat(5 - g) : '—');
const dinero = (m?: number | null, moneda?: string | null) =>
  m == null ? '' : `${moneda === 'PEN' ? 'S/' : 'US$'} ${Number(m).toLocaleString('es-PE')}`;

// Días enteros
const diasTxt = (d?: number | null) => {
  if (d == null) return '';
  const n = Math.floor(d);
  return n === 0 ? 'hoy' : `${n} día${n === 1 ? '' : 's'}`;
};

// Suma los días de todas las filas de com_leads_etapas cuyo nombre coincida
const diasEtapa = (re: RegExp) => {
  const f = (e.value?.etapas ?? []).filter((x) => re.test(x.etapa));
  if (!f.length) return '';
  const t = diasTxt(f.reduce((a, x) => a + x.dias, 0));
  return t ? ` (${t})` : '';
};

// Fecha de inicio de la etapa (la más temprana en com_leads_etapas cuyo nombre coincida)
const inicioEtapa = (re: RegExp) => {
  const f = (e.value?.etapas ?? []).filter((x) => re.test(x.etapa) && x.inicio);
  if (!f.length) return null;
  return f.map((x) => x.inicio).sort()[0];
};

// ---------- Derivados ----------
const esDirecto = computed(() => /directo/i.test(e.value?.tipo_credito ?? ''));
const neg = computed(() => e.value?.negociacion ?? null);
const cie = computed(() => e.value?.cierre ?? null);
const reu = computed(() => e.value?.reunion ?? null);
const des = computed(() => e.value?.desistio ?? null);
const wa = computed(() => e.value?.whatsapp ?? { dias_total: 0, dias_con_respuesta: 0, dias: [] });
const otras = computed(() => e.value?.atencion.reuniones ?? []);

// ¿Ya pasó el lead por la etapa? Sale de fn_obtener_etapa_actual_lead (progreso_etapas).
// Si la etapa no existe en el progreso, usa el respaldo con los datos de la propia sección.
const etapaOk = (match: RegExp | number, respaldo: boolean) => {
  const f = (e.value?.progreso_etapas ?? []).filter((x) =>
    typeof match === 'number' ? x.id_etapa === match : match.test(x.nombre)
  );
  return f.length ? f.some((x) => x.realizada) : respaldo;
};

const contOk = computed(() => etapaOk(/^contacto/i, !!e.value?.primer_contacto));
const reuOk = computed(() => etapaOk(/agendar|reuni/i, !!reu.value?.realizada_fecha));
const atnOk = computed(() => etapaOk(/atenci|oportunidad/i, (e.value?.atencion.reuniones_historial ?? 0) > 0));
const negOk = computed(() => etapaOk(/negoci/i, !!neg.value && neg.value.pasos_total > 0 && neg.value.pasos_ok === neg.value.pasos_total));
const cieOk = computed(() => etapaOk(7, !!cie.value && cie.value.pasos_ok === cie.value.pasos_total));

const resultadoTxt = computed(() => {
  const r = neg.value?.resultado;
  if (!r) return null;
  return esDirecto.value ? `Proforma ${r.toLowerCase()}` : r;
});

const completadas = computed(() =>
  [!!e.value?.ingreso, contOk.value, reuOk.value, atnOk.value, negOk.value, cieOk.value].filter(Boolean).length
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
  const nRep = reu.value?.reprogramaciones ?? 0;
  return [
    { t: `Asignación${diasEtapa(/asign|candidato/i)}`, s: corto(v.ingreso), ok: !!v.ingreso },
    { t: `Contacto${diasEtapa(/^contacto/i)}`,
      s: v.primer_contacto ? `${corto(v.primer_contacto)} · ${canal}` : canal, ok: contOk.value },
    { t: `Agendar reunión${diasEtapa(/agendar|reuni/i)}`,
      s: reu.value
        ? `${corto(reu.value.realizada_fecha ?? reu.value.fecha_hora)} · ${reu.value.estado ?? ''}${reu.value.tipo ? ` · ${reu.value.tipo}` : ''}${nRep ? ` · ${plural(nRep, 'reprogramación', 'reprogramaciones')}` : ''}`
        : 'Sin reunión',
      ok: reuOk.value },
    { t: `Atención${diasEtapa(/atenci|oportunidad/i)}`,
      s: v.atencion.reuniones_historial
        ? plural(v.atencion.reuniones_historial, 'reunión adicional', 'reuniones adicionales')
        : 'Sin reuniones adicionales',
      ok: atnOk.value },
    { t: `Negociación${diasEtapa(/negoci/i)}`,
      s: neg.value ? [v.tipo_credito, resultadoTxt.value, `${neg.value.pasos_ok}/${neg.value.pasos_total}`].filter(Boolean).join(' · ') : 'Sin negociación',
      ok: negOk.value },
    { t: `Cierre${diasEtapa(/cierre/i)}`,
      s: cie.value ? `Formalización ${cie.value.pasos_ok}/${cie.value.pasos_total}${cie.value.fecha ? ` · evidencia ${corto(cie.value.fecha).split(' · ')[0]}` : ''}` : 'Sin cierre',
      ok: cieOk.value },
  ];
});

const anchoEtapa = (i: number) => 100 - i * 10;

// Perfil = primer comentario
const perfil = computed(() => e.value?.notas[0] ?? null);

const iniciales = computed(() =>
  (e.value?.nombre ?? '').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?'
);
const telFormateado = computed(() => {
  const t = (e.value?.telefono ?? '').replace(/\D/g, '');
  return t.length === 9 ? `+51 ${t.slice(0, 3)} ${t.slice(3, 6)} ${t.slice(6)}` : e.value?.telefono ?? '';
});
const waLink = computed(() => {
  const t = (e.value?.telefono ?? '').replace(/\D/g, '');
  return t ? `https://wa.me/${t.length === 9 ? '51' + t : t}` : '#';
});

// Mensajes del panel con separador por día
const mensajesChat = computed(() => {
  const out: { key: string; dd?: string; m?: ConversacionWsp['mensajes'][number] }[] = [];
  let ult = '';
  for (const m of conv.value?.mensajes ?? []) {
    const d = m.fecha_creacion.slice(0, 10);
    if (d !== ult) { ult = d; out.push({ key: `dd-${d}`, dd: diaLargo(d) }); }
    out.push({ key: m.id, m });
  }
  return out;
});

// Línea de tiempo (todos los eventos, ordenados por fecha y hora)
const linea = computed(() => {
  if (!e.value) return [];
  const v = e.value;
  const L: { k: string; t: string; x?: string; s: string }[] = [];

  if (v.ingreso) L.push({ k: v.ingreso, t: 'Lead ingresa', x: v.fuente ? `(${v.fuente})` : '', s: largo(v.ingreso) });

  // Cada contacto / reunión, uno por uno
  for (const ev of v.eventos ?? []) {
    L.push({ k: ev.fecha, t: ev.tipo, x: ev.detalle ? `(${ev.detalle})` : '', s: largo(ev.fecha) });
  }

  if (neg.value?.proforma_enviada) {
    const r = neg.value.resultado;
    L.push({
      k: neg.value.fecha,
      t: 'Proforma enviada' + (r && esDirecto.value ? ` → cliente ${r.toLowerCase()}` : r ? ` → ${r}` : ''),
      x: v.tipo_credito ? `(${v.tipo_credito})` : '', s: largo(neg.value.fecha),
    });
  }
  if (cie.value) {
    const pasos = [
      cie.value.abono_inicial && 'Abono de inicial',
      cie.value.firma_minuta && 'firma de minuta',
      cie.value.subida_documentos && 'documentos en Sperant',
    ].filter(Boolean);
    if (pasos.length) L.push({
      k: cie.value.fecha ?? '9999',
      t: pasos.join(' → '),
      s: cie.value.fecha ? `${cie.value.fecha_es_real ? 'Cierre' : 'Captura de evidencia'}: ${largo(cie.value.fecha)}${cie.value.fecha_es_real ? '' : '*'}` : '',
    });
  }
  if (des.value) L.push({
    k: des.value.fecha,
    t: `Desistió${des.value.etapa ? ` en ${des.value.etapa}` : ''}`,
    x: des.value.motivo ? `(${des.value.motivo})` : '',
    s: largo(des.value.fecha),
  });

  return L.sort((a, b) => a.k.localeCompare(b.k));
});

// Tabla "Detalle por etapa" · la fecha es el inicio de la etapa (com_leads_etapas)
const filas = computed(() => {
  if (!e.value) return [];
  const v = e.value;
  const negDet = neg.value
    ? [`${v.tipo_credito} seleccionado`,
       neg.value.proforma_enviada ? 'proforma enviada (paso 1)' : null,
       neg.value.resultado ? `resultado: ${neg.value.resultado}` : null].filter(Boolean).join('; ') + '.'
    : 'Sin negociación registrada.';
  const cieDet = cie.value
    ? [cie.value.abono_inicial && 'Abono de cuota inicial', cie.value.firma_minuta && 'firma de minuta',
       cie.value.subida_documentos && `subida de documentos a Sperant (${plural(cie.value.documentos, 'archivo', 'archivos')} de evidencia)`]
        .filter(Boolean).join(', ') + '.'
      + (cie.value.proyecto ? ` Proyecto ${cie.value.proyecto}${cie.value.numero_departamento ? `, dpto. ${cie.value.numero_departamento}` : ''}${cie.value.monto_departamento != null ? `, ${dinero(cie.value.monto_departamento, cie.value.moneda)}` : ''}.` : '')
    : 'Sin cierre registrado.';
  const nOtras = v.atencion.reuniones_historial;
  return [
    { n: 'Lead · Asignación', tag: v.ingreso ? 'Completada' : 'Pendiente', warn: !v.ingreso,
      f: corto(inicioEtapa(/asign|candidato/i) ?? v.ingreso),
      d: `Fuente ${v.fuente ?? '—'}. Asesor ${v.asesor ?? '—'}.` },
    { n: 'Contacto', tag: contOk.value ? 'Completada' : 'Pendiente', warn: !contOk.value,
      f: corto(inicioEtapa(/^contacto/i)),
      d: v.primer_contacto
        ? `${v.canal_primer_contacto} enviado; tiempo de contacto ${duracion(v.segundos_primer_contacto)}. WhatsApp: ${plural(wa.value.dias_total, 'día', 'días')} de conversación.`
        : 'Aún sin contacto.' },
    { n: 'Desistió', tag: des.value ? 'Desistió' : 'No aplica', warn: true, f: des.value ? corto(des.value.fecha) : '—',
      d: des.value ? `El cliente desistió${des.value.etapa ? ` en ${des.value.etapa}` : ''}${des.value.motivo ? `: ${des.value.motivo}` : ''}.` : 'El cliente no desistió.' },
    { n: 'Agendar reunión', tag: reu.value?.estado ?? 'Sin reunión', warn: !reuOk.value,
      f: corto(inicioEtapa(/agendar|reuni/i)),
      d: reu.value
        ? `Tipo ${reu.value.tipo}, «${reu.value.titulo ?? ''}». ${reu.value.descripcion ?? ''}${reu.value.reprogramaciones ? ` ${plural(reu.value.reprogramaciones, 'reprogramación', 'reprogramaciones')}.` : ''}`.trim()
        : '—' },
    { n: 'Oportunidad · Atención', tag: atnOk.value ? 'Completada' : 'Pendiente', warn: !atnOk.value,
      f: corto(inicioEtapa(/atenci|oportunidad/i)),
      d: nOtras ? `${plural(nOtras, 'reunión adicional', 'reuniones adicionales')}.` : 'Sin reuniones adicionales.' },
    { n: 'Negociación', tag: neg.value ? `${neg.value.pasos_ok}/${neg.value.pasos_total} · ${pct(neg.value.pasos_ok, neg.value.pasos_total)} %` : 'Pendiente',
      warn: !negOk.value, f: corto(inicioEtapa(/negoci/i)), d: negDet },
    { n: 'Cierre', tag: cie.value ? `${cie.value.pasos_ok}/${cie.value.pasos_total} · ${pct(cie.value.pasos_ok, cie.value.pasos_total)} %` : 'Pendiente',
      warn: !cieOk.value, f: corto(inicioEtapa(/cierre/i)), d: cieDet },
  ];
});

const cicloTxt = computed(() => (e.value?.ciclo_dias != null ? `${cie.value?.fecha_es_real ? '' : '~'}${e.value.ciclo_dias} días${cie.value?.fecha_es_real ? '' : '*'}` : '—'));
const hayAsterisco = computed(() => !!cie.value?.fecha && !cie.value.fecha_es_real);
</script>

<template>
  <div class="leading-snug text-slate-900">
    <p v-if="cargando" class="mt-2 text-xs text-slate-500">Cargando embudo…</p>
    <p v-else-if="!e" class="mt-2 text-xs text-slate-500">No se encontró información del embudo para este lead.</p>

    <div
      v-else
      class="flex flex-col items-start gap-4 lg:flex-row"
      :class="panelAbierto ? 'max-w-[1500px]' : 'mx-auto max-w-[980px]'"
    >
      <!-- ======================= CONTENIDO ======================= -->
      <div class="w-full min-w-0 flex-1">
        <h1 class="mb-1 text-[22px] font-semibold">Embudo de ventas </h1>
      

        <!-- KPIs -->
        <div class="mb-[18px] grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
          <div class="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
            <small class="block text-[11px] uppercase tracking-wide text-slate-500">Ingreso del lead</small>
            <b class="text-[19px]">{{ largo(e.ingreso).replace(' am', '').replace(' pm', '') }}</b>
          </div>
          <div class="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
            <small class="block text-[11px] uppercase tracking-wide text-slate-500">Tiempo a 1.er contacto</small>
            <b class="text-[19px]">{{ duracion(e.segundos_primer_contacto) }}</b>
          </div>
          <div class="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
            <small class="block text-[11px] uppercase tracking-wide text-slate-500">Lead → visita</small>
            <b class="text-[19px]">{{ leadVisita }}</b>
          </div>
          <div class="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
            <small class="block text-[11px] uppercase tracking-wide text-slate-500">Ciclo lead → cierre{{ hayAsterisco ? '*' : '' }}</small>
            <b class="text-[19px]">{{ cicloTxt }}</b>
          </div>
          <div class="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
            <small class="block text-[11px] uppercase tracking-wide text-slate-500">Días en etapa actual</small>
            <b class="text-[19px]">{{ diasTxt(e.dias_etapa_actual) || '—' }}</b>
          </div>
          
        </div>

        <!-- Embudo -->
        <div :class="[cardCls, 'mb-4']">
          <h2 :class="[h2Cls, 'mb-3']">Embudo</h2>
          <div class="flex flex-col items-center gap-1.5">
            <div
              v-for="(s, i) in etapasEmbudo"
              :key="i"
              class="max-w-full rounded-[10px] px-3.5 py-2.5 text-center"
              :class="s.ok
                ? 'bg-gradient-to-r from-emerald-500 to-emerald-700 text-white'
                : 'border border-dashed border-slate-300 bg-slate-100 text-slate-500'"
              :style="{ width: anchoEtapa(i) + '%' }"
            >
              <b class="block text-sm">{{ i + 1 }} · {{ s.t }}</b>
              <span class="text-xs opacity-90">{{ s.s }}</span>
            </div>
          </div>
         
        </div>

        <!-- Datos + línea de tiempo -->
        <div class="mb-4 grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-3">
          <div :class="cardCls">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 :class="h2Cls">Datos del lead</h2>
              <div class="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  class="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors"
                  :class="panelAbierto && tab === 'dias'
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-white text-emerald-700 hover:bg-emerald-50'"
                  :aria-expanded="panelAbierto && tab === 'dias'"
                  @click="alternarPanel('dias')"
                >
                  Resumen por día ({{ wa.dias_total }})
                </button>
                <button
                  type="button"
                  class="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors"
                  :class="panelAbierto && tab === 'mensajes'
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-white text-emerald-700 hover:bg-emerald-50'"
                  :aria-expanded="panelAbierto && tab === 'mensajes'"
                  @click="alternarPanel('mensajes')"
                >
                  Ver conversación
                </button>
              </div>
            </div>

            <dl class="grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-1.5 text-[13px]">
              <dt class="text-slate-500">Nombre</dt><dd class="font-semibold">{{ e.nombre }}</dd>
              <dt class="text-slate-500">DNI</dt><dd class="font-semibold">{{ e.dni || '—' }}</dd>
              <dt class="text-slate-500">Teléfono</dt><dd class="font-semibold">{{ e.telefono || '—' }}</dd>
              <dt class="text-slate-500">Asesor</dt><dd class="font-semibold">{{ e.asesor || '—' }}</dd>
              <dt class="text-slate-500">Proyecto</dt><dd class="font-semibold">{{ e.proyecto }}</dd>
              <dt class="text-slate-500">Fuente</dt><dd class="font-semibold">{{ e.fuente }}</dd>
              <dt class="text-slate-500">Ingreso</dt><dd class="font-semibold">{{ largo(e.ingreso) }}</dd>
            </dl>

            <div v-if="e.proyectos_interes.length" class="mt-3 text-[13px]">
              <b>{{ e.cantidad_proyectos_interes === 1 ? 'Proyecto de interés' : `Proyectos de interés (${e.cantidad_proyectos_interes})` }}</b>
              <ul class="mt-1.5">
                <li
                  v-for="p in e.proyectos_interes"
                  :key="p.id_proyecto"
                  class="flex items-center justify-between gap-2.5 border-b border-slate-200 py-1.5"
                >
                  <div class="min-w-0">
                    <span class="flex flex-wrap items-center gap-1.5">
                      {{ p.proyecto }}
                      <span v-if="p.es_principal" :class="tagCls">Principal</span>
                      <span v-if="p.es_cierre" :class="tagCls">Cierre</span>
                    </span>
                    <small class="block text-[11px] text-slate-500">Agregado {{ largo(p.fecha_creacion) }}</small>
                  </div>
                  <span
                    class="whitespace-nowrap tracking-widest text-amber-500"
                    :title="p.grado_interes ? `Grado de interés ${p.grado_interes}/5` : 'Sin grado'"
                  >{{ estrellas(p.grado_interes) }}</span>
                </li>
              </ul>
            </div>

           
          </div>

          <div :class="cardCls">
            <h2 :class="[h2Cls, 'mb-3']">Línea de tiempo</h2>
            <ul class="border-l-2 border-emerald-500 pl-[18px]">
              <li v-for="(l, i) in linea" :key="i" class="relative pb-3.5 pl-3 text-[13px]">
                <span class="absolute -left-6 top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"></span>
                <b>{{ l.t }}</b> <template v-if="l.x">{{ l.x }}</template>
                <small class="block text-slate-500">{{ l.s }}</small>
              </li>
            </ul>
          </div>
        </div>

        <!-- Detalle por etapa -->
        <div :class="[cardCls, 'mb-4']">
          <h2 :class="[h2Cls, 'mb-3']">Detalle por etapa</h2>
          <div class="overflow-x-auto">
            <table class="w-full min-w-[640px] border-collapse text-[13px]">
              <thead>
                <tr class="text-left text-[11px] uppercase tracking-wide text-slate-500">
                  <th class="border-b border-slate-200 px-2.5 py-2 font-medium">Etapa</th>
                  <th class="border-b border-slate-200 px-2.5 py-2 font-medium">Estado</th>
                  <th class="border-b border-slate-200 px-2.5 py-2 font-medium">Inicio de etapa</th>
                  <th class="border-b border-slate-200 px-2.5 py-2 font-medium">Detalle</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="f in filas" :key="f.n">
                  <td class="border-b border-slate-200 px-2.5 py-2 align-top">{{ f.n }}</td>
                  <td class="border-b border-slate-200 px-2.5 py-2 align-top">
                    <span :class="f.warn ? tagWarnCls : tagCls">{{ f.tag }}</span>
                  </td>
                  <td class="border-b border-slate-200 px-2.5 py-2 align-top">{{ f.f }}</td>
                  <td class="border-b border-slate-200 px-2.5 py-2 align-top">{{ f.d }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-if="hayAsterisco" class="mt-2 text-xs text-slate-500">
            * Fecha de la última evidencia subida; el sistema aún no marcó el cierre como realizado.
          </div>
        </div>
      </div>

      <!-- ======================= PANEL WHATSAPP ======================= -->
      <aside
        v-if="panelAbierto"
        class="flex h-[75vh] w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl lg:sticky lg:top-3 lg:h-[calc(100vh-1.5rem)] lg:w-[460px]"
      >
        <!-- Cabecera -->
        <div class="bg-[#075e54] text-white">
          <div class="flex items-center gap-3 px-4 py-3">
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 text-sm font-semibold">
              {{ iniciales }}
            </div>
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm font-semibold">{{ e.nombre }}</div>
              <div class="truncate text-xs text-emerald-100">{{ telFormateado || 'Sin teléfono' }}</div>
            </div>
          
            <button
              type="button"
              class="rounded-full p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
              aria-label="Cerrar panel"
              @click="panelAbierto = false"
            >
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- Pestañas -->
          <div class="flex px-2">
            <button
              type="button"
              class="flex-1 border-b-2 px-3 py-2.5 text-xs font-semibold uppercase tracking-wide transition-colors"
              :class="tab === 'mensajes' ? 'border-white text-white' : 'border-transparent text-emerald-200 hover:text-white'"
              @click="cambiarTab('mensajes')"
            >
              Mensajes
            </button>
            <button
              type="button"
              class="flex-1 border-b-2 px-3 py-2.5 text-xs font-semibold uppercase tracking-wide transition-colors"
              :class="tab === 'dias' ? 'border-white text-white' : 'border-transparent text-emerald-200 hover:text-white'"
              @click="cambiarTab('dias')"
            >
              Resumen por día
            </button>
          </div>
        </div>

        <!-- Pestaña: mensajes -->
        <template v-if="tab === 'mensajes'">
          <div ref="chatBody" class="flex flex-1 flex-col gap-1.5 overflow-y-auto bg-[#efeae2] px-4 py-4">
            <div v-if="cargandoChat" class="flex flex-1 items-center justify-center text-xs text-slate-500">
              Cargando conversación…
            </div>
            <div v-else-if="!mensajesChat.length" class="flex flex-1 items-center justify-center text-xs text-slate-500">
              Este lead no tiene mensajes.
            </div>

            <template v-for="it in mensajesChat" :key="it.key">
              <div
                v-if="it.dd"
                class="my-2 self-center rounded-lg bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-600 shadow-sm"
              >
                {{ it.dd }}
              </div>

              <div
                v-else-if="it.m"
                class="max-w-[82%] break-words whitespace-pre-wrap rounded-lg px-3 py-1.5 text-[13px] text-slate-900 shadow-sm"
                :class="it.m.direccion === 'SALIENTE'
                  ? 'self-end rounded-tr-none bg-[#d9fdd3]'
                  : 'self-start rounded-tl-none bg-white'"
              >
                <img
                  v-if="it.m.media_url && /^image/.test(it.m.media_mime ?? '')"
                  :src="it.m.media_url"
                  alt=""
                  class="mb-1 block max-w-full rounded-md"
                />
                <video
                  v-else-if="it.m.media_url && /^video/.test(it.m.media_mime ?? '')"
                  :src="it.m.media_url"
                  controls
                  class="mb-1 block max-w-full rounded-md"
                />
                <div
                  v-else-if="it.m.tiene_archivo || it.m.tipo !== 'text'"
                  class="mb-1 flex items-center gap-1.5 text-xs text-slate-500"
                >
                  <svg class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13" />
                  </svg>
                  <span class="truncate">{{ it.m.media_nombre || it.m.tipo }}</span>
                </div>

                <div v-if="it.m.contenido">{{ it.m.contenido }}</div>

                <div
                  class="mt-0.5 flex items-center justify-end gap-1 text-[10px]"
                  :class="it.m.estado === 'FALLIDO' ? 'text-red-600' : it.m.estado === 'LEIDO' ? 'text-sky-500' : 'text-slate-500'"
                >
                  <span>{{ hora(parse(it.m.fecha_creacion)!) }}</span>
                  <span v-if="it.m.direccion === 'SALIENTE'">{{ ticks(it.m.estado) }}</span>
                </div>
              </div>
            </template>
          </div>

          <div v-if="conv && !conv.ventana_abierta" class="border-t border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-800">
            Ventana de 24 h cerrada: solo se pueden enviar plantillas.
          </div>
        </template>

        <!-- Pestaña: resumen por día -->
        <div v-else class="flex-1 overflow-y-auto bg-slate-50 p-4">
          <div class="mb-4 grid grid-cols-3 gap-2">
            <div class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-center">
              <div class="text-xl font-semibold">{{ wa.dias_total }}</div>
              <div class="text-[11px] uppercase tracking-wide text-slate-500">Días</div>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-center">
              <div class="text-xl font-semibold text-emerald-600">{{ wa.dias_con_respuesta }}</div>
              <div class="text-[11px] uppercase tracking-wide text-slate-500">Cliente respondió</div>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-center">
              <div class="text-xl font-semibold text-amber-500">{{ wa.dias_total - wa.dias_con_respuesta }}</div>
              <div class="text-[11px] uppercase tracking-wide text-slate-500">Solo asesor</div>
            </div>
          </div>

          <p v-if="!wa.dias.length" class="py-8 text-center text-xs text-slate-500">
            Aún no hay días de conversación.
          </p>

          <ul v-else class="flex flex-col gap-2">
            <li
              v-for="d in [...wa.dias].reverse()"
              :key="d.fecha"
              class="rounded-xl border border-slate-200 bg-white px-3.5 py-3"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-[13px] font-semibold">{{ diaLargo(d.fecha) }}</span>
                <span :class="d.cliente_respondio ? tagCls : tagWarnCls">
                  {{ d.cliente_respondio ? 'Cliente respondió' : 'Solo asesor' }}
                </span>
              </div>
              <div v-if="d.primer_mensaje" class="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
                Primer mensaje:
                <span
                  class="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                  :class="d.primer_mensaje === 'SALIENTE' ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700'"
                >
                  {{ d.primer_mensaje === 'SALIENTE' ? 'Asesor' : 'Cliente' }}
                </span>
                <span v-if="parse(d.hora_primer_mensaje)">{{ hora(parse(d.hora_primer_mensaje)!) }}</span>
              </div>
              <div class="mt-1.5 flex gap-4 text-xs text-slate-500">
                <span>Cliente: <b class="text-slate-800">{{ d.mensajes_cliente }}</b></span>
                <span>Asesor: <b class="text-slate-800">{{ d.mensajes_asesor }}</b></span>
              </div>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  </div>
</template>