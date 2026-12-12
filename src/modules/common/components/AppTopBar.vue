<template>
  <header class="app-header">
    <button class="menu-toggle" @click="emit('toggle-menu')" aria-label="Alternar menú">
      ☰
    </button>

    <div class="app-header__divider"></div>

    <h4 class="app-header__title">{{ props.title }}</h4>

    <div class="profile-menu">
      <!-- Selector de estado (solo agentes) -->
      <div v-if="authStore.isAgent" class="status-selector" ref="statusRef">
        <button type="button" class="status-selector__trigger" :class="`is-${currentStatusSlug}`"
          :disabled="isLoadingStatus || isUpdatingStatus" @click="isStatusOpen = !isStatusOpen">
          <span class="status-dot" :class="`is-${currentStatusSlug}`"></span>
          <span class="status-selector__label">
            {{ isLoadingStatus ? 'Cargando...' : currentStatus?.estado_conexion ?? 'Sin estado' }}
          </span>
          <svg class="status-selector__chevron" :class="{ 'is-open': isStatusOpen }" width="12" height="12"
            viewBox="0 0 12 12" fill="none">
            <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"
              stroke-linejoin="round" />
          </svg>
        </button>

        <transition name="status-fade">
          <ul v-if="isStatusOpen" class="status-selector__menu">
            <li v-for="opt in estadosDisponibles" :key="opt.id" class="status-selector__item"
              :class="{ 'is-selected': opt.id === currentStatus?.id_estado }" @click="selectStatus(opt)">
              <span class="status-dot" :class="`is-${slugify(opt.nombre)}`"></span>
              <span>{{ opt.nombre }}</span>
            </li>
          </ul>
        </transition>
      </div>

      <div class="profile-menu__divider" v-if="authStore.isAgent"></div>

      <a href="#" type="button" class="profile-menu__link">
        <span class="profile-menu__avatar-ring" @click.stop.prevent="openAvatarPreview">
          <img :src="authStore.url_foto || '/assets/images/users/TIGRE-CUADRADO-02.jpg'" alt="user-image"
            class="profile-menu__avatar" />
        </span>
        <span class="profile-menu__name">{{ authStore.username }}</span>
      </a>
      <RecordatoriosBell v-if="!authStore.isSuper" />
      <div v-if="!authStore.isSuper" class="notif-bell" ref="notifRef">
        <button type="button" class="notif-bell__trigger" @click="toggleNotificaciones"
          aria-label="Notificaciones de leads">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
            stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          <span v-if="contadorNoLeidas > 0" class="notif-bell__badge" :class="{ 'is-wsp': hayWspSinLeer }">{{
            contadorNoLeidas }}</span>
        </button>

        <transition name="status-fade">
          <div v-if="isNotifOpen" class="notif-bell__panel">
            <div class="notif-bell__header">
              <span>Notificaciones</span>
              <button v-if="notificaciones.some(n => n.leida)" type="button" class="notif-bell__clear"
                @click="limpiarLeidas" :disabled="isLimpiarLoading">
                {{ isLimpiarLoading ? 'Limpiando...' : 'Limpiar leídas' }}
              </button>
            </div>

            <div v-if="notificaciones.length === 0" class="notif-bell__empty">
              No tienes notificaciones aún
            </div>

            <ul v-else class="notif-bell__list">
              <li v-for="notif in notificaciones" :key="notif.id" class="notif-bell__item" :class="{
                'is-unread': !notif.leida,
                'is-wsp': esWsp(notif),
              }" @click="abrirNotificacion(notif)">

                <!-- Ícono: WhatsApp si es respuesta de cliente, puntito en el resto -->
                <span v-if="esWsp(notif)" class="notif-bell__wsp-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                    <path
                      d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.2 1.4 2.5 1.5.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l2 .9c.3.1.5.2.5.3.1.2.1.7-.1 1.2Z" />
                  </svg>
                </span>
                <span v-else class="notif-bell__dot"></span>

                <div class="notif-bell__content">
                  <div class="notif-bell__top">
                    <p class="notif-bell__title">{{ notif.titulo }}</p>
                    <span class="notif-bell__time">{{ formatHoraNotificacion(notif.fecha_creacion) }}</span>
                  </div>

                  <!-- Etiqueta solo para WhatsApp -->
                  <span v-if="esWsp(notif)" class="notif-bell__wsp-tag">WhatsApp · Ver conversación</span>

                  <p class="notif-bell__msg">{{ notif.mensaje }}</p>

                  <button v-if="esDerivable(notif)" type="button" class="notif-bell__derive"
                    :disabled="derivandoId !== null" @click="derivarNotificacion(notif, $event)">
                    {{ derivandoId === notif.id ? 'Derivando...' : 'Derivar lead' }}
                  </button>
                </div>

                <button type="button" class="notif-bell__delete" @click="borrarNotificacion(notif, $event)"
                  aria-label="Eliminar notificación" :disabled="isDeletingNotif">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                    stroke-linecap="round" stroke-linejoin="round">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </li>
            </ul>
          </div>
        </transition>
      </div>
    </div>

    <!-- ══ PREVIEW DE FOTO DE PERFIL ══ -->
    <Teleport to="body">
      <Transition name="avatar-fade">
        <div v-if="showAvatarPreview" class="avatar-preview-overlay" @click.self="closeAvatarPreview">
          <button class="avatar-preview-close" @click="closeAvatarPreview" aria-label="Cerrar">✕</button>

          <div class="avatar-preview-card">
            <div class="avatar-preview-ring">
              <div class="avatar-preview-ring__spin"></div>
              <div class="avatar-preview-ring__inner">
                <img :src="authStore.url_foto || '/assets/images/users/TIGRE-CUADRADO-02.jpg'" alt="user-image"
                  class="avatar-preview-img" />
              </div>
            </div>

            <p class="avatar-preview-name">{{ authStore.username }}</p>
          </div>
        </div>
      </Transition>
    </Teleport>
  </header>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { useToast } from 'vue-toastification';
import { useAuthStore } from '@/modules/auth/stores/auth.store';
import {
  listarEstadosConexion,
  obtenerEstadoActual,
  cambiarEstadoAsesor,
} from '@/modules/estados/actions/estados.actions';
import type {
  IEstadoConexion,
  IEstadoActualTrabajador,
} from '@/modules/estados/interfaces/estados.interface';
import { useRouter } from 'vue-router';
import {
  conectarSocket,
  desconectarSocket,
  getSocket,
} from '@/modules/leads/actions/socket.service';
import { crearLead } from '@/modules/leads/actions/lead.action';
import { eventBus } from '../utils/eventBus';
import {
  eliminarNotificacion,
  eliminarTodasNotificacion,
  listarNotificaciones,
  marcarNotificacionLeida,
  type INotificacion,
} from '@/modules/leads/actions/notificaciones.action';

import RecordatoriosBell from '@/modules/recordatorios/components/RecordatoriosBell.vue';
interface Parametros {
  title: string;
}

const props = defineProps<Parametros>();
const router = useRouter();
const authStore = useAuthStore();
const toast = useToast();

// ========== NOTIFICACIONES ==========
const notificaciones = ref<INotificacion[]>([]);
const contadorNoLeidas = ref(0);
const isNotifOpen = ref(false);
const isLimpiarLoading = ref(false);
const isDeletingNotif = ref(false);
const notifRef = ref<HTMLElement | null>(null);

// Notificación que se está derivando (null = ninguna)
const derivandoId = ref<number | null>(null);

// Tipos de notificación que se resuelven con el botón "Derivar lead"
const TIPOS_DERIVABLES = ['SIN_ASESOR_ACTIVO', 'LEAD_PENDIENTE_ASESOR_NO_ACTIVO'];

function esDerivable(notif: INotificacion): boolean {
  return TIPOS_DERIVABLES.includes(notif.tipo) && !!notif.datos;
}
function esWsp(notif: INotificacion): boolean {
  return notif.tipo === 'WHATSAPP_RESPUESTA';
}

// ========== ESTADO ==========
const isStatusOpen = ref(false);
const statusRef = ref<HTMLElement | null>(null);
const estadosDisponibles = ref<IEstadoConexion[]>([]);
const currentStatus = ref<IEstadoActualTrabajador | null>(null);
const isLoadingStatus = ref(false);
const isUpdatingStatus = ref(false);

// ========== PREVIEW DE AVATAR ==========
const showAvatarPreview = ref(false);

function openAvatarPreview() {
  showAvatarPreview.value = true;
}

function closeAvatarPreview() {
  showAvatarPreview.value = false;
}

const emit = defineEmits<{
  (e: 'toggle-menu'): void;
  (e: 'status-change', status: IEstadoActualTrabajador): void;
}>();

// ========== UTILIDADES ==========

/**
 * Convierte "En break" -> "en-break" para usarlo en las clases CSS is-xxx
 */
function slugify(nombre: string): string {
  return nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

/**
 * Reproduce sonido de notificación
 */
function reproducirSonido(archivo = '/sounds/notificacion.mp3') {
  const audio = new Audio(archivo);
  audio.volume = 0.6;
  audio.play().catch((err) => {
    console.warn('No se pudo reproducir el sonido:', err);
  });
}




/**
 * Hoy:    "3:45 p. m."
 * Ayer:   "Ayer · 3:45 p. m."
 * Antes:  "27/11/2026 · 3:45 p. m."
 */
function formatHoraNotificacion(valor: string | null | undefined): string {
  if (!valor) return '';

  let anio: number, mes: number, dia: number, horas: number, minutos: number;

  // Con zona (la que llega por socket, ISO con "Z"): se convierte a hora de Lima
  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(valor)) {
    const partes = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Lima',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date(valor));
    const get = (t: string) => Number(partes.find((p) => p.type === t)?.value);
    anio = get('year'); mes = get('month'); dia = get('day');
    horas = get('hour'); minutos = get('minute');
  } else {
    // Sin zona (listado desde la BD): ya está en hora de Lima
    const m = valor.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})/);
    if (!m) return valor;
    anio = Number(m[1]); mes = Number(m[2]); dia = Number(m[3]);
    horas = Number(m[4]); minutos = Number(m[5]);
  }

  const hora12 = horas % 12 || 12;
  const periodo = horas >= 12 ? 'p. m.' : 'a. m.';
  const hora = `${hora12}:${String(minutos).padStart(2, '0')} ${periodo}`;

  const fmt = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
  const hoy = new Date();
  const ayer = new Date(hoy.getTime() - 24 * 60 * 60 * 1000);
  const fechaNotif = `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

  if (fechaNotif === fmt(hoy)) return hora;
  if (fechaNotif === fmt(ayer)) return `Ayer · ${hora}`;
  return `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}/${anio} · ${hora}`;
}
/**
 * Cierra el panel de notificaciones si haces clic afuera
 */
function handleClickOutsideNotif(e: MouseEvent) {
  if (notifRef.value && !notifRef.value.contains(e.target as Node)) {
    isNotifOpen.value = false;
  }
}

/**
 * Cierra el selector de estado si haces clic afuera
 */
function handleClickOutside(e: MouseEvent) {
  if (statusRef.value && !statusRef.value.contains(e.target as Node)) {
    isStatusOpen.value = false;
  }
}

// ========== NOTIFICACIONES - FUNCIONES ==========

function toggleNotificaciones() {
  isNotifOpen.value = !isNotifOpen.value;
}

async function cargarNotificaciones() {
  if (!authStore.idEmploye) return;

  try {
    const data = await listarNotificaciones(authStore.idEmploye);
    notificaciones.value = data;
    contadorNoLeidas.value = data.filter((n) => !n.leida).length;
  } catch (error) {
    console.error('Error al cargar notificaciones:', error);
  }
}

async function abrirNotificacion(notif: INotificacion) {
  if (!notif.leida) {
    notif.leida = true;
    contadorNoLeidas.value = Math.max(0, contadorNoLeidas.value - 1);

    try {
      await marcarNotificacionLeida(notif.id);
    } catch (error) {
      console.error('Error al marcar como leída:', error);
    }
  }

  // Las notificaciones derivables se resuelven con el botón "Derivar lead":
  // no navegan y el panel se queda abierto.
  if (TIPOS_DERIVABLES.includes(notif.tipo)) return;

  isNotifOpen.value = false;

  // Caso especial: cliente preguntando por otro proyecto -> ir al detalle del lead
  if (notif.titulo === 'Cliente preguntando por otro proyecto') {
    router.push(`/clients/details/${notif.id_lead}`);
    return;
  }
  if (notif.titulo === 'Cliente preguntando nuevamente') {
    router.push(`/clients/details/${notif.id_lead}`);
    return;
  }


  // Cliente respondió por WhatsApp -> ir al detalle del lead
  if (notif.tipo === 'WHATSAPP_RESPUESTA' && notif.id_lead !== null) {
    router.push({ path: `/clients/details/${notif.id_lead}`, query: { chat: '1' } });
    return;
  }
  // Caso general: como antes
  if (router.currentRoute.value.path === '/clients') {
    if (notif.id_lead !== null) {
      eventBus.emit('refrescar-leads', notif.id_lead);
    }
  } else {
    router.push('/clients');
  }
}

/**
 * Reintenta crear el lead con los datos guardados en la notificación.
 * Si se resuelve, la notificación se elimina; si sigue sin asesor activo, se conserva.
 */
async function derivarNotificacion(notif: INotificacion, event: MouseEvent) {
  event.stopPropagation();
  if (!notif.datos || derivandoId.value !== null) return;

  derivandoId.value = notif.id;

  try {
    const result = await crearLead({ ...notif.datos, es_reintento: true });

    switch (result.accion) {
      case 'CREADO':
      case 'CREADO_NUEVO_PROYECTO':
      case 'ALERTA': {
        if (result.accion === 'ALERTA') {
          toast.warning(
            result.mensaje || 'El cliente ya tiene un lead activo en este proyecto.',
          );
        } else {
          toast.success(result.mensaje || 'Lead derivado correctamente');
        }

        // Resuelto: quitar la notificación
        if (!notif.leida) {
          contadorNoLeidas.value = Math.max(0, contadorNoLeidas.value - 1);
        }
        notificaciones.value = notificaciones.value.filter((n) => n.id !== notif.id);
        await eliminarNotificacion(notif.id);

        if (result.id_lead !== null) {
          eventBus.emit('refrescar-leads', result.id_lead);
        }
        break;
      }

      // Sigue sin asesor activo: se conserva la notificación para reintentar luego
      case 'PENDIENTE_ASESOR_NO_ACTIVO':
      case 'SIN_ASESOR_ACTIVO':
        toast.warning('Aún no hay asesores activos. Intenta de nuevo más tarde.');
        break;

      default:
        toast.warning(result.mensaje || 'No se pudo determinar el resultado.');
    }
  } catch (error: any) {
    toast.error(error?.message || 'Error al derivar el lead');
  } finally {
    derivandoId.value = null;
  }
}

async function borrarNotificacion(notif: INotificacion, event: MouseEvent) {
  event.stopPropagation();

  isDeletingNotif.value = true;
  const eraNoLeida = !notif.leida;

  try {
    notificaciones.value = notificaciones.value.filter((n) => n.id !== notif.id);

    if (eraNoLeida) {
      contadorNoLeidas.value = Math.max(0, contadorNoLeidas.value - 1);
    }

    await eliminarNotificacion(notif.id);
  } catch (error) {
    console.error('Error al eliminar notificación:', error);
    cargarNotificaciones();
  } finally {
    isDeletingNotif.value = false;
  }
}

async function limpiarLeidas() {
  if (!authStore.idEmploye) return;

  isLimpiarLoading.value = true;

  try {
    notificaciones.value = notificaciones.value.filter((n) => !n.leida);
    await eliminarTodasNotificacion(authStore.idEmploye);
  } catch (error) {
    console.error('Error al limpiar notificaciones leídas:', error);
    cargarNotificaciones();
  } finally {
    isLimpiarLoading.value = false;
  }
}

// ========== ESTADO - FUNCIONES ==========

const currentStatusSlug = computed(() =>
  currentStatus.value ? slugify(currentStatus.value.estado_conexion) : 'desconectado'
);

async function cargarEstadoActual() {
  if (!authStore.idEmploye) return;

  isLoadingStatus.value = true;
  try {
    currentStatus.value = await obtenerEstadoActual(authStore.idEmploye);
  } catch (error) {
    console.error('Error al cargar el estado actual:', error);
  } finally {
    isLoadingStatus.value = false;
  }
}

async function cargarEstadosDisponibles() {
  try {
    estadosDisponibles.value = await listarEstadosConexion();
  } catch (error) {
    console.error('Error al cargar los estados disponibles:', error);
  }
}

async function selectStatus(opt: IEstadoConexion) {
  if (!authStore.idEmploye) return;
  if (opt.id === currentStatus.value?.id_estado) {
    isStatusOpen.value = false;
    return;
  }

  isStatusOpen.value = false;
  isUpdatingStatus.value = true;

  try {
    const nuevoEstado = await cambiarEstadoAsesor({
      id_trabajador: authStore.idEmploye,
      id_estado: opt.id,
    });

    await cargarEstadoActual();
    emit('status-change', currentStatus.value ?? nuevoEstado);
  } catch (error) {
    console.error('Error al cambiar el estado:', error);
  } finally {
    isUpdatingStatus.value = false;
  }
}

const hayWspSinLeer = computed(() =>
  notificaciones.value.some((n) => !n.leida && n.tipo === 'WHATSAPP_RESPUESTA'),
);

// Handler con nombre para poder quitarlo al desmontar (evita listeners duplicados)
function onNuevaNotificacion(notif: INotificacion) {
  notificaciones.value.unshift(notif);
  contadorNoLeidas.value++;
  reproducirSonido(notif.tipo === 'WHATSAPP_RESPUESTA' ? '/sounds/notificacionwsp.mp3' : undefined);


  // Tiempo real en las vistas de leads
  if (notif.tipo === 'NUEVO_LEAD' && notif.id_lead !== null) {
    eventBus.emit('refrescar-leads', notif.id_lead);
  }
}

// Evento silencioso: le quitaron un lead a este asesor (sin notificación ni sonido)
function onLeadPerdido(payload: { id_lead: number }) {
  eventBus.emit('lead-lost', { id_lead: payload.id_lead });
}

// ========== LIFECYCLE ==========

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
  document.addEventListener('click', handleClickOutsideNotif);

  if (authStore.isAgent) {
    cargarEstadosDisponibles();
    cargarEstadoActual();
  }

  if (authStore.idEmploye) {
    cargarNotificaciones();

    const socket = conectarSocket(authStore.idEmploye);
    socket.on('nueva-notificacion', onNuevaNotificacion);
    socket.on('lead-perdido', onLeadPerdido);
  }
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside);
  document.removeEventListener('click', handleClickOutsideNotif);
  getSocket()?.off('nueva-notificacion', onNuevaNotificacion);
  getSocket()?.off('lead-perdido', onLeadPerdido);
  desconectarSocket();
});
</script>


<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 1000;
  height: 64px;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 24px;
  background: #ffffff;
  border-bottom: 1px solid #e5e7eb;
  box-shadow: 0 2px 8px rgb(74, 73, 73);
}

.notif-bell {
  position: relative;
}

.notif-bell__trigger {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid transparent;
  background: transparent;
  color: #374151;
  cursor: pointer;
  transition: background .18s ease;
}


.notif-bell__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.notif-bell__time {
  flex-shrink: 0;
  font-size: .68rem;
  font-weight: 500;
  color: #9ca3af;
  white-space: nowrap;
}

.notif-bell__item.is-unread .notif-bell__time {
  color: #2d8c4a;
}

.notif-bell__trigger:hover {
  background: #f3f4f6;
}

.notif-bell__badge {
  position: absolute;
  top: -2px;
  right: -2px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: #ef4444;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.notif-bell__panel {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  width: 340px;
  max-height: 400px;
  overflow-y: auto;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, .12);
  z-index: 1001;
}

.notif-bell__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  font-weight: 700;
  font-size: .85rem;
  border-bottom: 1px solid #f3f4f6;
}

.notif-bell__clear {
  border: none;
  background: transparent;
  color: #2d8c4a;
  font-size: .72rem;
  font-weight: 600;
  cursor: pointer;
  transition: all .15s ease;
}

.notif-bell__clear:hover:not(:disabled) {
  text-decoration: underline;
}

.notif-bell__clear:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.notif-bell__empty {
  padding: 20px 14px;
  font-size: .8rem;
  color: #9ca3af;
  text-align: center;
}

.notif-bell__list {
  list-style: none;
  margin: 0;
  padding: 6px;
}


/* ───── Notificación de WhatsApp ───── */
.notif-bell__item.is-wsp {
  background: #f0fdf4;
  border-left: 3px solid #25d366;
  padding-left: 8px;
}

.notif-bell__item.is-wsp:hover {
  background: #dcfce7;
}

/* Sin leer: un poco más intensa para que destaque */
.notif-bell__item.is-wsp.is-unread {
  background: #dcfce7;
  box-shadow: inset 0 0 0 1px rgba(37, 211, 102, .25);
}

.notif-bell__wsp-icon {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #25d366;
  color: #fff;
  box-shadow: 0 2px 6px rgba(37, 211, 102, .45);
}

/* Leída: el ícono se apaga para que no compita con las nuevas */
.notif-bell__item.is-wsp:not(.is-unread) .notif-bell__wsp-icon {
  background: #86efac;
  box-shadow: none;
}

.notif-bell__wsp-tag {
  display: inline-block;
  margin-top: 3px;
  padding: 1px 8px;
  border-radius: 999px;
  background: #25d366;
  color: #fff;
  font-size: .62rem;
  font-weight: 700;
  letter-spacing: .02em;
}

.notif-bell__item.is-wsp .notif-bell__title {
  color: #065f46;
}

.notif-bell__item.is-wsp.is-unread .notif-bell__time {
  color: #15803d;
}

.notif-bell__item {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: background .15s ease;
}

.notif-bell__item:hover {
  background: #f9fafb;
}

.notif-bell__item.is-unread {
  background: #eefdf3;
}

.notif-bell__dot {
  width: 8px;
  height: 8px;
  margin-top: 5px;
  border-radius: 50%;
  background: #2d8c4a;
  flex-shrink: 0;
}

.notif-bell__content {
  flex: 1;
  min-width: 0;
}

.notif-bell__title {
  margin: 0;
  font-size: .82rem;
  font-weight: 600;
  color: #111827;
}

.notif-bell__msg {
  margin: 2px 0 0;
  font-size: .78rem;
  color: #6b7280;
  overflow-wrap: anywhere;
}

/* Botón "Derivar lead" */
.notif-bell__derive {
  margin-top: 8px;
  padding: 5px 14px;
  border: none;
  border-radius: 999px;
  background: #2d8c4a;
  color: #fff;
  font-size: .74rem;
  font-weight: 600;
  cursor: pointer;
  transition: background .15s ease;
}

.notif-bell__derive:hover:not(:disabled) {
  background: #237a3d;
}

.notif-bell__derive:focus-visible {
  outline: 2px solid #2d8c4a;
  outline-offset: 2px;
}

.notif-bell__derive:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.notif-bell__delete {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: none;
  background: transparent;
  color: #9ca3af;
  cursor: pointer;
  opacity: 0;
  transition: all .15s ease;
}

.notif-bell__item:hover .notif-bell__delete {
  opacity: 1;
}

.notif-bell__delete:hover:not(:disabled) {
  background: #fee2e2;
  color: #ef4444;
}

.notif-bell__delete:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.menu-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 10px;
  border: 1px solid #ffffff;
  background: #ffffff;
  color: #000000;
  font-size: 1.2rem;
  cursor: pointer;
  transition: all .2s ease;
  flex-shrink: 0;
}

.menu-toggle:hover {
  background: #f3f4f6;
  border-color: #2d8c4a;
  color: #2d8c4a;
}

.app-header__divider {
  width: 1px;
  height: 28px;
  background: #000000;
  flex-shrink: 0;
}

.app-header__title {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  color: #000000;
  letter-spacing: -.02em;
  line-height: 1;
  white-space: nowrap;
}

.profile-menu {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-left: auto;
  flex-shrink: 0;
}

.profile-menu__divider {
  width: 1px;
  height: 24px;
  background: #e5e7eb;
}

.profile-menu__link {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  padding: 6px 10px 6px 6px;
  border-radius: 999px;
  transition: background .2s ease;
}

.profile-menu__link:hover {
  background: #f3f4f6;
}

.profile-menu__avatar-ring {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  padding: 2px;
  background: #2d8c4a;
  flex-shrink: 0;
  cursor: pointer;
}

.profile-menu__avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  display: block;
  border: 2px solid #ffffff;
}

.profile-menu__name {
  font-size: .9rem;
  font-weight: 600;
  color: #000000;
  white-space: nowrap;
}

/* ---- Selector de estado ---- */

.status-selector {
  position: relative;
}

.status-selector__trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px;
  border-radius: 999px;
  border: 1px solid #e5e7eb;
  background: #f9fafb;
  cursor: pointer;
  font-size: .85rem;
  font-weight: 600;
  color: #111827;
  transition: all .18s ease;
}

.status-selector__trigger:hover {
  background: #f3f4f6;
  border-color: #d1d5db;
}

.status-selector__trigger:disabled {
  opacity: .6;
  cursor: not-allowed;
}

.status-selector__label {
  white-space: nowrap;
}

.status-selector__chevron {
  color: #9ca3af;
  transition: transform .18s ease;
  flex-shrink: 0;
}

.status-selector__chevron.is-open {
  transform: rotate(180deg);
}

.status-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex-shrink: 0;
}

.status-dot.is-activo {
  background: #22c55e;
  box-shadow: 0 0 0 3px rgba(34, 197, 94, .18);
  animation: pulse-activo 2s infinite;
}

.status-dot.is-ocupado {
  background: #ef4444;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, .16);
}

.status-dot.is-en-break,
.status-dot.is-break {
  background: #f59e0b;
  box-shadow: 0 0 0 3px rgba(245, 158, 11, .16);
}

.status-dot.is-desconectado {
  background: #9ca3af;
  box-shadow: 0 0 0 3px rgba(156, 163, 175, .16);
}

@keyframes pulse-activo {
  0% {
    box-shadow: 0 0 0 0 rgba(34, 197, 94, .35);
  }

  70% {
    box-shadow: 0 0 0 6px rgba(34, 197, 94, 0);
  }

  100% {
    box-shadow: 0 0 0 0 rgba(34, 197, 94, 0);
  }
}

.notif-bell__badge.is-wsp {
  background: #25d366;
}

.status-selector__menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 170px;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, .12);
  padding: 6px;
  margin: 0;
  list-style: none;
  z-index: 1001;
}

.status-selector__item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  font-size: .85rem;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  transition: background .15s ease;
}

.status-selector__item:hover {
  background: #f3f4f6;
}

.status-selector__item.is-selected {
  background: #eefdf3;
  color: #15803d;
  font-weight: 600;
}

.status-fade-enter-active,
.status-fade-leave-active {
  transition: opacity .15s ease, transform .15s ease;
}

.status-fade-enter-from,
.status-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

/* ══════════════ PREVIEW DE AVATAR ══════════════ */

.avatar-preview-overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(10, 10, 15, 0.72);
  backdrop-filter: blur(6px);
}

.avatar-preview-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  padding: 40px;
}

.avatar-preview-close {
  position: fixed;
  top: 24px;
  right: 28px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  font-size: 1rem;
  cursor: pointer;
  transition: background .2s ease, transform .2s ease;
}

.avatar-preview-close:hover {
  background: rgba(255, 255, 255, 0.18);
  transform: rotate(90deg);
}

.avatar-preview-ring {
  position: relative;
  width: 260px;
  height: 260px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-preview-ring__spin {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: conic-gradient(from 0deg,
      #2d8c4a,
      #7c5cf0,
      #6d3fd6,
      #2d8c4a);
  animation: avatar-ring-spin 4s linear infinite;
  filter: blur(0.5px);
}

.avatar-preview-ring__spin::after {
  content: "";
  position: absolute;
  inset: 6px;
  border-radius: 50%;
  background: #0a0a0f;
}

.avatar-preview-ring__inner {
  position: relative;
  width: 236px;
  height: 236px;
  border-radius: 50%;
  overflow: hidden;
  border: 4px solid #ffffff;
  box-shadow: 0 0 40px rgba(124, 92, 240, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.06);
  z-index: 1;
}

.avatar-preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.avatar-preview-name {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: -.01em;
}

@keyframes avatar-ring-spin {
  to {
    transform: rotate(360deg);
  }
}

.avatar-fade-enter-active,
.avatar-fade-leave-active {
  transition: opacity .2s ease;
}

.avatar-fade-enter-from,
.avatar-fade-leave-to {
  opacity: 0;
}

.avatar-fade-enter-active .avatar-preview-card,
.avatar-fade-leave-active .avatar-preview-card {
  transition: transform .25s cubic-bezier(.34, 1.56, .64, 1), opacity .2s ease;
}

.avatar-fade-enter-active .avatar-preview-close,
.avatar-fade-leave-active .avatar-preview-close {
  transition: opacity .2s ease;
}

.avatar-fade-enter-from .avatar-preview-close,
.avatar-fade-leave-to .avatar-preview-close {
  opacity: 0;
}

.avatar-fade-enter-from .avatar-preview-card,
.avatar-fade-leave-to .avatar-preview-card {
  transform: scale(0.85);
  opacity: 0;
}
</style>