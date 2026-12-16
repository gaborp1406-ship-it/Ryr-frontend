<template>
    <div class="p-6 space-y-5">
        <!-- Card: Datos de contacto -->
        <div class="bg-white border border-slate-200 rounded-2xl shadow-sm">
            <div class="flex items-center gap-2 px-6 py-5 border-b border-slate-100">
                <span class="w-1.5 h-1.5 rounded-full bg-[#2d8c4a]"></span>
                <h2 class="text-sm font-semibold text-slate-900 uppercase tracking-wide">
                    Primer Contacto
                </h2>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-5 px-6 py-6">

                <!-- Fecha -->
                <div>
                    <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
                        Fecha de primer contacto
                    </p>

                    <p class="text-sm font-semibold text-slate-800">
                        {{ contacto.fecha }}
                    </p>
                </div>

                <!-- Hora -->
                <div>
                    <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
                        Hora de primer contacto
                    </p>

                    <p class="text-sm font-semibold text-slate-800">
                        {{ contacto.hora }}
                    </p>
                </div>

                <!-- Tiempo de contacto -->
                <div>
                    <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
                        Tiempo de contacto
                    </p>

                    <p class="text-sm font-semibold text-slate-800">
                        {{ contacto.tiempo }}
                    </p>
                </div>

            </div>
        </div>

        <!-- Card: Historial de estados (posee toda la lógica de fetch de historial) -->
        <ClientsContactoHistorial v-if="idEstadoContacto" ref="historialRef" :id-lead="idLead"
            :id-estado-contacto="idEstadoContacto" :id-etapa="idEtapa"
            @total-actualizado="onTotalHistorialActualizado" />

        <!-- Card: Historial de mensajes -->
        <div class="bg-white border border-slate-200 rounded-2xl shadow-sm">
            <div class="flex items-center gap-2 px-6 py-5 border-b border-slate-100">
                <span class="w-1.5 h-1.5 rounded-full bg-[#2d8c4a]"></span>
                <h2 class="text-sm font-semibold text-slate-900 uppercase tracking-wide">
                    Historial de comentarios
                </h2>
            </div>

            <div class="px-6 py-6 space-y-3">
                <textarea v-model="nuevoMensaje" rows="4" placeholder="Escribe un mensaje..."
                    :disabled="enviandoMensaje || !puedeInteractuar"
                    class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-300 resize-none disabled:opacity-60 disabled:cursor-not-allowed"></textarea>
                <div class="flex justify-end">
                    <button v-if="puedeContactar" @click="enviarMensaje"
                        :disabled="enviandoMensaje || !nuevoMensaje.trim() || !puedeInteractuar"
                        class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed">
                        <svg v-if="enviandoMensaje" class="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24"
                            fill="none">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                            <path class="opacity-75" fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        {{ enviandoMensaje ? 'Guardando...' : 'Guardar' }}
                    </button>
                </div>
            </div>

            <div class="border-t border-slate-100 px-6 py-6">
                <!-- Cargando historial -->
                <div v-if="cargandoHistorialMensajes" class="flex items-center justify-center gap-2 py-6">
                    <svg class="animate-spin h-5 w-5 text-slate-400" viewBox="0 0 24 24" fill="none">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <span class="text-sm text-slate-400 font-medium">Cargando mensajes...</span>
                </div>

                <!-- Sin mensajes -->
                <div v-else-if="historialMensajes.length === 0" class="text-center py-6">
                    <p class="text-sm text-slate-400 font-medium">Aún no hay mensajes registrados.</p>
                </div>

                <!-- Listado -->
                <div v-else class="space-y-3">
                    <div v-for="item in mensajesPaginados" :key="item.id"
                        class="bg-slate-50 border border-slate-100 rounded-lg px-4 py-3">
                        <p class="text-sm text-slate-800 whitespace-pre-line">{{ item.mensaje }}</p>
                        <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mt-2">
                            {{ formatFechaHoraCompleta(item.fecha_creacion) }}
                        </p>
                    </div>

                    <!-- Paginación -->
                    <div v-if="totalPaginas > 1" class="flex items-center justify-between pt-2">
                        <button @click="irPaginaAnterior" :disabled="paginaActual === 1"
                            class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                                class="w-3.5 h-3.5">
                                <path d="M15 18l-6-6 6-6" />
                            </svg>
                            Anterior
                        </button>
                        <span class="text-xs font-medium text-slate-400">
                            Página {{ paginaActual }} de {{ totalPaginas }}
                        </span>
                        <button @click="irPaginaSiguiente" :disabled="paginaActual === totalPaginas"
                            class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed">
                            Siguiente
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                                class="w-3.5 h-3.5">
                                <path d="M9 18l6-6-6-6" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Card: Origen del cliente (obligatorio antes de desistir / agendar reunión) -->
        <!-- Card: Origen del cliente -->
        <div v-if="!cargandoOrigen && (puedeContactar || origenRegistrado)"
            class="bg-white border border-slate-200 rounded-2xl shadow-sm">
            <div class="flex items-center gap-2 px-6 py-5 border-b border-slate-100">
                <span class="w-1.5 h-1.5 rounded-full bg-[#2d8c4a]"></span>
                <h2 class="text-sm font-semibold text-slate-900 uppercase tracking-wide">
                    Origen del cliente
                    <span v-if="!origenRegistrado" class="text-rose-500">*</span>
                </h2>
            </div>

            <!-- Ya registrado: solo lectura -->
            <div v-if="origenRegistrado" class="px-6 py-6">
                <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
                    ¿Cómo se enteró de R&amp;R Inmobiliaria?
                </p>
                <div class="bg-slate-50 border border-slate-100 rounded-lg px-4 py-3">
                    <p class="text-sm text-slate-800 whitespace-pre-line">
                        {{ origenGuardado?.respuesta ?? '-' }}
                    </p>
                    <p v-if="origenGuardado?.fecha_creacion"
                        class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mt-2">
                        {{ formatFechaHoraCompleta(origenGuardado.fecha_creacion) }}
                    </p>
                </div>
            </div>

            <!-- Pendiente: formulario (solo agentes) -->
            <div v-else-if="puedeContactar" class="px-6 py-6 space-y-3">
                <p class="text-sm text-slate-600">
                    ¿Cómo se enteró el cliente de R&amp;R Inmobiliaria?
                </p>

                <textarea v-model="respuestaOrigen" rows="3" maxlength="255"
                    placeholder="Escribe cómo se enteró el cliente..." :disabled="guardandoOrigen || !puedeInteractuar"
                    class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-300 resize-none disabled:opacity-60 disabled:cursor-not-allowed"></textarea>

                <div class="flex justify-end">
                    <button @click="guardarOrigen"
                        :disabled="guardandoOrigen || !puedeGuardarOrigen || !puedeInteractuar"
                        class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed">
                        <svg v-if="guardandoOrigen" class="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24"
                            fill="none">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                            <path class="opacity-75" fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        {{ guardandoOrigen ? 'Guardando...' : 'Guardar origen' }}
                    </button>
                </div>
            </div>
        </div>

        <!-- Card: Acciones -->
        <div class="bg-white border border-slate-200 rounded-2xl shadow-sm">
            <!-- Animación de carga mientras se determina el estado de contacto (responsable de ocultar botones) -->
            <div v-if="cargando" class="px-6 py-8 flex items-center justify-center gap-2">
                <svg class="animate-spin h-5 w-5 text-slate-400" viewBox="0 0 24 24" fill="none">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span class="text-sm text-slate-400 font-medium">Cargando acciones...</span>
            </div>

            <div v-else class="px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div class="flex flex-wrap gap-2">
                    <button v-if="puedeContactar" @click="abrirModalWhatsapp" :disabled="!puedeInteractuar"
                        class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-sm font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-slate-200">

                        <IconWhatsapp class="w-6 h-6" /> WhatsApp
                    </button>
                    <button v-if="puedeContactar" @click="abrirModalEmail" :disabled="!puedeInteractuar"
                        class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-sm font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-slate-200">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
                            <path d="M22 6 12 13 2 6" />
                            <path d="M2 6h20v12H2z" />
                        </svg>
                        Email
                    </button>
                    <button v-if="puedeContactar" :disabled="cargandoTelefono || !puedeInteractuar"
                        @click="abrirModalLlamada"
                        class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-sm font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-slate-200">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                            stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
                            <path
                                d="M22 16.92v3a2 2 0 0 1-2.18 2A19.79 19.79 0 0 1 3.08 4.18 2 2 0 0 1 5.08 2h3a2 2 0 0 1 2 1.72c.12.9.34 1.78.65 2.61a2 2 0 0 1-.45 2.11L9.09 9.91a16 16 0 0 0 5 5l1.47-1.19a2 2 0 0 1 2.11-.45c.83.31 1.71.53 2.61.65A2 2 0 0 1 22 16.92z" />
                        </svg>
                        {{ cargandoTelefono ? 'Conectando...' : 'Llamada' }}
                    </button>

                </div>
                <div class="flex flex-wrap gap-2 sm:justify-end">

                    <!-- Solo aparece si estado es FALSE -->
                    <button v-if="!estadoContacto && puedeContactar" @click="abrirModalDesistio"
                        :disabled="!puedeDesistirOAgendar"
                        class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-sm font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-rose-50">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M9 9l6 6M15 9l-6 6" />
                        </svg>

                        Desistir
                    </button>


                    <!-- Solo aparece si estado es FALSE -->
                    <button v-if="!estadoContacto && puedeContactar" @click="agendarReunion"
                        :disabled="!puedeAgendarReunion || !puedeDesistirOAgendar"
                        class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-slate-900">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
                            <rect x="3" y="4" width="18" height="18" rx="2" />
                            <path d="M16 2v4M8 2v4M3 10h18" />
                        </svg>

                        Agendar reunión

                    </button>
                    <button v-if="puedeContactar" @click="abrirModalAgendarLlamada" :disabled="!puedeInteractuar"
                        class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-sm font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 7v5l3 2" />
                        </svg>
                        Agendar llamada
                    </button>
                </div>
            </div>
        </div>

        <!-- Modales -->
        <ModalEvidenciaWs v-if="idEstadoContacto" :visible="modalWhatsappAbierto" :id-estado-contacto="idEstadoContacto"
            @close="cerrarModalWhatsapp" @guardar="onGuardarWhatsapp" />
        <ModalEvidenciaGmail v-if="idEstadoContacto" :visible="modalEmailAbierto" :id-estado-contacto="idEstadoContacto"
            @close="cerrarModalEmail" @guardar="onGuardarEmail" />
        <ModalLlamada v-if="modalLlamadaAbierto" :visible="modalLlamadaAbierto" :numero-destino="numeroDestino"
            :nombre-cliente="nombreCliente" :nombre-proyecto="nombreProyecto" :estado-llamada="estadoLlamada"
            :duracion-segundos="duracionSegundos" :llamada-activa="llamadaActiva" :mic-silenciado="micSilenciado"
            @close="cerrarModalLlamada" @hangup="cerrarModalLlamada" @toggle-mic="toggleMic" />
        <ModalMotivoDesistio :visible="modalDesistioAbierto" @close="cerrarModalDesistio"
            @confirmar="onConfirmarDesistio" />
        <ModalAgendarReu :visible="modalAgendarReunionAbierto" :id-lead="idLead" :nombre-cliente="nombreCliente"
            :nombre-proyecto="nombreProyecto" @close="cerrarModalAgendarReunion"
            @reunion-agendada="onReunionAgendada" />

        <ModalAgendarLlamada :visible="modalAgendarLlamadaAbierto" :id-lead="idLead" :nombre-cliente="nombreCliente"
            :nombre-proyecto="nombreProyecto" @close="cerrarModalAgendarLlamada"
            @llamada-agendada="onLlamadaAgendada" />
    </div>
</template>

<script src="./ClientsContacto.ts" lang="ts"></script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
    transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
    opacity: 0;
}
</style>