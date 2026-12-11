<template>
    <div class="p-6">

        <div class="bg-white border border-slate-200 rounded-2xl shadow-sm">

            <!-- Encabezado -->
            <div class="flex items-center justify-between gap-2 px-6 py-5 border-b border-slate-100">
                <div class="flex items-center gap-2">
                    <span class="w-1.5 h-1.5 rounded-full bg-[#2d8c4a]"></span>
                    <h2 class="text-sm font-semibold text-slate-900 uppercase tracking-wide">
                        Información del Lead
                    </h2>
                    <span v-if="editando"
                        class="ml-2 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600 border border-amber-200">
                        Editando
                    </span>
                </div>

                <button v-if="puedeEditar && lead && !editando" type="button" @click="iniciarEdicion"
                    class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-500 transition hover:border-[#2d8c4a]/40 hover:bg-[#2d8c4a]/[0.06] hover:text-[#1e6236]">
                    <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round"
                            d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" />
                    </svg>
                    Editar
                </button>
            </div>

            <!-- Datos -->
            <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-5 px-6 py-6">

                <div>
                    <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
                        Nombre
                    </p>

                    <input v-if="editando" v-model="form.nombres" :disabled="guardando" maxlength="100"
                        placeholder="Ingrese el nombre"
                        class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm outline-none focus:border-[#2d8c4a] focus:ring-4 focus:ring-[#2d8c4a]/10 disabled:opacity-60" />

                    <p v-else class="text-sm font-semibold text-slate-800">
                        {{ lead?.nombres }}
                    </p>
                </div>

                <div>
                    <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
                        DNI
                    </p>

                    <input v-if="editando" v-model="form.dni" @input="onDniInput" @keyup.enter="guardarCambios"
                        :disabled="guardando" maxlength="10" inputmode="numeric" placeholder="Ingrese el DNI"
                        class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm outline-none focus:border-[#2d8c4a] focus:ring-4 focus:ring-[#2d8c4a]/10 disabled:opacity-60" />

                    <p v-else class="text-sm font-semibold text-slate-800">
                        {{ lead?.numero_documento || '—' }}
                    </p>
                </div>

                <div>
                    <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
                        N.º Teléfono
                    </p>

                    <input v-if="editando" v-model="form.telefono" :disabled="guardando" maxlength="30" type="tel"
                        placeholder="Ingrese el teléfono"
                        class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm outline-none focus:border-[#2d8c4a] focus:ring-4 focus:ring-[#2d8c4a]/10 disabled:opacity-60" />

                    <p v-else class="text-sm font-semibold text-slate-800">
                        {{ lead?.telefono || '—' }}
                    </p>
                </div>

                <!-- Proyecto(s): edición = select del principal; lectura = todos los proyectos del lead -->
                <div>
                    <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
                        {{ !editando && proyectosLead.length > 1 ? 'Proyectos' : 'Proyecto' }}
                    </p>

                    <select v-if="editando" v-model.number="form.id_proyecto" :disabled="guardando"
                        class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm outline-none transition focus:border-[#2d8c4a] focus:ring-4 focus:ring-[#2d8c4a]/10 disabled:opacity-60">
                        <option value="" disabled>Seleccione</option>
                        <option v-for="p in proyectos" :key="p.id_proyecto" :value="p.id_proyecto">
                            {{ p.nombre }}
                        </option>
                    </select>

                    <!-- Lista de proyectos del lead -->
                    <div v-else-if="proyectosLead.length > 0">
                        <div class="flex flex-wrap gap-1.5">
                            <span v-for="p in proyectosLead" :key="p.id_proyecto" :title="detalleProyecto(p)"
                                class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold"
                                :class="p.es_principal
                                    ? 'border-[#2d8c4a]/30 bg-[#2d8c4a]/10 text-[#1e6236]'
                                    : 'border-slate-200 bg-slate-50 text-slate-600'">

                                <!-- Estrella llena = principal -->
                                <svg v-if="p.es_principal" class="h-3 w-3 text-[#2d8c4a]" viewBox="0 0 24 24"
                                    fill="currentColor">
                                    <path
                                        d="M11.48 3.5a.56.56 0 011.04 0l2.13 5.11c.09.22.3.37.54.39l5.52.44c.5.04.7.66.32.99l-4.2 3.6a.56.56 0 00-.18.56l1.29 5.38a.56.56 0 01-.84.61l-4.73-2.89a.56.56 0 00-.58 0l-4.73 2.89a.56.56 0 01-.84-.61l1.29-5.38a.56.56 0 00-.18-.56l-4.2-3.6a.56.56 0 01.32-.99l5.52-.44a.56.56 0 00.54-.39L11.48 3.5z" />
                                </svg>

                                {{ p.proyecto }}

                                <!-- Estrella vacía = hacer principal -->
                                <button v-if="puedeEditar && !p.es_principal" type="button"
                                    @click="hacerPrincipal(p)" :disabled="cambiandoPrincipal"
                                    title="Marcar como proyecto principal"
                                    class="inline-flex h-4 w-4 items-center justify-center rounded-full text-slate-400 transition hover:bg-[#2d8c4a]/10 hover:text-[#2d8c4a] disabled:cursor-not-allowed disabled:opacity-50">
                                    <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                        stroke-width="2">
                                        <path stroke-linecap="round" stroke-linejoin="round"
                                            d="M11.48 3.5a.56.56 0 011.04 0l2.13 5.11c.09.22.3.37.54.39l5.52.44c.5.04.7.66.32.99l-4.2 3.6a.56.56 0 00-.18.56l1.29 5.38a.56.56 0 01-.84.61l-4.73-2.89a.56.56 0 00-.58 0l-4.73 2.89a.56.56 0 01-.84-.61l1.29-5.38a.56.56 0 00-.18-.56l-4.2-3.6a.56.56 0 01.32-.99l5.52-.44a.56.56 0 00.54-.39L11.48 3.5z" />
                                    </svg>
                                </button>
                            </span>
                        </div>

                        <p v-if="proyectosLead.length > 1" class="mt-1.5 text-[11px] text-slate-400">
                            La estrella llena es el proyecto principal.
                            <template v-if="puedeEditar">Toca una estrella vacía para cambiarlo.</template>
                        </p>
                    </div>

                    <!-- Respaldo si aún no cargó la lista -->
                    <p v-else class="text-sm font-semibold text-slate-800">
                        {{ lead?.proyecto }}
                    </p>
                </div>

                <div>
                    <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">Fuente</p>
                    <span
                        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2d8c4a]/10 text-[#2d8c4a] text-xs font-semibold">
                        <span class="w-1.5 h-1.5 rounded-full bg-[#2d8c4a]"></span>
                        {{ lead?.fuente }}
                    </span>
                </div>

                <div>
                    <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
                        Fecha de ingreso
                    </p>

                    <p class="text-sm font-semibold text-slate-800">
                        {{ formatFechaSimple(lead?.fecha_ingreso) }}
                    </p>
                </div>

                <div>
                    <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
                        Hora de ingreso
                    </p>

                    <p class="text-sm font-semibold text-slate-800">
                        {{ formatHoraSimple(lead?.hora_ingreso) }}
                    </p>
                </div>

                <!-- Estado de reasignación -->
                <div>
                    <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
                        Estado del lead
                    </p>

                    <div v-if="loadingReasignacion" class="text-xs font-medium text-slate-400">
                        Verificando...
                    </div>

                    <span v-else-if="estadoReasignacion?.es_reasignado"
                        class="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
                        {{ authStore.isAgent
                            ? 'Reasignado'
                            : `Reasignado de ${estadoReasignacion.nombre_asesor_anterior || 'Asesor desconocido'}`
                        }}
                    </span>

                    <span v-else-if="estadoReasignacion && !estadoReasignacion.es_reasignado"
                        class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                        Nuevo
                    </span>

                    <span v-else class="text-xs font-medium text-slate-400">
                        No disponible
                    </span>
                </div>

            </div>

            <!-- Resumen del Bot -->
            <div class="border-t border-slate-100 px-6 py-6">
                <div class="mb-4 flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5">
                        <span
                            class="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#2d8c4a] to-[#1e6236] text-white shadow-sm">
                            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                stroke-width="2">
                                <path stroke-linecap="round" stroke-linejoin="round"
                                    d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
                            </svg>
                        </span>
                        <div>
                            <h3 class="text-sm font-semibold uppercase tracking-wide text-slate-900">Resumen de ARIA
                            </h3>
                        </div>
                    </div>

                    <span v-if="historialResumenes.length > 0"
                        class="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                        {{ historialResumenes.length + 1 }} resúmenes
                    </span>
                </div>

                <!-- Resumen más reciente -->
                <div v-if="resumenActual"
                    class="relative overflow-hidden rounded-2xl border border-[#2d8c4a]/15 bg-gradient-to-br from-[#2d8c4a]/[0.06] via-white to-white p-5 shadow-sm">
                    <span class="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#2d8c4a] to-[#1e6236]"></span>

                   

                    <p class="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                        {{ resumenActual.resumen || 'Sin contenido.' }}
                    </p>
                </div>

                <!-- Estado vacío -->
                <div v-else
                    class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-8 text-center">
                    <span
                        class="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                            stroke-width="1.8">
                            <path stroke-linecap="round" stroke-linejoin="round"
                                d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM21 12c0 4.556-4.03 8.25-9 8.25a9.76 9.76 0 01-2.555-.337A5.97 5.97 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
                        </svg>
                    </span>
                    <p class="text-sm font-medium text-slate-500">Este lead aún no tiene resumen del bot</p>
                </div>

                <!-- Historial -->
                <div v-if="historialResumenes.length > 0" class="mt-4">
                    <button type="button" @click="mostrarHistorial = !mostrarHistorial"
                        class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-[#1e6236]">
                        <svg class="h-3.5 w-3.5 transition-transform duration-200"
                            :class="{ 'rotate-180': mostrarHistorial }" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="2.5">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                        {{ mostrarHistorial ? 'Ocultar' : 'Ver' }} resúmenes anteriores ({{ historialResumenes.length
                        }})
                    </button>

                    <!-- Línea de tiempo -->
                    <ol v-if="mostrarHistorial" class="relative mt-4 space-y-4 border-l-2 border-slate-100 pl-5">
                        <li v-for="r in historialResumenes" :key="r.id" class="relative">
                            <span
                                class="absolute -left-[27px] top-4 h-3 w-3 rounded-full border-2 border-white bg-slate-300 ring-2 ring-slate-100"></span>

                            <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                                <div class="mb-2 flex flex-wrap items-center gap-2">
                                    <span class="text-[11px] font-medium text-slate-400">Resumen #{{ r.id }}</span>
                                    <span v-if="r.resultado"
                                        class="inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                                        :class="estiloResultado(r.resultado)">
                                        {{ r.resultado }}
                                    </span>
                                </div>
                                <p class="whitespace-pre-line text-sm leading-relaxed text-slate-600">
                                    {{ r.resumen || 'Sin contenido.' }}
                                </p>
                            </div>
                        </li>
                    </ol>
                </div>
            </div>

            <!-- Guardar / Cancelar -->
            <div v-if="editando"
                class="border-t border-slate-100 bg-slate-50/60 px-6 py-4 flex justify-end gap-3 rounded-b-2xl">
                <button type="button" @click="cancelarEdicion" :disabled="guardando"
                    class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-60">
                    Cancelar
                </button>

                <button type="button" @click="guardarCambios" :disabled="guardando"
                    class="inline-flex items-center gap-2 rounded-lg bg-[#2d8c4a] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1e6236] disabled:opacity-60 disabled:cursor-not-allowed">
                    <svg v-if="guardando" class="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    <svg v-else class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                        stroke-width="2.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                    {{ guardando ? "Guardando..." : "Guardar cambios" }}
                </button>
            </div>

            <!-- Contactar -->
            <div v-if="lead && !lead.estado && puedeContactar && !editando"
                class="border-t border-slate-100 px-6 py-4 flex justify-end">
                <button @click="contactarLead" :disabled="loadingContactar"
                    class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-[#2d8c4a] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors duration-200">

                    <svg v-if="!loadingContactar" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                        stroke-width="2" class="w-4 h-4">
                        <path
                            d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.902.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.908.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>

                    <svg v-else class="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>

                    {{ loadingContactar ? "Cargando..." : "Contactar" }}
                </button>
            </div>

        </div>

    </div>
</template>
<script src="./ClientsAsignar.ts" lang="ts"></script>