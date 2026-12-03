<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useToast } from 'vue-toastification';
import { obtenerEmbudoCliente } from '../actions/clients.action';
// Ajusta estas rutas a donde tengas la API y los tipos de WhatsApp
import { obtenerConversacion } from '../components/whatsapp/whatsapp.action';
import type { IEmbudoCliente } from '../interfaces/clients.interface';
import type { ConversacionWsp, EstadoMensajeWsp } from '../components/whatsapp/whatsapp.action';

const route = useRoute();
const toast = useToast();

const cargando = ref(true);
const e = ref<IEmbudoCliente | null>(null);

// Cerrar el panel con Esc
const onKey = (ev: KeyboardEvent) => {
  if (ev.key === 'Escape') panelAbierto.value = false;
};

onMounted(async () => {
  window.addEventListener('keydown', onKey);
  try {
    e.value = await obtenerEmbudoCliente(Number(route.params.id));
  } catch (err: any) {
    toast.error(err.message);
  } finally {
    cargando.value = false;
  }
});
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));

// ---------- Clases reutilizables ----------
const cardCls = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm';
const h2Cls = 'text-sm font-semibold uppercase tracking-wider text-emerald-700';
const tagCls = 'inline-block whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700';
const tagWarnCls = 'inline-block whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-600';

// Colores del embudo (de más claro a más oscuro, igual que tu HTML)
const COLORES_EMBUDO = ['#6ee7b7', '#34d399', '#10b981', '#059669', '#047857', '#065f46'];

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

// Suma los días de todas las filas de com_leads_etapas cuyo nombre coincida (para la tabla)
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

// Fin de la etapa: si la fila trae `fin` lo usa; si no, el inicio de la siguiente etapa
const finEtapa = (re: RegExp) => {
  const todas = (e.value?.etapas ?? []).filter((x) => x.inicio);
  const propias = todas.filter((x) => re.test(x.etapa));
  if (!propias.length) return null;
  const conFin = propias.map((x) => (x as any).fin as string | undefined).filter(Boolean) as string[];
  if (conFin.length) return conFin.sort()[conFin.length - 1];
  const ult = propias.map((x) => x.inicio as string).sort().slice(-1)[0];
  const sig = todas
    .filter((x) => !re.test(x.etapa) && (x.inicio as string) > ult)
    .map((x) => x.inicio as string)
    .sort()[0];
  return sig ?? null;
};

// Días de una etapa para la llave del embudo ("0 días", "14 días"...)
const diasLlave = (re: RegExp) => {
  const f = (e.value?.etapas ?? []).filter((x) => re.test(x.etapa));
  if (!f.length) return '';
  const n = Math.floor(f.reduce((a, x) => a + x.dias, 0));
  return `${n} día${n === 1 ? '' : 's'}`;
};

// ---------- Derivados ----------
const esDirecto = computed(() => /directo/i.test(e.value?.tipo_credito ?? ''));
const neg = computed(() => e.value?.negociacion ?? null);
const cie = computed(() => e.value?.cierre ?? null);
const reu = computed(() => e.value?.reunion ?? null);
const des = computed(() => e.value?.desistio ?? null);
const wa = computed(() => e.value?.whatsapp ?? { dias_total: 0, dias_con_respuesta: 0, dias: [] });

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

const leadVisita = computed(() => {
  const a = dia(e.value?.ingreso), b = dia(reu.value?.fecha_hora);
  if (!a || !b) return '—';
  if (a === b) return 'Mismo día';
  const n = Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
  return `${n} día${n === 1 ? '' : 's'}`;
});

// Total de días del embudo (suma de todas las etapas)
const totalDias = computed(() => {
  const t = Math.floor((e.value?.etapas ?? []).reduce((a, x) => a + (x.dias ?? 0), 0));
  return t > 0 ? `${t} día${t === 1 ? '' : 's'}` : '';
});

const etapasEmbudo = computed(() => {
  if (!e.value) return [];
  const v = e.value;
  const canal = v.canal_primer_contacto ? `${v.canal_primer_contacto} enviado` : 'Sin contacto';
  const nRep = reu.value?.reprogramaciones ?? 0;

  const reAsig = /asign|candidato/i, reCont = /^contacto/i, reReu = /agendar|reuni/i;
  const reAtn = /atenci|oportunidad/i, reNeg = /negoci/i, reCie = /cierre/i;

  const llave = (re: RegExp) => {
    const ini = inicioEtapa(re);
    if (!ini) return { dias: '', rango: '' };
    const fin = finEtapa(re);
    return { dias: diasLlave(re), rango: `${corto(ini)} → ${fin ? corto(fin) : 'en curso'}` };
  };

  return [
    { t: 'Asignación', s: corto(v.ingreso), ok: !!v.ingreso, ...llave(reAsig) },
    { t: 'Contacto',
      s: v.primer_contacto ? `${corto(v.primer_contacto)} · ${canal}` : canal, ok: contOk.value, ...llave(reCont) },
    { t: 'Agendar reunión',
      s: reu.value
        ? `${corto(reu.value.realizada_fecha ?? reu.value.fecha_hora)} · ${reu.value.estado ?? ''}${reu.value.tipo ? ` · ${reu.value.tipo}` : ''}${nRep ? ` · ${plural(nRep, 'reprogramación', 'reprogramaciones')}` : ''}`
        : 'Sin reunión',
      ok: reuOk.value, ...llave(reReu) },
    { t: 'Atención',
      s: v.atencion.reuniones_historial
        ? plural(v.atencion.reuniones_historial, 'reunión adicional', 'reuniones adicionales')
        : 'Sin reuniones adicionales',
      ok: atnOk.value, ...llave(reAtn) },
    { t: 'Negociación',
      s: neg.value ? [v.tipo_credito, resultadoTxt.value, `${neg.value.pasos_ok}/${neg.value.pasos_total}`].filter(Boolean).join(' · ') : 'Sin negociación',
      ok: negOk.value, ...llave(reNeg) },
    { t: 'Cierre',
      s: cie.value ? `Formalización ${cie.value.pasos_ok}/${cie.value.pasos_total}${cie.value.fecha ? ` · evidencia ${corto(cie.value.fecha).split(' · ')[0]}` : ''}` : 'Sin cierre',
      ok: cieOk.value, ...llave(reCie) },
  ];
});

// Etapa actual = la última completada (lleva el aro verde claro)
const idxActual = computed(() => etapasEmbudo.value.reduce((a, s, i) => (s.ok ? i : a), -1));

const anchoEtapa = (i: number) => 100 - i * 10;
// Posición de la llave: justo a la derecha de cada barra
const posLlave = (i: number) => `calc(50% + ${anchoEtapa(i) / 2}% + 8px)`;

const estiloEtapa = (i: number, ok: boolean) => ({
  width: anchoEtapa(i) + '%',
  ...(ok ? { background: COLORES_EMBUDO[i] } : {}),
});
const claseEtapa = (i: number, ok: boolean) => {
  if (!ok) return 'border border-dashed border-slate-300 bg-slate-100 text-slate-500';
  return [
    i < 2 ? 'text-emerald-900' : 'text-white',
    'shadow-[0_4px_10px_-4px_rgba(6,95,70,.45)]',
    i === idxActual.value ? 'ring-[3px] ring-emerald-200' : '',
  ].join(' ');
};

const iniciales = computed(() =>
  (e.value?.nombre ?? '').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?'
);
const telFormateado = computed(() => {
  const t = (e.value?.telefono ?? '').replace(/\D/g, '');
  return t.length === 9 ? `+51 ${t.slice(0, 3)} ${t.slice(3, 6)} ${t.slice(6)}` : e.value?.telefono ?? '';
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
    <p v-if="cargando" class="mt-2 text-sm text-slate-500">Cargando embudo…</p>
    <p v-else-if="!e" class="mt-2 text-sm text-slate-500">No se encontró información del embudo para este lead.</p>

    <!-- Al abrir el panel, el contenido deja 430px a la derecha y se achica (solo en pantallas grandes) -->
  <div
  v-else
  class="transition-[padding] duration-300 ease-out motion-reduce:transition-none"
  :class="panelAbierto ? 'lg:pr-[430px]' : ''"
> <div class="mx-auto max-w-[1100px]">
      <h1 class="mb-3 text-2xl font-semibold">Embudo de ventas</h1>

      <!-- KPIs -->
      <div class="mb-5 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
        <div class="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
          <small class="block text-[11px] uppercase tracking-wide text-slate-500">Ingreso del lead</small>
          <b class="text-xl">{{ largo(e.ingreso).replace(' am', '').replace(' pm', '') }}</b>
        </div>
        <div class="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
          <small class="block text-[11px] uppercase tracking-wide text-slate-500">Tiempo a 1.er contacto</small>
          <b class="text-xl">{{ duracion(e.segundos_primer_contacto) }}</b>
        </div>
        <div class="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
          <small class="block text-[11px] uppercase tracking-wide text-slate-500">Lead → visita</small>
          <b class="text-xl">{{ leadVisita }}</b>
        </div>
        <div class="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
          <small class="block text-[11px] uppercase tracking-wide text-slate-500">Ciclo lead → cierre{{ hayAsterisco ? '*' : '' }}</small>
          <b class="text-xl">{{ cicloTxt }}</b>
        </div>
        <div class="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
          <small class="block text-[11px] uppercase tracking-wide text-slate-500">Días en etapa actual</small>
          <b class="text-xl">{{ diasTxt(e.dias_etapa_actual) || '—' }}</b>
        </div>
      </div>

      <!-- Embudo -->
      <div :class="[cardCls, 'mb-5 px-5 pb-3 pt-5']">
        <h2 :class="[h2Cls, 'mb-4']">
          Embudo
          <span v-if="totalDias" class="ml-1.5 font-normal normal-case tracking-normal text-slate-500">· total {{ totalDias }}</span>
        </h2>

        <!-- Deja espacio a la derecha para las llaves (menos espacio si el panel está abierto) -->
        <div :class="panelAbierto ? 'mr-[70px]' : 'mr-[70px] xl:mr-[190px]'">
          <div v-for="(s, i) in etapasEmbudo" :key="i" class="relative mb-2">
            <div
              class="mx-auto rounded-xl px-2 py-4 text-center transition-transform hover:scale-[1.02]"
              :class="claseEtapa(i, s.ok)"
              :style="estiloEtapa(i, s.ok)"
            >
              <b class="block text-[15px] tracking-[.01em]">{{ i + 1 }} · {{ s.t }}</b>
             
            </div>

            <!-- Llave a la derecha: días y rango de fechas -->
            <div
              v-if="s.dias"
              class="absolute inset-y-0 flex items-center gap-2.5 whitespace-nowrap"
              :style="{ left: posLlave(i) }"
            >
              <i class="h-full w-3 shrink-0 rounded-r-[10px] border-[2.5px] border-l-0 border-emerald-500"></i>
              <div>
                <b class="block text-[15px] font-bold leading-tight text-emerald-800">{{ s.dias }}</b>
                <small
                  class="mt-0.5 text-[11px] text-slate-500"
                  :class="panelAbierto ? 'hidden' : 'hidden xl:block'"
                >{{ s.rango }}</small>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Datos + línea de tiempo -->
      <div class="mb-5 grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-4">
        <div :class="cardCls">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 :class="h2Cls">Datos del lead</h2>
            <div class="flex flex-wrap gap-1.5">
              <button
                type="button"
                class="rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors"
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
                class="rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors"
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

          <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt class="text-slate-500">Nombre</dt><dd class="font-semibold">{{ e.nombre }}</dd>
            <dt class="text-slate-500">DNI</dt><dd class="font-semibold">{{ e.dni || '—' }}</dd>
            <dt class="text-slate-500">Teléfono</dt><dd class="font-semibold">{{ e.telefono || '—' }}</dd>
            <dt class="text-slate-500">Asesor</dt><dd class="font-semibold">{{ e.asesor || '—' }}</dd>
            <dt class="text-slate-500">Proyecto</dt><dd class="font-semibold">{{ e.proyecto }}</dd>
            <dt class="text-slate-500">Fuente</dt><dd class="font-semibold">{{ e.fuente }}</dd>
            <dt class="text-slate-500">Ingreso</dt><dd class="font-semibold">{{ largo(e.ingreso) }}</dd>
          </dl>

          <div v-if="e.proyectos_interes.length" class="mt-4 text-sm">
            <b>{{ e.cantidad_proyectos_interes === 1 ? 'Proyecto de interés' : `Proyectos de interés (${e.cantidad_proyectos_interes})` }}</b>
            <ul class="mt-1.5">
              <li
                v-for="p in e.proyectos_interes"
                :key="p.id_proyecto"
                class="flex items-center justify-between gap-2.5 border-b border-slate-200 py-2"
              >
                <div class="min-w-0">
                  <span class="flex flex-wrap items-center gap-1.5">
                    {{ p.proyecto }}
                    <span v-if="p.es_principal" :class="tagCls">Principal</span>
                    <span v-if="p.es_cierre" :class="tagCls">Cierre</span>
                  </span>
                  <small class="block text-xs text-slate-500">Agregado {{ largo(p.fecha_creacion) }}</small>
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
          <h2 :class="[h2Cls, 'mb-4']">Línea de tiempo</h2>
          <ul class="ml-1 border-l-2 border-emerald-500 pl-[18px]">
            <li v-for="(l, i) in linea" :key="i" class="relative pb-4 pl-3 text-sm">
              <span class="absolute -left-[27px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"></span>
              <b>{{ l.t }}</b> <template v-if="l.x">{{ l.x }}</template>
              <small class="block text-xs text-slate-500">{{ l.s }}</small>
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
                <td class="border-b border-slate-200 px-2.5 py-2.5 align-top">{{ f.n }}</td>
                <td class="border-b border-slate-200 px-2.5 py-2.5 align-top">
                  <span :class="f.warn ? tagWarnCls : tagCls">{{ f.tag }}</span>
                </td>
                <td class="border-b border-slate-200 px-2.5 py-2.5 align-top">{{ f.f }}</td>
                <td class="border-b border-slate-200 px-2.5 py-2.5 align-top">{{ f.d }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="hayAsterisco" class="mt-2 text-xs text-slate-500">
          * Fecha de la última evidencia subida; el sistema aún no marcó el cierre como realizado.
        </div>
      </div>
    </div>
</div>
    <!-- ======================= PANEL WHATSAPP ======================= -->
    <Teleport to="body">
      <!-- Fondo oscuro: solo en pantallas chicas -->
      <Transition name="ov">
        <div
          v-if="panelAbierto"
          class="fixed inset-0 z-40 bg-black/25 lg:hidden"
          @click="panelAbierto = false"
        ></div>
      </Transition>

      <Transition name="wpp">
        <!-- En pantallas grandes queda debajo de la barra superior (ajusta 76px y 92px a la altura de tu barra) -->
        <aside
          v-if="panelAbierto && e"
          role="dialog"
          aria-label="Conversación de WhatsApp"
          class="fixed right-0 top-0 z-50 flex h-screen w-full flex-col overflow-hidden bg-white shadow-[-6px_0_24px_rgba(0,0,0,.2)]
                 sm:w-[410px] lg:top-[76px] lg:h-[calc(100vh-92px)] lg:rounded-l-2xl"
        >
          <!-- Cabecera -->
          <div class="bg-emerald-800 text-white">
            <div class="flex items-center gap-3 px-4 pb-3 pt-3.5">
              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 text-sm font-bold">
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
            <div class="flex">
              <button
                type="button"
                class="flex-1 border-b-[3px] px-3 py-2.5 text-[11.5px] font-bold uppercase tracking-wider transition-colors"
                :class="tab === 'mensajes' ? 'border-white text-white' : 'border-transparent text-emerald-100 hover:text-white'"
                @click="cambiarTab('mensajes')"
              >
                Mensajes
              </button>
              <button
                type="button"
                class="flex-1 border-b-[3px] px-3 py-2.5 text-[11.5px] font-bold uppercase tracking-wider transition-colors"
                :class="tab === 'dias' ? 'border-white text-white' : 'border-transparent text-emerald-100 hover:text-white'"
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

            <!-- Aquí va tu aviso de "Ventana de 24 h cerrada" / caja de envío, si la tenías -->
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
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
/* Panel: entra deslizando desde la derecha */
.wpp-enter-active,
.wpp-leave-active {
  transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.wpp-enter-from,
.wpp-leave-to {
  transform: translateX(105%);
}

/* Fondo oscuro (móvil) */
.ov-enter-active,
.ov-leave-active {
  transition: opacity 0.35s;
}
.ov-enter-from,
.ov-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .wpp-enter-active,
  .wpp-leave-active,
  .ov-enter-active,
  .ov-leave-active {
    transition: none;
  }
}
</style>