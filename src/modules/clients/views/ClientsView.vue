<template>
  <div class="flex flex-col gap-4" @click="cerrarCombos">
    <!-- ============ BUSCADOR ============ -->
    <div
      class="relative flex items-center rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
      @click.self="cerrarCombos">
      <svg class="h-4 w-4 shrink-0 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"
        stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M21 21l-4.35-4.35m0 0a7.5 7.5 0 10-10.6 0 7.5 7.5 0 0010.6 0z" />
      </svg>
      <input v-model="search" @input="onBuscarTexto" type="text" placeholder="Buscar cliente, DNI o teléfono"
        class="w-full bg-transparent px-3 text-[15px] text-slate-700 placeholder:text-slate-400 outline-none">

    </div>

    <!-- ============ FILTROS + FASE + EXPORTAR ============ -->
    <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between" @click.self="cerrarCombos">

      <!-- Píldoras de filtro -->
      <div class="flex flex-wrap items-center gap-3">

        <!-- Fecha (Desde / Hasta) -->
        <details class="group/fecha relative w-44" @click.stop>

          <summary
            class="relative flex w-full cursor-pointer list-none items-center justify-center rounded-md border px-7 py-2 text-[13px] font-semibold shadow-sm transition [&::-webkit-details-marker]:hidden"
            :class="filtroFechaInicio || filtroFechaFin
              ? 'border-[#2d8c4a]/60 bg-[#2d8c4a]/10 text-[#1e6236]'
              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'">
            Fecha
            <svg
              class="absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2 rotate-180 text-slate-400 transition-transform duration-200 group-open/fecha:rotate-0"
              viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6" />
            </svg>
          </summary>

          <div
            class="absolute left-0 z-30 mt-2 w-64 space-y-3 rounded-lg border border-slate-300 bg-white p-4 shadow-lg">
            <div>
              <label class="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">Desde</label>
              <input v-model="filtroFechaInicio" @change="onCambioFecha" type="date"
                class="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none transition focus:border-[#0a0a0a] focus:ring-2 focus:ring-[#0a0a0a]/10">
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">Hasta</label>
              <input v-model="filtroFechaFin" @change="onCambioFecha" type="date"
                class="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none transition focus:border-[#0a0a0a] focus:ring-2 focus:ring-[#0a0a0a]/10">
            </div>
          </div>
        </details>

        <FiltroSelect v-if="!authStore.isAgent" v-model="filtroAsesor" :opciones="opcionesAsesorCombo"
          placeholder="Asesor" texto-todos="Todos los asesores" @change="onCambioFiltro" />

        <FiltroSelect v-model="filtroProyecto" :opciones="opcionesProyectoCombo" placeholder="Proyecto"
          texto-todos="Todos los proyectos" @change="onCambioFiltro" />

        <FiltroSelect v-model="filtroFuente" :opciones="opcionesFuenteCombo" placeholder="Fuente"
          texto-todos="Todas las fuentes" @change="onCambioFiltro" />

        <FiltroSelect v-model="filtroEtapa" :opciones="opcionesEtapaCombo" placeholder="Etapa"
          texto-todos="Todas las etapas" @change="onCambioFiltro" />
        <button v-if="hayFiltrosActivos" type="button" @click="limpiarFiltros"
          class="flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-500">
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
          Limpiar filtros
        </button>
      </div>

      <!-- Toggle Fase + Exportar -->
      <!-- Toggle Fase + Exportar -->
      <div class="flex flex-wrap items-center gap-3">
        <button type="button" @click="seleccionarFase(1)"
          class="rounded-full border px-5 py-2.5 text-sm font-semibold transition-all duration-200" :class="filtroFase === 1
            ? 'border-transparent bg-[#0a0a0a] text-white'
            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'">
          Candidato
        </button>
        <button type="button" @click="seleccionarFase(2)"
          class="rounded-full border px-5 py-2.5 text-sm font-semibold transition-all duration-200" :class="filtroFase === 2
            ? 'border-transparent bg-[#0a0a0a] text-white'
            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'">
          Oportunidad
        </button>

        <button type="button" @click="abrirExportar" title="Exportar a Excel"
          class="flex items-center gap-1.5 rounded-full bg-[#1f7a4d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#186540]">
          Exportar Excel
        </button>
      </div>
    </div>

    <!-- ============ TÍTULO DE TABLA ============ -->


    <!-- ============ TABLA ============ -->
    <div class="flex-1 overflow-auto" @click="cerrarCombos">
      <table class="min-w-full border-separate border-spacing-y-3">
        <thead class="text-slate-900 uppercase tracking-[0.08em]">
          <tr>
            <th class="rlv-mono px-4 py-2 text-left text-[12px] font-semibold">Fecha</th>
            <th class="px-4 py-2 text-left text-[12px] font-semibold">Asesor</th>
            <th class="px-4 py-2 text-left text-[12px] font-semibold">Proyecto</th>
            <th class="px-4 py-2 text-left text-[12px] font-semibold">Cliente</th>
            <th class="rlv-mono px-4 py-2 text-left text-[12px] font-semibold">DNI</th>
            <th class="px-4 py-2 text-left text-[12px] font-semibold">Fuente</th>
            <th class="px-4 py-2 text-left text-[12px] font-semibold">Etapa</th>
           <th class="px-4 py-2 text-left text-[12px] font-semibold">Última interacción</th>
<th class="px-4 py-2 text-center text-[12px] font-semibold">Mensajes sin leer</th>
<th class="px-4 py-2 text-center text-[12px] font-semibold">Acciones</th>
          </tr>
        </thead>

        <tbody class="text-sm text-slate-700">

          <template v-if="cargando">
            <tr v-for="n in 6" :key="'skeleton-' + n" class="animate-pulse">
              <td class="rounded-l-2xl border-y border-l border-slate-200/80 bg-white px-4 py-5">
                <div class="h-3 w-16 rounded bg-slate-200"></div>
              </td>
              <td class="border-y border-slate-200/80 bg-white px-4 py-5">
                <div class="flex items-center gap-2.5">
                  <div class="h-7 w-7 shrink-0 rounded-full bg-slate-200"></div>
                  <div class="h-3 w-24 rounded bg-slate-200"></div>
                </div>
              </td>
              <td class="border-y border-slate-200/80 bg-white px-4 py-5">
                <div class="h-3 w-20 rounded bg-slate-200"></div>
              </td>
              <td class="border-y border-slate-200/80 bg-white px-4 py-5">
                <div class="h-3 w-28 rounded bg-slate-200"></div>
              </td>
              <td class="border-y border-slate-200/80 bg-white px-4 py-5">
                <div class="h-3 w-16 rounded bg-slate-200"></div>
              </td>
              <td class="border-y border-slate-200/80 bg-white px-4 py-5">
                <div class="h-3 w-16 rounded bg-slate-200"></div>
              </td>
              <td class="border-y border-slate-200/80 bg-white px-4 py-5">
                <div class="h-3 w-16 rounded bg-slate-200"></div>
              </td>
              <td class="border-y border-slate-200/80 bg-white px-4 py-5">
                <div class="h-3 w-28 rounded bg-slate-200"></div>
              </td>
              <td class="border-y border-slate-200/80 bg-white px-4 py-5">
  <div class="mx-auto h-5 w-14 rounded-full bg-slate-200"></div>
</td>
              <td class="rounded-r-2xl border-y border-r border-slate-200/80 bg-white px-4 py-5">
                <div class="mx-auto h-6 w-6 rounded-full bg-slate-200"></div>
              </td>
            </tr>
          </template>

          <template v-else>
            <tr v-for="cliente in clientesPaginados" :key="cliente.id_lead"
              class="group transition-all duration-500 [&>td]:border-y [&>td]:border-slate-200/80 [&>td]:bg-white [&>td:first-child]:relative [&>td:first-child]:pl-7 [&>td:first-child]:rounded-l-2xl [&>td:first-child]:border-l [&>td:first-child]:before:absolute [&>td:first-child]:before:left-3 [&>td:first-child]:before:top-3 [&>td:first-child]:before:bottom-3 [&>td:first-child]:before:w-1 [&>td:first-child]:before:rounded-full [&>td:first-child]:before:bg-[#2d8c4a] [&>td:last-child]:rounded-r-2xl [&>td:last-child]:border-r hover:[&>td]:border-y-[#2d8c4a]/60 hover:[&>td]:bg-[#eef3f0] hover:[&>td:first-child]:border-l-[#2d8c4a]/60 hover:[&>td:last-child]:border-r-[#2d8c4a]/60"
              :class="idsSaliendo.has(cliente.id_lead) ? 'opacity-0 -translate-x-6 [&>td]:!bg-red-50' : ''">
              <td class="rlv-mono px-4 py-4 whitespace-nowrap text-slate-500">{{ cliente.fecha_asignacion }}</td>

              <td class="px-4 py-4">
                <div class="flex items-center gap-2.5">
                  <span
                    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2d8c4a]/10 text-xs font-semibold text-[#1e6236] rlv-mono">
                    {{cliente.nombre_asesor ? cliente.nombre_asesor.trim().split(' ').filter(Boolean).map(w =>
                      w[0]).slice(0, 2).join('').toUpperCase() : '—'}}
                  </span>
                  <span class="font-medium text-slate-800">{{ cliente.nombre_asesor }}</span>
                </div>
              </td>

              <td class="px-4 py-4">
                <span
                  class="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
                  {{ cliente.proyecto }}
                </span>
              </td>
              <td class="px-4 py-4 font-normal text-slate-800">{{ cliente.cliente }}</td>
              <td class="rlv-mono px-4 py-4 tabular-nums text-slate-500">{{ cliente.dni_cliente || '—' }}</td>

              <td class="px-4 py-4">
                <span
                  class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
                  <span class="h-1.5 w-1.5 rounded-full bg-[#2d8c4a]/60"></span>
                  {{ cliente.fuente }}
                </span>
              </td>
              <td class="rlv-mono px-4 py-4 tabular-nums text-slate-500">{{ cliente.etapa_actual }}</td>

              <!-- Última interacción -->
              <td class="px-4 py-4 whitespace-nowrap">
                <div class="flex items-center gap-2.5">
                  <span class="h-2.5 w-2.5 shrink-0 rounded-full" :class="claseDot(cliente.dias_sin_contacto)"></span>
                  <div class="leading-tight">
                    <p class="rlv-mono text-[13px] font-medium text-slate-800">
                      {{ formatUltimaInteraccion(cliente.ultima_interaccion) }}
                    </p>
                    <p class="text-xs text-slate-400">
                      {{ etiquetaDias(cliente.dias_sin_contacto) }}
                      <template v-if="cliente.tipo_ultima_interaccion"> · {{
                        etiquetaTipo(cliente.tipo_ultima_interaccion) }}</template>
                    </p>
                  </div>
                </div>
              </td>

              <!-- Mensajes sin leer -->
<td class="px-4 py-4 text-center whitespace-nowrap">
  <span v-if="cliente.no_leidos > 0"
    class="inline-flex items-center gap-1.5 rounded-full border border-red-100 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600">
    <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path stroke-linecap="round" stroke-linejoin="round"
        d="M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4-.8L3 20l1.3-3.9A7.6 7.6 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
    {{ cliente.no_leidos > 99 ? '99+' : cliente.no_leidos }}
    {{ cliente.no_leidos === 1 ? 'nuevo' : 'nuevos' }}
  </span>
  <span v-else class="text-xs text-slate-300">—</span>
</td>
              <td class="px-4 py-4 text-center">
                <div class="inline-flex items-center gap-2">
                  <button type="button" @click="verLead(cliente.id_lead)" title="Ver detalle del lead"
                    class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 transition-colors hover:border-[#2d8c4a]/50 hover:bg-[#2d8c4a]/10 hover:text-[#1e6236]">
                    <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round"
                        d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                      <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </button>
                  <button type="button" @click.stop="verEmbudo(cliente.id_lead)" title="Ver embudo de ventas"
                    class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 transition-colors hover:border-[#2d8c4a]/50 hover:bg-[#2d8c4a]/10 hover:text-[#1e6236]">
                    <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round"
                        d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
                    </svg>
                  </button>
                  <button v-if="mostrarBotonReasignar(cliente)" type="button" @click.stop="abrirReasignar(cliente)"
                    title="Reasignar lead"
                    class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 transition-colors hover:border-[#2d8c4a]/50 hover:bg-[#2d8c4a]/10 hover:text-[#1e6236]">
                    <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round"
                        d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
                    </svg>
                  </button>
                </div>
              </td>
            </tr>

            <tr v-if="clientesPaginados.length === 0">
              <td colspan="10"
                class="rounded-2xl border border-slate-200/80 bg-white px-4 py-8 text-center text-sm text-slate-400">
                No se encontraron clientes potenciales con los filtros aplicados.
              </td>
            </tr>
          </template>

        </tbody>
      </table>
    </div>

    <!-- ============ PAGINACIÓN ============ -->
    <div v-if="!cargando && totalRegistros > 0" class="flex flex-col items-center gap-3 select-none">

      <div v-if="totalPaginas > 1" class="flex items-center justify-center gap-6">
        <button type="button" @click="irPaginaAnterior" :disabled="paginaActual === 1"
          class="flex items-center gap-1.5 text-sm font-medium transition-colors"
          :class="paginaActual === 1 ? 'text-slate-300 cursor-not-allowed' : 'text-slate-400 hover:text-slate-600'">
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Anterior
        </button>

        <div class="rlv-mono flex items-center gap-3 text-sm">
          <template v-for="(pagina, idx) in paginasVisibles" :key="idx">
            <span v-if="pagina === '...'" class="text-slate-300">…</span>
            <button v-else type="button" @click="irAPagina(pagina)" class="transition-colors"
              :class="pagina === paginaActual ? 'font-semibold text-slate-900' : 'text-[#2d8c4a] hover:text-[#1e6236]'">
              {{ pagina }}
            </button>
          </template>
        </div>

        <button type="button" @click="irPaginaSiguiente" :disabled="paginaActual === totalPaginas"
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
    <div v-if="mostrarModalExportar"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
      @click.self="cerrarExportar">

      <div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">

        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div class="flex items-center gap-2">
            <span class="h-1.5 w-1.5 rounded-full bg-[#2d8c4a]"></span>
            <h3 class="text-sm font-semibold uppercase tracking-wide text-slate-900">Exportar a Excel</h3>
          </div>
          <button type="button" @click="cerrarExportar" :disabled="exportando"
            class="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="space-y-4 px-6 py-5">

        <p class="text-xs text-slate-500">
  Elige el rango de fechas de asignación,
  <template v-if="!authStore.isAgent">un asesor </template>
  y las etapas que quieres exportar.
  Si dejas todo vacío se exportan todos los registros.
</p>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Fecha inicio
              </label>
              <input v-model="formExportar.fecha_inicio" type="date" :disabled="exportando"
                class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm outline-none transition focus:border-[#2d8c4a] focus:ring-4 focus:ring-[#2d8c4a]/10 disabled:opacity-60">
            </div>

            <div>
              <label class="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Fecha fin
              </label>
              <input v-model="formExportar.fecha_fin" type="date" :disabled="exportando"
                class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm outline-none transition focus:border-[#2d8c4a] focus:ring-4 focus:ring-[#2d8c4a]/10 disabled:opacity-60">
            </div>
          </div>

          <!-- Solo visible si NO es asesor -->
          <div v-if="!authStore.isAgent">
            <label class="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">
              Asesor
            </label>
            <FiltroSelect v-model="formExportar.id_asesor" :opciones="opcionesAsesorCombo"
              placeholder="Todos los asesores" texto-todos="Todos los asesores" :disabled="exportando" ancho="w-full"
              compacto />
          </div>
          <!-- Etapas -->
          <div>
            <div class="mb-1.5 flex items-center justify-between">
              <label class="block text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Etapas
              </label>
              <div class="flex items-center gap-3 text-[11px] font-medium">
                <button type="button" @click="seleccionarTodasEtapas" :disabled="exportando"
                  class="text-[#2d8c4a] hover:text-[#1e6236]">
                  Todas
                </button>
                <button type="button" @click="limpiarEtapasExportar" :disabled="exportando"
                  class="text-slate-400 hover:text-slate-600">
                  Ninguna
                </button>
              </div>
            </div>

            <div v-if="cargandoEtapasExportar" class="text-xs text-slate-400">Cargando etapas...</div>

            <div v-else class="flex flex-wrap gap-2">
              <button v-for="etapa in etapasExportar" :key="etapa.id" type="button"
                @click="toggleEtapaExportar(etapa.id)" :disabled="exportando"
                class="rounded-full border px-3 py-1.5 text-xs font-medium transition disabled:opacity-60" :class="formExportar.etapas.includes(etapa.id)
                  ? 'border-[#2d8c4a]/60 bg-[#2d8c4a]/10 text-[#1e6236]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'">
                {{ etapa.nombre }}
              </button>
            </div>

            <p class="mt-1.5 text-xs text-slate-400">
              {{ formExportar.etapas.length
                ? formExportar.etapas.length + ' etapa(s) seleccionada(s)'
                : 'Sin selección: se exportan todas las etapas.' }}
            </p>
          </div>
        </div>

        <div class="flex justify-end gap-3 rounded-b-2xl border-t border-slate-100 bg-slate-50/60 px-6 py-4">
          <button type="button" @click="cerrarExportar" :disabled="exportando"
            class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-60">
            Cancelar
          </button>
          <button type="button" @click="confirmarExportar" :disabled="exportando"
            class="inline-flex items-center gap-2 rounded-lg bg-[#2d8c4a] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1e6236] disabled:cursor-not-allowed disabled:opacity-60">
            <svg v-if="exportando" class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
            </svg>
            <svg v-else class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round"
                d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            {{ exportando ? 'Generando...' : 'Descargar' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ============ MODAL REASIGNAR ============ -->
    <div v-if="mostrarModalReasignar"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
      @click.self="cerrarReasignar">

      <div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">

        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div class="flex items-center gap-2">
            <span class="h-1.5 w-1.5 rounded-full bg-[#2d8c4a]"></span>
            <h3 class="text-sm font-semibold uppercase tracking-wide text-slate-900">Reasignar lead</h3>
          </div>
          <button type="button" @click="cerrarReasignar" :disabled="reasignando"
            class="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="space-y-4 px-6 py-5">

          <!-- Resumen del lead -->
          <div class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
            <p class="font-semibold text-slate-800">{{ leadSeleccionado?.cliente }}</p>
            <p class="mt-0.5 text-xs text-slate-500">
              {{ leadSeleccionado?.proyecto }} · Asesor actual:
              <span class="font-medium text-slate-700">{{ leadSeleccionado?.nombre_asesor }}</span>
            </p>
          </div>

          <div>
            <label class="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">
              Nuevo asesor
            </label>
            <FiltroSelect v-model="formReasignar.id_asesor" :opciones="opcionesAsesorReasignar"
              :placeholder="cargandoActivos ? 'Cargando asesores activos...' : 'Seleccione'" :mostrar-todos="false"
              :disabled="reasignando || cargandoActivos" ancho="w-full" compacto />
            <p v-if="!cargandoActivos && asesoresDisponibles.length === 0" class="mt-1.5 text-xs text-amber-600">
              No hay otros asesores activos en este momento.
            </p>
          </div>

        </div>

        <div class="flex justify-end gap-3 rounded-b-2xl border-t border-slate-100 bg-slate-50/60 px-6 py-4">
          <button type="button" @click="cerrarReasignar" :disabled="reasignando"
            class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-60">
            Cancelar
          </button>
          <button type="button" @click="confirmarReasignacion" :disabled="reasignando"
            class="inline-flex items-center gap-2 rounded-lg bg-[#2d8c4a] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1e6236] disabled:cursor-not-allowed disabled:opacity-60">
            <svg v-if="reasignando" class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
            </svg>
            {{ reasignando ? 'Reasignando...' : 'Reasignar' }}
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script src="./ClientsView.ts" lang="ts"></script>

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