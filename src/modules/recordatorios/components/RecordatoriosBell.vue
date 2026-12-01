<template>
    <div class="rec-bell" ref="rootRef">
        <button type="button" class="rec-bell__trigger" aria-label="Recordatorios" @click="abierto = !abierto">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
            </svg>
            <span v-if="noLeidos > 0" class="rec-bell__badge">{{ noLeidos }}</span>
        </button>

        <transition name="rec-fade">
            <div v-if="abierto" class="rec-bell__panel">
                <div class="rec-bell__header">
                    <span>Recordatorios</span>
                    <div class="rec-bell__actions">
                        <button v-if="noLeidos > 0" type="button" class="rec-bell__link" @click="marcarTodos">
                            Marcar leídos
                        </button>
                        <button v-if="hayLeidos" type="button" class="rec-bell__link rec-bell__link--danger"
                            @click="limpiarLeidos">
                            Limpiar leídos
                        </button>
                    </div>
                </div>

                <div v-if="recordatorios.length === 0" class="rec-bell__empty">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"
                        stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                    </svg>
                    <span>No tienes recordatorios por ahora</span>
                </div>

                <ul v-else class="rec-bell__list">
                    <li v-for="r in recordatorios" :key="r.id" class="rec-bell__item"
                        :class="{ 'is-unread': !r.leido, 'is-clickable': !!r.id_lead }" @click="abrir(r)">

                        <span class="rec-bell__icon" :class="esLlamada(r) ? 'is-call' : 'is-meet'">
                            <svg v-if="esLlamada(r)" width="16" height="16" viewBox="0 0 24 24" fill="none"
                                stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path
                                    d="M22 16.92v3a2 2 0 0 1-2.18 2A19.79 19.79 0 0 1 3.08 4.18 2 2 0 0 1 5.08 2h3a2 2 0 0 1 2 1.72c.12.9.34 1.78.65 2.61a2 2 0 0 1-.45 2.11L9.09 9.91a16 16 0 0 0 5 5l1.47-1.19a2 2 0 0 1 2.11-.45c.83.31 1.71.53 2.61.65A2 2 0 0 1 22 16.92z" />
                            </svg>
                            <svg v-else-if="esVideo(r)" width="16" height="16" viewBox="0 0 24 24" fill="none"
                                stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="m22 8-6 4 6 4V8Z" />
                                <rect x="2" y="6" width="14" height="12" rx="2" />
                            </svg>
                            <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                                <circle cx="12" cy="10" r="3" />
                            </svg>
                        </span>

                        <div class="rec-bell__content">
                            <div class="rec-bell__top">
                                <p class="rec-bell__title">{{ tituloRecordatorio(r) }}</p>
                            </div>
                            <p v-if="detalleRecordatorio(r)" class="rec-bell__detail">{{ detalleRecordatorio(r) }}</p>
                            <p class="rec-bell__msg">{{ r.fecha_texto }} · {{ r.hora_texto }}</p>
                        </div>



                        <button type="button" class="rec-bell__delete" aria-label="Eliminar recordatorio"
                            @click.stop="eliminar(r)">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M18 6L6 18M6 6l12 12" />
                            </svg>
                        </button>
                    </li>
                </ul>
            </div>
        </transition>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import {
    useRecordatorios,
    tiempoRecordatorio,
    tituloRecordatorio,
    detalleRecordatorio,
} from "../composables/useRecordatorios";
import type { IRecordatorio } from "../actions/recordatorios.action";

const { recordatorios, noLeidos, abrir: abrirRecordatorio, eliminar, limpiarLeidos, marcarTodos } =
    useRecordatorios();

const abierto = ref(false);
const rootRef = ref<HTMLElement | null>(null);

const hayLeidos = computed(() => recordatorios.value.some((r) => r.leido));

function esLlamada(r: IRecordatorio) {
    return r.tipo_actividad.toLowerCase().includes("llamada");
}
function esVideo(r: IRecordatorio) {
    return r.tipo_actividad.toLowerCase().includes("video");
}

function abrir(r: IRecordatorio) {
    abierto.value = false;
    abrirRecordatorio(r);
}

function clickAfuera(e: MouseEvent) {
    if (rootRef.value && !rootRef.value.contains(e.target as Node)) abierto.value = false;
}

onMounted(() => document.addEventListener("click", clickAfuera));
onBeforeUnmount(() => document.removeEventListener("click", clickAfuera));
</script>

<style scoped>
.rec-bell {
    position: relative;
}

.rec-bell__trigger {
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

.rec-bell__trigger:hover {
    background: #f3f4f6;
}

.rec-bell__detail {
    margin: 2px 0 0;
    font-size: .76rem;
    font-weight: 500;
    color: #374151;
}

.rec-bell__badge {
    position: absolute;
    top: -2px;
    right: -2px;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: 999px;
    background: #f59e0b;
    color: #fff;
    font-size: 10px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
}

.rec-bell__panel {
    position: absolute;
    top: calc(100% + 10px);
    right: 0;
    width: 360px;
    max-height: 420px;
    overflow-y: auto;
    background: #fff;
    border: 1px solid #e5e7eb;
    border-radius: 14px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, .14);
    z-index: 1001;
}

.rec-bell__header {
    position: sticky;
    top: 0;
    background: #fff;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 16px;
    font-weight: 700;
    font-size: .85rem;
    color: #111827;
    border-bottom: 1px solid #f3f4f6;
}

.rec-bell__actions {
    display: flex;
    gap: 12px;
}

.rec-bell__link {
    border: none;
    background: transparent;
    color: #2d8c4a;
    font-size: .72rem;
    font-weight: 600;
    cursor: pointer;
}

.rec-bell__link:hover {
    text-decoration: underline;
}

.rec-bell__link--danger {
    color: #ef4444;
}

.rec-bell__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 28px 14px;
    font-size: .8rem;
    color: #9ca3af;
    text-align: center;
}

.rec-bell__list {
    list-style: none;
    margin: 0;
    padding: 6px;
}

.rec-bell__item {
    position: relative;
    display: flex;
    gap: 12px;
    align-items: center;
    padding: 10px 12px;
    border-radius: 10px;
    transition: background .15s ease;
}

.rec-bell__item.is-clickable {
    cursor: pointer;
}

.rec-bell__item:hover {
    background: #f9fafb;
}

.rec-bell__item.is-unread {
    background: #fffbeb;
}

.rec-bell__item.is-unread:hover {
    background: #fef3c7;
}

.rec-bell__icon {
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.rec-bell__icon.is-call {
    background: #fef3c7;
    color: #d97706;
}

.rec-bell__icon.is-meet {
    background: #dcfce7;
    color: #2d8c4a;
}

.rec-bell__content {
    flex: 1;
    min-width: 0;
}

.rec-bell__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

.rec-bell__title {
    margin: 0;
    font-size: .82rem;
    font-weight: 600;
    color: #111827;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.rec-bell__client {
    text-transform: capitalize;
}

.rec-bell__item.is-unread .rec-bell__title {
    font-weight: 700;
}

.rec-bell__time {
    flex-shrink: 0;
    padding: 2px 8px;
    border-radius: 999px;
    background: #fef3c7;
    color: #b45309;
    font-size: .68rem;
    font-weight: 700;
}

.rec-bell__item:not(.is-unread) .rec-bell__time {
    background: #f3f4f6;
    color: #6b7280;
}

.rec-bell__msg {
    margin: 3px 0 0;
    font-size: .74rem;
    color: #6b7280;
}

.rec-bell__arrow {
    flex-shrink: 0;
    color: #d1d5db;
    transition: transform .15s ease, color .15s ease;
}

.rec-bell__item.is-clickable:hover .rec-bell__arrow {
    color: #2d8c4a;
    transform: translateX(2px);
}

/* El botón de eliminar aparece al pasar el mouse, flotando arriba a la derecha */
.rec-bell__delete {
    position: absolute;
    top: 6px;
    right: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    border: none;
    background: #fff;
    color: #9ca3af;
    cursor: pointer;
    box-shadow: 0 1px 3px rgba(0, 0, 0, .12);
    opacity: 0;
    transition: all .15s ease;
}

.rec-bell__item:hover .rec-bell__delete {
    opacity: 1;
}

.rec-bell__delete:hover {
    background: #fee2e2;
    color: #ef4444;
}

.rec-fade-enter-active,
.rec-fade-leave-active {
    transition: opacity .15s ease, transform .15s ease;
}

.rec-fade-enter-from,
.rec-fade-leave-to {
    opacity: 0;
    transform: translateY(-4px);
}
</style>