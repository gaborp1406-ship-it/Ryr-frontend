<template>
  <Teleport to="body">
    <!-- Pestaña lateral para abrir el chat -->
    <Transition name="tab">
      <button v-if="!abierto" type="button" title="Abrir chat de WhatsApp" aria-label="Abrir chat de WhatsApp"
        class="group fixed right-0 top-1/2 z-40 flex -translate-y-1/2 flex-col items-center gap-2.5 rounded-l-2xl bg-emerald-700 px-2.5 py-4 text-white shadow-[-4px_0_16px_rgba(0,0,0,.18)] transition-all duration-200 hover:bg-emerald-800 hover:pr-4"
        @click="abrir">
        <span v-if="noLeidos > 0"
          class="absolute -left-2 -top-2 grid h-6 min-w-6 place-items-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white shadow ring-2 ring-white">
          {{ noLeidos > 99 ? '99+' : noLeidos }}
        </span>
        <svg viewBox="0 0 24 24" class="h-5 w-5" fill="currentColor" aria-hidden="true">
          <path
            d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.2 1.4 2.5 1.5.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l2 .9c.3.1.5.2.5.3.1.2.1.7-.1 1.2Z" />
        </svg>
        <span class="flex flex-col items-center text-[11px] font-bold leading-[1.15] uppercase">
          <span v-for="(l, i) in 'WHATSAPP'" :key="i">{{ l }}</span>
        </span>
      </button>
    </Transition>

    <!-- Fondo oscuro: solo en pantallas chicas -->
    <Transition name="ov">
      <div v-if="abierto" class="fixed inset-0 z-40 bg-black/25 lg:hidden" @click="cerrar"></div>
    </Transition>

    <!-- Panel -->
    <Transition name="wpp">
      <aside v-if="abierto" role="dialog" aria-label="Conversación de WhatsApp" class="fixed right-0 top-0 z-50 flex h-screen w-full flex-col overflow-hidden bg-white shadow-[-6px_0_24px_rgba(0,0,0,.2)]
               sm:w-[410px] lg:top-[76px] lg:h-[calc(100vh-92px)] lg:rounded-l-2xl">
        <!-- Cabecera -->
        <div class="bg-emerald-800 text-white">
          <div class="flex items-center gap-3 px-4 py-3.5">
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 text-sm font-bold">
              {{ iniciales }}
            </div>
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm font-semibold">{{ titulo }}</div>
              <div class="flex items-center gap-1.5 truncate text-xs text-emerald-100">
                <template v-if="soloLectura">
                  <svg class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"
                    stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round"
                      d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
                  </svg>
                  Chat de {{ nombreAsesor || 'asesor' }} · solo lectura
                </template>
                <template v-else>
                  <span class="h-2 w-2 shrink-0 rounded-full"
                    :class="ventanaAbierta ? 'bg-emerald-300' : 'bg-amber-400'"></span>
                  {{ ventanaAbierta ? 'Ventana de 24 h abierta' : 'Ventana de 24 h cerrada' }}
                </template>
              </div>
            </div>
            <button type="button" class="rounded-full p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
              aria-label="Cerrar panel" @click="cerrar">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <!-- Mensajes -->
        <div ref="contenedor" @scroll="alScroll"
          class="flex flex-1 flex-col gap-1.5 overflow-y-auto bg-[#efeae2] px-4 py-4">
          <div v-if="cargando" class="flex flex-1 items-center justify-center text-xs text-slate-500">
            Cargando conversación…
          </div>
          <div v-else-if="!items.length" class="flex flex-1 items-center justify-center text-xs text-slate-500">
            Aún no hay mensajes con este cliente.
          </div>

          <template v-for="item in items" :key="item.key">
            <div v-if="item.tipo === 'fecha'"
              class="my-2 self-center rounded-lg bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-600 shadow-sm">
              {{ item.label }}
            </div>

            <div v-else class="max-w-[82%] break-words rounded-lg px-3 py-1.5 text-[13px] text-slate-900 shadow-sm"
              :class="[
                item.msg.direccion === 'SALIENTE'
                  ? 'self-end rounded-tr-none bg-[#d9fdd3]'
                  : 'self-start rounded-tl-none bg-white',
                item.msg.estado === 'FALLIDO' ? '!bg-red-50' : '',
              ]">
              <WhatsappMedia v-if="item.msg.tiene_archivo || item.msg.media_url" :id-mensaje="item.msg.id"
                :mime="item.msg.media_mime" :nombre="item.msg.media_nombre" :url="item.msg.media_url"
                :tiene-archivo="item.msg.tiene_archivo" />

              <div v-if="item.msg.contenido" class="whitespace-pre-wrap">{{ item.msg.contenido }}</div>

              <div class="mt-0.5 flex items-center justify-end gap-1 text-[10px]" :class="item.msg.estado === 'FALLIDO'
                ? 'text-red-600'
                : item.msg.estado === 'LEIDO' ? 'text-sky-500' : 'text-slate-500'">
                <span>{{ hora(item.msg.fecha_creacion) }}</span>
                <span v-if="item.msg.direccion === 'SALIENTE'" :title="item.msg.error || item.msg.estado">
                  {{ tick(item.msg.estado) }}
                </span>
              </div>
              <div v-if="item.msg.estado === 'FALLIDO' && item.msg.error" class="mt-0.5 text-[11px] text-red-700">
                {{ item.msg.error }}
              </div>
            </div>
          </template>
          <button v-if="nuevosSinVer > 0" type="button"
            class="sticky bottom-2 z-10 self-center rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white shadow-lg transition hover:bg-emerald-700"
            @click="verNuevos">
            ↓ {{ nuevosSinVer }} {{ nuevosSinVer === 1 ? 'mensaje nuevo' : 'mensajes nuevos' }}
          </button>
        </div>
        <template v-if="!soloLectura">
          <!-- Error general -->
          <div v-if="error" class="flex items-center justify-between gap-3 bg-red-100 px-4 py-2 text-xs text-red-800">
            <span>{{ error }}</span>
            <button type="button" class="font-semibold underline" @click="error = ''">Cerrar</button>
          </div>

          <!-- Ventana de 24 h cerrada -->
          <div v-if="!cargando && !ventanaAbierta"
            class="flex flex-wrap items-center justify-between gap-3 bg-amber-100 px-4 py-2.5 text-xs text-amber-800">
            <div class="min-w-0 flex-1">
              Pasaron más de 24 horas desde el último mensaje del cliente (o aún no te ha escrito).
            </div>
            <div class="flex shrink-0 items-center gap-3">
              <button type="button"
                class="rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="enviando" @click="enviarSaludoClick">
                {{ enviando ? 'Enviando…' : 'Enviar saludo' }}
              </button>
              <button type="button" class="font-semibold underline" @click="alternarPlantillas">
                {{ mostrarPlantilla ? 'Ocultar' : 'Elegir plantilla' }}
              </button>
            </div>
          </div>

          <!-- Plantillas -->
          <div v-if="mostrarPlantilla" class="flex flex-col gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3">
            <div v-if="cargandoPlantillas" class="py-2 text-center text-xs text-slate-500">Cargando plantillas…</div>
            <div v-else-if="!plantillas.length" class="py-2 text-center text-xs text-slate-500">
              No hay plantillas aprobadas disponibles.
            </div>

            <ul v-else class="flex max-h-52 flex-col gap-1.5 overflow-y-auto">
              <li v-for="p in plantillas" :key="p.nombre + p.idioma"
                class="cursor-pointer rounded-xl border bg-white px-3 py-2 transition-colors" :class="plantillaSel?.nombre === p.nombre && plantillaSel?.idioma === p.idioma
                  ? 'border-emerald-500 bg-emerald-50'
                  : 'border-slate-200 hover:border-emerald-400'" @click="plantillaSel = p">
                <div class="text-xs font-semibold text-emerald-800">{{ p.nombre }}</div>
                <div class="mt-0.5 whitespace-pre-wrap text-xs text-slate-700">{{ p.cuerpo }}</div>
                <div v-if="p.botones.length" class="mt-1.5 flex flex-wrap gap-1">
                  <span v-for="b in p.botones" :key="b"
                    class="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">{{ b }}</span>
                </div>
              </li>
            </ul>

            <div class="flex items-center justify-end gap-3">
              <button type="button" class="text-xs font-semibold text-emerald-700 underline disabled:opacity-50"
                :disabled="cargandoPlantillas" @click="cargarPlantillas(true)">
                Actualizar
              </button>
              <button type="button"
                class="rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-200"
                :disabled="enviando || !plantillaSel" @click="enviarPlantillaClick">
                {{ enviando ? 'Enviando…' : 'Enviar plantilla' }}
              </button>
            </div>
          </div>

          <!-- Archivo seleccionado -->
          <div v-if="archivo" class="flex items-center gap-2.5 border-t border-slate-200 bg-slate-50 px-4 py-2">
            <img v-if="vistaPrevia" :src="vistaPrevia" alt="" class="h-11 w-11 rounded-md object-cover" />
            <span v-else class="text-3xl">{{ archivo.type.startsWith('video/') ? '🎬' : '📄' }}</span>
            <div class="min-w-0 flex-1">
              <div class="truncate text-[13px] font-semibold text-slate-900">{{ archivo.name }}</div>
              <div class="text-[11px] text-slate-500">
                {{ pesoLegible(archivo.size) }} · el texto de abajo irá como comentario
              </div>
            </div>
            <button type="button" title="Quitar archivo"
              class="rounded-full p-1.5 text-slate-500 transition hover:bg-slate-200" @click="quitarArchivo">
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- Caja de envío -->
          <div class="flex items-end gap-2 border-t border-slate-200 bg-slate-100 px-3 py-2.5">
            <input ref="inputArchivo" type="file" class="hidden" :accept="ACEPTA" @change="elegirArchivo" />
            <button type="button" title="Adjuntar imagen, video o documento"
              class="grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40"
              :disabled="!ventanaAbierta || enviando" @click="inputArchivo?.click()">
              <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" stroke-linejoin="round">
                <path
                  d="m21.4 11-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5" />
              </svg>
            </button>

            <textarea ref="textarea" v-model="texto" rows="1" :disabled="!ventanaAbierta || enviando" :placeholder="!ventanaAbierta ? 'Usa una plantilla'
              : archivo ? 'Agrega un comentario (opcional)' : 'Escribe un mensaje…'"
              class="max-h-[120px] flex-1 resize-none rounded-2xl border border-slate-300 bg-white px-3.5 py-2.5 text-[13px] leading-snug outline-none transition focus:border-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-200"
              @keydown.enter.exact.prevent="enviar" @input="autoCrecer" />

            <button type="button" title="Enviar"
              class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-200"
              :disabled="!ventanaAbierta || enviando || (!texto.trim() && !archivo)" @click="enviar">
              <span v-if="enviando" class="text-sm">…</span>
              <svg v-else viewBox="0 0 24 24" class="h-5 w-5" fill="currentColor">
                <path d="M3.4 20.4 21 12 3.4 3.6 3.3 10l12.6 2-12.6 2z" />
              </svg>
            </button>
          </div>
        </template>
        <div v-else class="border-t border-slate-200 bg-slate-100 px-4 py-3 text-center text-xs text-slate-500">
          Estás viendo la conversación de <b>{{ nombreAsesor || 'el asesor' }}</b> con este cliente.
          No puedes responder desde aquí.
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  contarNoLeidos,
  enviarArchivo,
  enviarPlantilla,
  enviarSaludo,
  enviarTexto,
  listarPlantillas,
  marcarLeido,
  obtenerConversacion,
  type EstadoMensajeWsp,
  type MensajeWsp,
  type PlantillaWsp,
} from './whatsapp.action';
import WhatsappMedia from './WhatsappMedia.vue';

const props = withDefaults(
  defineProps<{
    idLead: number;
    titulo?: string;
    abrirInicial?: boolean;
  }>(),
  { titulo: 'WhatsApp', abrirInicial: false },
);

// Por si quieres que la página reaccione (ej. empujar el contenido como en el embudo)
const emit = defineEmits<{ (e: 'cambio', abierto: boolean): void }>();

const POLLING_MS = 4000;

const abierto = ref(false);

const mensajes = ref<MensajeWsp[]>([]);
const ventanaAbierta = ref(false);
const cargando = ref(true);
const enviando = ref(false);
const error = ref('');
const texto = ref('');
const soloLectura = ref(false);
const nombreAsesor = ref('');
// Archivo adjunto (imagen, video o documento)
const ACEPTA =
  'image/jpeg,image/png,video/mp4,video/3gpp,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt';
const MAX_MB = { image: 5, video: 16, otro: 25 };
const archivo = ref<File | null>(null);
const vistaPrevia = ref('');
const inputArchivo = ref<HTMLInputElement | null>(null);

// Plantillas (listado desde Meta, según el WABA del asesor del lead)
const mostrarPlantilla = ref(false);
const plantillas = ref<PlantillaWsp[]>([]);
const plantillaSel = ref<PlantillaWsp | null>(null);
const cargandoPlantillas = ref(false);
const noLeidos = ref(0);          // globo de la pestaña (panel cerrado)
const nuevosSinVer = ref(0);      // botón "↓ N nuevos" (panel abierto, leyendo más arriba)
let timerBadge: ReturnType<typeof setInterval> | null = null;
const BADGE_MS = 10000;
const contenedor = ref<HTMLElement | null>(null);
const textarea = ref<HTMLTextAreaElement | null>(null);
let timer: ReturnType<typeof setInterval> | null = null;

// ───────────── helpers de formato ─────────────

function mensajeDeError(e: any): string {
  const m = e?.response?.data?.message;
  return (Array.isArray(m) ? m.join(', ') : m) || e?.message || 'Ocurrió un error';
}

function hora(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
}

function etiquetaFecha(iso: string): string {
  const d = new Date(iso);
  const hoy = new Date();
  const ayer = new Date();
  ayer.setDate(hoy.getDate() - 1);
  const mismo = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (mismo(d, hoy)) return 'Hoy';
  if (mismo(d, ayer)) return 'Ayer';
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' });
}

function tick(estado: EstadoMensajeWsp): string {
  switch (estado) {
    case 'ENVIADO': return '✓';
    case 'ENTREGADO':
    case 'LEIDO': return '✓✓';
    case 'FALLIDO': return '⚠';
    default: return '';
  }
}


async function refrescarNoLeidos() {
  if (abierto.value || document.hidden) return;
  try {
    noLeidos.value = await contarNoLeidos(props.idLead);
  } catch { /* el globo no debe mostrar errores */ }
}

function iniciarBadge() {
  detenerBadge();
  refrescarNoLeidos();
  timerBadge = setInterval(refrescarNoLeidos, BADGE_MS);
}

function detenerBadge() {
  if (timerBadge) clearInterval(timerBadge);
  timerBadge = null;
}

async function marcarComoLeido() {
  if (soloLectura.value) return;
  nuevosSinVer.value = 0;
  noLeidos.value = 0;
  try { await marcarLeido(props.idLead); } catch { /* se reintenta en el próximo ciclo */ }
}

function alScroll() {
  if (nuevosSinVer.value > 0 && estaAbajo()) marcarComoLeido();
}

async function verNuevos() {
  await irAbajo();
  await marcarComoLeido();
}

const iniciales = computed(
  () =>
    props.titulo
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'W',
);

/** Mensajes agrupados con separadores por día */
const items = computed(() => {
  const out: Array<
    | { key: string; tipo: 'fecha'; label: string }
    | { key: string; tipo: 'msg'; msg: MensajeWsp }
  > = [];
  let ultimaFecha = '';
  for (const msg of mensajes.value) {
    const dia = new Date(msg.fecha_creacion).toDateString();
    if (dia !== ultimaFecha) {
      ultimaFecha = dia;
      out.push({ key: `f-${dia}`, tipo: 'fecha', label: etiquetaFecha(msg.fecha_creacion) });
    }
    out.push({ key: `m-${msg.id}`, tipo: 'msg', msg });
  }
  return out;
});

// ───────────── scroll ─────────────

function estaAbajo(): boolean {
  const el = contenedor.value;
  if (!el) return true;
  return el.scrollHeight - el.scrollTop - el.clientHeight < 80;
}

async function irAbajo() {
  await nextTick();
  const el = contenedor.value;
  if (el) el.scrollTop = el.scrollHeight;
}

function autoCrecer() {
  const el = textarea.value;
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
}

async function cargar(primeraVez = false) {
  try {
    const abajoAntes = primeraVez || estaAbajo();
    const ultimoIdAntes = mensajes.value[mensajes.value.length - 1]?.id;

    const data = await obtenerConversacion(props.idLead);
    mensajes.value = data.mensajes;
    ventanaAbierta.value = data.ventana_abierta;
    soloLectura.value = !!data.solo_lectura;
    nombreAsesor.value = data.asesor ?? '';

    const hayNuevos = data.mensajes[data.mensajes.length - 1]?.id !== ultimoIdAntes;
    if (abajoAntes && (primeraVez || hayNuevos)) await irAbajo();

    // Aviso de no leídos
    if (!soloLectura.value && !document.hidden) {
      if (primeraVez) {
        await marcarComoLeido();
      } else if (hayNuevos) {
        const entrantes = data.mensajes.filter(
          (m) => m.direccion === 'ENTRANTE' && Number(m.id) > Number(ultimoIdAntes ?? 0),
        ).length;
        if (entrantes > 0) {
          if (abajoAntes) await marcarComoLeido();
          else nuevosSinVer.value += entrantes;
        }
      }
    }
  } catch (e) {
    if (primeraVez) error.value = mensajeDeError(e);
  } finally {
    if (primeraVez) cargando.value = false;
  }
}

function iniciarPolling() {
  detenerPolling();
  timer = setInterval(() => {
    if (!document.hidden && !enviando.value) cargar();
  }, POLLING_MS);
}

function detenerPolling() {
  if (timer) clearInterval(timer);
  timer = null;
}

function alCambiarVisibilidad() {
  if (!document.hidden) cargar();
}

// ───────────── abrir / cerrar ─────────────

function alPresionarTecla(e: KeyboardEvent) {
  if (e.key === 'Escape') cerrar();
}

async function abrir() {
  if (abierto.value) return;
  abierto.value = true;
  detenerBadge();
  emit('cambio', true);
  cargando.value = true;
  document.addEventListener('keydown', alPresionarTecla);
  document.addEventListener('visibilitychange', alCambiarVisibilidad);
  await cargar(true);
  iniciarPolling();
  await nextTick();
  if (ventanaAbierta.value) textarea.value?.focus();
}

function cerrar() {
  if (!abierto.value) return;
  abierto.value = false;
  nuevosSinVer.value = 0;         // 👈 nuevo
  emit('cambio', false);
  detenerPolling();
  iniciarBadge();
  document.removeEventListener('keydown', alPresionarTecla);
  document.removeEventListener('visibilitychange', alCambiarVisibilidad);
}

// Permite abrir/cerrar desde fuera: <WhatsappChat ref="chat" /> → chat.value?.abrir()
defineExpose({ abrir, cerrar });

// ───────────── acciones ─────────────

async function enviar() {
  const msg = texto.value.trim();
  if ((!msg && !archivo.value) || enviando.value || !ventanaAbierta.value) return;

  enviando.value = true;
  error.value = '';
  try {
    if (archivo.value) {
      await enviarArchivo(props.idLead, archivo.value, msg);
      quitarArchivo();
    } else {
      await enviarTexto(props.idLead, msg);
    }
    texto.value = '';
    await nextTick();
    autoCrecer();
    await cargar();
    await irAbajo();
  } catch (e) {
    error.value = mensajeDeError(e);
    await cargar(); // por si quedó registrado como FALLIDO
  } finally {
    enviando.value = false;
  }
}

function pesoLegible(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function elegirArchivo(e: Event) {
  const input = e.target as HTMLInputElement;
  const f = input.files?.[0];
  input.value = ''; // permite volver a elegir el mismo archivo
  if (!f) return;

  const limite = f.type.startsWith('image/') ? MAX_MB.image : f.type.startsWith('video/') ? MAX_MB.video : MAX_MB.otro;
  if (f.size > limite * 1024 * 1024) {
    error.value = `El archivo pesa ${pesoLegible(f.size)} y el máximo para este tipo es ${limite} MB`;
    return;
  }

  error.value = '';
  quitarArchivo();
  archivo.value = f;
  if (f.type.startsWith('image/')) vistaPrevia.value = URL.createObjectURL(f);
  textarea.value?.focus();
}

function quitarArchivo() {
  if (vistaPrevia.value) URL.revokeObjectURL(vistaPrevia.value);
  vistaPrevia.value = '';
  archivo.value = null;
}

// ───────────── plantillas ─────────────

async function cargarPlantillas(refrescar = false) {
  cargandoPlantillas.value = true;
  try {
    plantillas.value = await listarPlantillas(props.idLead, refrescar);
    // si la plantilla seleccionada ya no está en el listado, se limpia
    if (
      plantillaSel.value &&
      !plantillas.value.some(
        (p) => p.nombre === plantillaSel.value?.nombre && p.idioma === plantillaSel.value?.idioma,
      )
    ) {
      plantillaSel.value = null;
    }
  } catch (e) {
    error.value = mensajeDeError(e);
  } finally {
    cargandoPlantillas.value = false;
  }
}

async function alternarPlantillas() {
  mostrarPlantilla.value = !mostrarPlantilla.value;
  if (mostrarPlantilla.value && !plantillas.value.length) await cargarPlantillas();
}

async function enviarPlantillaClick() {
  const sel = plantillaSel.value;
  if (!sel || enviando.value) return;

  enviando.value = true;
  error.value = '';
  try {
    await enviarPlantilla(props.idLead, sel.nombre, sel.idioma);
    mostrarPlantilla.value = false;
    plantillaSel.value = null;
    await cargar();
    await irAbajo();
  } catch (e) {
    error.value = mensajeDeError(e);
    await cargar(); // por si quedó registrado como FALLIDO
  } finally {
    enviando.value = false;
  }
}

async function enviarSaludoClick() {
  if (enviando.value) return;

  enviando.value = true;
  error.value = '';
  try {
    await enviarSaludo(props.idLead);
    await cargar();
    await irAbajo();
  } catch (e) {
    error.value = mensajeDeError(e);
    await cargar(); // por si quedó registrado como FALLIDO
  } finally {
    enviando.value = false;
  }
}

// ───────────── ciclo de vida ─────────────

watch(
  () => props.idLead,
  async () => {
    mensajes.value = [];
    noLeidos.value = 0;
    nuevosSinVer.value = 0;
    mostrarPlantilla.value = false;
    plantillas.value = []; // las plantillas son por WABA (por asesor)
    plantillaSel.value = null;
    if (abierto.value) {
      cargando.value = true;
      await cargar(true);
    } else {
      refrescarNoLeidos(); // panel cerrado: actualiza el globo del nuevo lead
    }
  },
);

if (props.abrirInicial) abrir();

onMounted(() => {
  if (!abierto.value) iniciarBadge();
});

onBeforeUnmount(() => {
  detenerPolling();
  detenerBadge();
  quitarArchivo();
  document.removeEventListener('keydown', alPresionarTecla);
  document.removeEventListener('visibilitychange', alCambiarVisibilidad);
});
</script>

<style scoped>
/* Panel: entra deslizando desde la derecha (igual que el del embudo) */
.wpp-enter-active,
.wpp-leave-active {
  transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.wpp-enter-from,
.wpp-leave-to {
  transform: translateX(105%);
}

/* Pestaña lateral */
.tab-enter-active,
.tab-leave-active {
  transition: transform 0.25s ease, opacity 0.25s ease;
}

.tab-enter-from,
.tab-leave-to {
  transform: translate(100%, -50%);
  opacity: 0;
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
  .tab-enter-active,
  .tab-leave-active,
  .ov-enter-active,
  .ov-leave-active {
    transition: none;
  }
}
</style>