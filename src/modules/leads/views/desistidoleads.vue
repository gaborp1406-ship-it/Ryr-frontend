<template>
  <div class="flex flex-col gap-4">

    <!-- ============ BUSCADOR ============ -->
    <div
      class="relative flex items-center rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <svg class="h-4 w-4 shrink-0 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"
        stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M21 21l-4.35-4.35m0 0a7.5 7.5 0 10-10.6 0 7.5 7.5 0 0010.6 0z" />
      </svg>
      <input v-model="busqueda" type="text" placeholder="Buscar cliente"
        class="w-full bg-transparent px-3 text-[15px] text-slate-700 placeholder:text-slate-400 outline-none">
    </div>

    <!-- ============ FILTROS ============ -->
    <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">

      <div class="flex flex-wrap items-center gap-3">

        <!-- Fecha (Desde / Hasta) -->
        <details class="group/fecha relative w-44">
       <summary
  class="relative flex w-full cursor-pointer list-none items-center justify-center rounded-md border px-7 py-2 text-[13px] font-semibold shadow-sm transition [&::-webkit-details-marker]:hidden"
  :class="fechaInicio || fechaFin
    ? 'border-[#2d8c4a]/60 bg-[#2d8c4a]/10 text-[#1e6236]'
    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'">
  Fecha
  <svg class="absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2 rotate-180 text-slate-400 transition-transform duration-200 group-open/fecha:rotate-0"
    viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
    <path stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6" />
  </svg>
</summary>

          <div
            class="absolute left-0 z-30 mt-2 w-64 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg">
            <div>
              <label class="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">Desde</label>
              <input v-model="fechaInicio" type="date"
                class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none transition focus:border-[#2d8c4a] focus:ring-4 focus:ring-[#2d8c4a]/10">
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">Hasta</label>
              <input v-model="fechaFin" type="date"
                class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none transition focus:border-[#2d8c4a] focus:ring-4 focus:ring-[#2d8c4a]/10">
            </div>
          </div>
        </details>

        <!-- Asesor (oculto si es agente) -->
        <FiltroSelect v-if="puedeFiltrarPorAsesor" v-model="idAsesorSeleccionado" :opciones="opcionesAsesor"
          placeholder="Asesor" texto-todos="Todos los asesores" :disabled="cargandoAsesores"
          @change="cambiarAsesor" />

        <!-- Proyecto -->
        <FiltroSelect v-model="proyectoSeleccionado" :opciones="opcionesProyecto" placeholder="Proyecto"
          texto-todos="Todos los proyectos" />

        <!-- Fuente -->
        <FiltroSelect v-model="fuenteSeleccionada" :opciones="opcionesFuente" placeholder="Fuente"
          texto-todos="Todas las fuentes" />

        <!-- Aplicar -->
        <button type="button" @click="aplicarFiltros" :disabled="cargandoLeads"
          class="rounded-full bg-[#0a0a0a] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60">
          {{ cargandoLeads ? 'Cargando...' : 'Aplicar filtros' }}
        </button>

        <!-- Limpiar -->
        <button type="button" @click="limpiarFiltros" :disabled="cargandoLeads"
          class="flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-60">
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
          Limpiar filtros
        </button>
      </div>

      <!-- Exportar (solo) -->
      <div class="flex flex-wrap items-center gap-3">
        <button v-if="puedeFiltrarPorAsesor" type="button" @click="abrirModalExportar" title="Exportar a Excel"
          class="flex items-center gap-1.5 rounded-full bg-[#1f7a4d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#186540]">
          Exportar Excel
        </button>
      </div>
    </div>

    <!-- ============ TABLA ============ -->
    <div class="flex-1 overflow-auto">
      <table class="min-w-full border-separate border-spacing-y-3">

        <thead class="text-slate-900 uppercase tracking-[0.08em]">
          <tr>
            <th class="px-4 py-2 text-left text-[12px] font-semibold">Cliente</th>
            <th class="px-4 py-2 text-left text-[12px] font-semibold">Proyecto</th>
            <th class="px-4 py-2 text-left text-[12px] font-semibold">Fuente</th>
            <th class="px-4 py-2 text-left text-[12px] font-semibold">Asesor</th>
            <th class="rlv-mono px-4 py-2 text-left text-[12px] font-semibold">Etapa</th>
            <th class="px-4 py-2 text-center text-[12px] font-semibold">Acciones</th>
          </tr>
        </thead>

        <tbody class="text-sm text-slate-700">

          <!-- SKELETON -->
          <template v-if="cargandoLeads">
            <tr v-for="n in 6" :key="'skeleton-' + n" class="animate-pulse">
              <td class="rounded-l-2xl border-y border-l border-slate-200/80 bg-white px-4 py-5">
                <div class="flex items-center gap-2.5">
                  <div class="h-7 w-7 shrink-0 rounded-full bg-slate-200"></div>
                  <div class="h-3 w-28 rounded bg-slate-200"></div>
                </div>
              </td>
              <td class="border-y border-slate-200/80 bg-white px-4 py-5">
                <div class="h-3 w-24 rounded bg-slate-200"></div>
              </td>
              <td class="border-y border-slate-200/80 bg-white px-4 py-5">
                <div class="h-3 w-16 rounded bg-slate-200"></div>
              </td>
              <td class="border-y border-slate-200/80 bg-white px-4 py-5">
                <div class="h-3 w-24 rounded bg-slate-200"></div>
              </td>
              <td class="border-y border-slate-200/80 bg-white px-4 py-5">
                <div class="h-3 w-20 rounded bg-slate-200"></div>
              </td>
              <td class="rounded-r-2xl border-y border-r border-slate-200/80 bg-white px-4 py-5">
                <div class="mx-auto h-6 w-16 rounded-full bg-slate-200"></div>
              </td>
            </tr>
          </template>

          <!-- DATOS -->
          <template v-else>
            <tr v-for="lead in leadsPaginados" :key="lead.id_lead"
              class="group transition-all duration-500 [&>td]:border-y [&>td]:border-slate-200/80 [&>td]:bg-white [&>td:first-child]:relative [&>td:first-child]:pl-7 [&>td:first-child]:rounded-l-2xl [&>td:first-child]:border-l [&>td:first-child]:before:absolute [&>td:first-child]:before:left-3 [&>td:first-child]:before:top-3 [&>td:first-child]:before:bottom-3 [&>td:first-child]:before:w-1 [&>td:first-child]:before:rounded-full [&>td:first-child]:before:bg-[#2d8c4a] [&>td:last-child]:rounded-r-2xl [&>td:last-child]:border-r hover:[&>td]:border-y-[#2d8c4a]/60 hover:[&>td]:bg-[#eef3f0] hover:[&>td:first-child]:border-l-[#2d8c4a]/60 hover:[&>td:last-child]:border-r-[#2d8c4a]/60">

              <td class="px-4 py-4">
                <div class="flex items-center gap-2.5">
                  <span
                    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2d8c4a]/10 text-xs font-semibold text-[#1e6236] rlv-mono">
                    {{ obtenerIniciales(lead.nombre_clientes) }}
                  </span>
                  <span class="font-medium text-slate-800">{{ lead.nombre_clientes }}</span>
                </div>
              </td>

              <td class="px-4 py-4">
                <span
                  class="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
                  {{ lead.nombre_proyecto }}
                </span>
              </td>

              <td class="px-4 py-4">
                <span
                  class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
                  <span class="h-1.5 w-1.5 rounded-full bg-[#2d8c4a]/60"></span>
                  {{ lead.nombre_fuente }}
                </span>
              </td>

              <td class="px-4 py-4 text-slate-800">{{ lead.nombre_asesor }}</td>

              <td class="rlv-mono px-4 py-4 tabular-nums text-slate-500">{{ lead.nombre_etapa }}</td>

              <!-- ACCIONES -->
              <td class="px-4 py-4 text-center">
                <div class="inline-flex items-center gap-2">
                  <button type="button" title="Ver lead" @click="verLead(lead)"
                    class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 transition-colors hover:border-[#2d8c4a]/50 hover:bg-[#2d8c4a]/10 hover:text-[#1e6236]">
                    <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round"
                        d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                      <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </button>

                  <button v-if="mostrarBotonReabrir(lead)" type="button" :disabled="reabriendoId === lead.id_lead"
                    @click="reabrirLead(lead)"
                    class="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-500 transition-colors hover:border-[#2d8c4a]/50 hover:bg-[#2d8c4a]/10 hover:text-[#1e6236] disabled:cursor-not-allowed disabled:opacity-50">
                    <svg v-if="reabriendoId === lead.id_lead" class="h-4 w-4 animate-spin" viewBox="0 0 24 24"
                      fill="none">
                      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <svg v-else class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M3 12a9 9 0 1 1 3 6.7" />
                      <path d="M3 16v-4h4" />
                    </svg>
                    {{ reabriendoId === lead.id_lead ? 'Reabriendo...' : 'Reabrir' }}
                  </button>
                </div>
              </td>
            </tr>

            <tr v-if="leadsFiltrados.length === 0">
              <td colspan="6"
                class="rounded-2xl border border-slate-200/80 bg-white px-4 py-8 text-center text-sm text-slate-400">
                No se encontraron leads con los filtros seleccionados.
              </td>
            </tr>
          </template>

        </tbody>
      </table>
    </div>

    <!-- ============ PAGINACIÓN ============ -->
    <div v-if="!cargandoLeads && leadsFiltrados.length > 0" class="flex flex-col items-center gap-3 select-none">

      <div v-if="totalPaginas > 1" class="flex items-center justify-center gap-6">
        <button type="button" @click="irAPagina(paginaActual - 1)" :disabled="paginaActual === 1"
          class="flex items-center gap-1.5 text-sm font-medium transition-colors"
          :class="paginaActual === 1 ? 'text-slate-300 cursor-not-allowed' : 'text-slate-400 hover:text-slate-600'">
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Anterior
        </button>

        <div class="rlv-mono flex items-center gap-3 text-sm">
          <button v-for="pagina in paginasVisibles" :key="pagina" type="button" @click="irAPagina(pagina)"
            class="transition-colors"
            :class="pagina === paginaActual ? 'font-semibold text-slate-900' : 'text-[#2d8c4a] hover:text-[#1e6236]'">
            {{ pagina }}
          </button>
        </div>

        <button type="button" @click="irAPagina(paginaActual + 1)" :disabled="paginaActual === totalPaginas"
          class="flex items-center gap-1.5 text-sm font-semibold transition-colors"
          :class="paginaActual === totalPaginas ? 'text-slate-300 cursor-not-allowed' : 'text-[#2d8c4a] hover:text-[#1e6236]'">
          Siguiente
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>

    <!-- ============ MODAL EXPORTAR EXCEL ============ -->
    <div v-if="modalExportarAbierto"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
      @click.self="cerrarModalExportar">
      <div role="dialog" aria-modal="true" aria-labelledby="titulo-exportar"
        class="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">

        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div class="flex items-center gap-2">
            <span class="h-1.5 w-1.5 rounded-full bg-[#2d8c4a]"></span>
            <h3 id="titulo-exportar" class="text-sm font-semibold uppercase tracking-wide text-slate-900">
              Exportar leads desistidos
            </h3>
          </div>
          <button type="button" aria-label="Cerrar" :disabled="exportando" @click="cerrarModalExportar"
            class="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:cursor-not-allowed disabled:opacity-50">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="space-y-4 px-6 py-5">
          <p class="text-xs text-slate-500">
            Elige los filtros y descarga el Excel con los datos del lead, motivo y comentarios.
          </p>

          <div v-if="puedeFiltrarPorAsesor">
            <label class="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">Agente</label>
            <FiltroSelect v-model="exportIdAsesor" :opciones="opcionesAsesor" placeholder="Todos los agentes"
              texto-todos="Todos los agentes" :disabled="cargandoAsesores || exportando" ancho="w-full" />
          </div>

          <div>
            <label class="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">
              Estado de contacto
            </label>
            <FiltroSelect v-model="exportEstadoContacto" :opciones="opcionesEstadoContacto"
              placeholder="Todos" texto-todos="Todos" :disabled="exportando" ancho="w-full" />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Fecha inicio
              </label>
              <input v-model="exportFechaInicio" type="date" :disabled="exportando"
                class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm outline-none transition focus:border-[#2d8c4a] focus:ring-4 focus:ring-[#2d8c4a]/10 disabled:opacity-60" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Fecha fin
              </label>
              <input v-model="exportFechaFin" type="date" :disabled="exportando"
                class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm outline-none transition focus:border-[#2d8c4a] focus:ring-4 focus:ring-[#2d8c4a]/10 disabled:opacity-60" />
            </div>
          </div>

          <p v-if="rangoFechasInvalido" class="text-xs font-medium text-red-600">
            La fecha inicio no puede ser mayor a la fecha fin.
          </p>
        </div>

        <div class="flex items-center justify-between gap-3 rounded-b-2xl border-t border-slate-100 bg-slate-50/60 px-6 py-4">
          <button type="button" :disabled="exportando" @click="limpiarFiltrosExportar"
            class="text-sm font-semibold text-slate-500 transition hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
            Limpiar filtros
          </button>

          <div class="flex gap-3">
            <button type="button" :disabled="exportando" @click="cerrarModalExportar"
              class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-60">
              Cancelar
            </button>
            <button type="button" :disabled="exportando || rangoFechasInvalido" @click="exportarExcel"
              class="inline-flex items-center gap-2 rounded-lg bg-[#2d8c4a] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1e6236] disabled:cursor-not-allowed disabled:opacity-60">
              <svg v-if="exportando" class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              {{ exportando ? 'Exportando...' : 'Exportar' }}
            </button>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script src="./desistidoleads" lang="ts"></script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&display=swap');

.rlv-display {
  font-family: 'Space Grotesk', 'Inter', sans-serif;
  letter-spacing: -0.01em;
}

.rlv-mono {
  font-family: 'JetBrains Mono', ui-monospace, monospace;
}
</style>