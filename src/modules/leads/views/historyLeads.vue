<template>
  <div class="flex flex-col gap-4">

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

        <!-- Asesor -->
  <FiltroSelect v-if="puedeFiltrarPorAsesor" v-model="idAsesorSeleccionado" :opciones="opcionesAsesor"
  placeholder="Asesor" texto-todos="Todos los asesores" :disabled="cargandoAsesores"
  @change="cambiarAsesor" />

<FiltroSelect v-model="tipoVenta" :opciones="opcionesTipoVenta" placeholder="Tipo de venta"
  texto-todos="Todas las ventas" :disabled="cargandoLeads" @change="cambiarTipoVenta" />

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
        <button type="button" @click="abrirModalExportar" title="Exportar a Excel"
          class="flex items-center gap-1.5 rounded-full bg-[#1f7a4d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#186540]">
          Exportar Excel
        </button>
      </div>
    </div>

    <!-- ============ RESUMEN ============ -->
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">

      <!-- VENDIDO EN EL PERIODO -->
      <div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">

        <template v-if="cargandoLeads">
          <div class="animate-pulse space-y-4">
            <div class="h-3 w-32 rounded bg-slate-200"></div>
            <div class="h-12 w-64 rounded bg-slate-200"></div>
            <div class="h-12 w-64 rounded bg-slate-200"></div>
            <div class="h-8 w-60 rounded bg-slate-100"></div>
          </div>
        </template>

        <template v-else>
          <p class="text-xs font-semibold uppercase tracking-[0.08em] text-slate-900">Vendido en el periodo</p>

          <div class="mt-3">
            <p class="flex items-baseline gap-2 text-slate-900">
              <span class="rlv-mono text-lg font-semibold text-slate-400">US$</span>
              <span class="rlv-mono text-4xl font-bold tracking-tight">{{ formatearMonto(usd.total) }}</span>
            </p>
            <p class="mt-1 text-xs text-slate-500">
              Subtotal en dólares · {{ usd.cierres }}
              {{ usd.cierres === 1 ? 'cierre' : 'cierres' }} · ticket promedio
              {{ formatearMoneda(usd.ticket_promedio, 'USD') }}
            </p>
          </div>

          <div class="mt-5 border-t border-slate-100 pt-5">
            <p class="flex items-baseline gap-2 text-slate-900">
              <span class="rlv-mono text-lg font-semibold text-slate-400">S/</span>
              <span class="rlv-mono text-4xl font-bold tracking-tight">{{ formatearMonto(pen.total) }}</span>
            </p>
            <p class="mt-1 text-xs text-slate-500">
              Subtotal en soles · {{ pen.cierres }}
              {{ pen.cierres === 1 ? 'cierre' : 'cierres' }} · ticket promedio
              {{ formatearMoneda(pen.ticket_promedio, 'PEN') }}
            </p>
          </div>

          <div class="mt-5 flex flex-wrap gap-x-8 gap-y-3 border-t border-slate-100 pt-5">
            <div>
              <p class="rlv-mono text-lg font-semibold text-slate-900">{{ resumen?.cierres ?? 0 }}</p>
              <p class="text-xs text-slate-500">cierres en total</p>
            </div>
            <div>
              <p class="rlv-mono text-lg font-semibold text-slate-900">
                {{ resumen?.con_estacionamiento ?? 0 }} de {{ resumen?.cierres ?? 0 }}
              </p>
              <p class="text-xs text-slate-500">con estacionamiento</p>
            </div>
          </div>
        </template>
      </div>

      <!-- VENTAS POR ASESOR / PROYECTO -->
      <div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">

        <template v-if="cargandoLeads">
          <div class="animate-pulse space-y-3">
            <div class="h-3 w-28 rounded bg-slate-200"></div>
            <div v-for="n in 8" :key="'sk-barra-' + n" class="h-3 w-full rounded bg-slate-100"></div>
          </div>
        </template>

        <template v-else>
          <div class="mb-4 inline-flex overflow-hidden rounded-full border border-slate-200 text-[12px] font-semibold">
            <button type="button" @click="monedaBarras = 'USD'" class="px-4 py-1.5 transition-colors"
              :class="monedaBarras === 'USD' ? 'bg-[#0a0a0a] text-white' : 'text-slate-500 hover:bg-slate-50'">
              Dólares (US$)
            </button>
            <button type="button" @click="monedaBarras = 'PEN'" class="px-4 py-1.5 transition-colors"
              :class="monedaBarras === 'PEN' ? 'bg-[#0a0a0a] text-white' : 'text-slate-500 hover:bg-slate-50'">
              Soles (S/)
            </button>
          </div>

          <h3 class="text-xs font-semibold uppercase tracking-[0.08em] text-slate-900">Ventas por asesor</h3>

          <ul class="mt-3 space-y-2.5">
            <li v-for="a in barras.por_asesor" :key="a.nombre" class="flex items-center gap-3 text-xs">
              <span class="w-32 shrink-0 truncate text-slate-700">{{ a.nombre }}</span>
              <span class="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <span class="block h-full rounded-full bg-[#2d8c4a]"
                  :style="{ width: porcentaje(a.monto, maxAsesor) + '%' }"></span>
              </span>
              <span class="rlv-mono w-28 shrink-0 text-right font-semibold text-slate-900">
                {{ formatearMoneda(a.monto, monedaBarras) }}
              </span>
            </li>
            <li v-if="barras.por_asesor.length === 0" class="text-xs text-slate-400">Sin ventas en esta moneda.</li>
          </ul>

          <h3 class="mt-6 text-xs font-semibold uppercase tracking-[0.08em] text-slate-900">Ventas por proyecto</h3>

          <ul class="mt-3 space-y-2.5">
            <li v-for="p in barras.por_proyecto" :key="p.nombre" class="flex items-center gap-3 text-xs">
              <span class="w-32 shrink-0 truncate text-slate-700">{{ p.nombre }}</span>
              <span class="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <span class="block h-full rounded-full bg-[#2d8c4a]"
                  :style="{ width: porcentaje(p.monto, maxProyecto) + '%' }"></span>
              </span>
              <span class="rlv-mono w-28 shrink-0 text-right font-semibold text-slate-900">
                {{ formatearMoneda(p.monto, monedaBarras) }}
              </span>
            </li>
            <li v-if="barras.por_proyecto.length === 0" class="text-xs text-slate-400">Sin ventas en esta moneda.</li>
          </ul>
        </template>
      </div>
    </div>

    <!-- ============ TABLA ============ -->
    <div class="flex-1 overflow-auto">
      <table class="min-w-full border-separate border-spacing-y-3">

        <thead class="text-slate-900 uppercase tracking-[0.08em]">
          <tr>
            <th class="px-4 py-2 text-left text-[12px] font-semibold">Cliente</th>
            <th class="px-4 py-2 text-left text-[12px] font-semibold">Proyecto</th>
            <th class="rlv-mono px-4 py-2 text-left text-[12px] font-semibold">Depto</th>
            <th class="px-4 py-2 text-left text-[12px] font-semibold">Estac.</th>
            <th class="px-4 py-2 text-left text-[12px] font-semibold">Fuente</th>
            <th class="px-4 py-2 text-left text-[12px] font-semibold">Asesor</th>
            <th class="rlv-mono px-4 py-2 text-left text-[12px] font-semibold">Cierre</th>
            <th class="rlv-mono px-4 py-2 text-right text-[12px] font-semibold">Monto</th>
            <th class="px-4 py-2 text-center text-[12px] font-semibold">Acciones</th>
          </tr>
        </thead>

        <tbody class="text-sm text-slate-700">

          <!-- SKELETON -->
          <template v-if="cargandoLeads || cargandoPagina">
            <tr v-for="n in 6" :key="'skeleton-' + n" class="animate-pulse">
              <td class="rounded-l-2xl border-y border-l border-slate-200/80 bg-white px-4 py-5">
                <div class="flex items-center gap-2.5">
                  <div class="h-7 w-7 shrink-0 rounded-full bg-slate-200"></div>
                  <div class="h-3 w-28 rounded bg-slate-200"></div>
                </div>
              </td>
              <td v-for="c in 7" :key="'sk-c-' + n + '-' + c"
                class="border-y border-slate-200/80 bg-white px-4 py-5">
                <div class="h-3 w-16 rounded bg-slate-200"></div>
              </td>
              <td class="rounded-r-2xl border-y border-r border-slate-200/80 bg-white px-4 py-5">
                <div class="mx-auto h-6 w-6 rounded-full bg-slate-200"></div>
              </td>
            </tr>
          </template>

          <!-- DATA -->
          <template v-else>
            <tr v-for="fila in filas" :key="fila.id_etapa_cierre"
              class="group transition-all duration-500 [&>td]:border-y [&>td]:border-slate-200/80 [&>td]:bg-white [&>td:first-child]:relative [&>td:first-child]:pl-7 [&>td:first-child]:rounded-l-2xl [&>td:first-child]:border-l [&>td:first-child]:before:absolute [&>td:first-child]:before:left-3 [&>td:first-child]:before:top-3 [&>td:first-child]:before:bottom-3 [&>td:first-child]:before:w-1 [&>td:first-child]:before:rounded-full [&>td:first-child]:before:bg-[#2d8c4a] [&>td:last-child]:rounded-r-2xl [&>td:last-child]:border-r hover:[&>td]:border-y-[#2d8c4a]/60 hover:[&>td]:bg-[#eef3f0] hover:[&>td:first-child]:border-l-[#2d8c4a]/60 hover:[&>td:last-child]:border-r-[#2d8c4a]/60">

              <!-- CLIENTE -->
              <td class="px-4 py-4">
                <div class="flex items-center gap-2.5">
                  <span
                    class="rlv-mono flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2d8c4a]/10 text-xs font-semibold text-[#1e6236]">
                    {{ obtenerIniciales(fila.nombre_cliente) }}
                  </span>
                  <span class="font-medium text-slate-800">{{ fila.nombre_cliente }}</span>
                </div>
              </td>

              <!-- PROYECTO -->
              <td class="px-4 py-4">
                <span
                  class="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
                  {{ fila.nombre_proyecto }}
                </span>
              </td>

              <!-- DEPTO -->
              <td class="rlv-mono px-4 py-4 text-slate-500">
                <span v-if="fila.tiene_datos">{{ fila.numero_departamento }}</span>
                <span v-else
                  class="rounded-lg bg-amber-50 px-2.5 py-1 font-sans text-xs font-semibold text-amber-700">
                  Sin datos
                </span>
              </td>

              <!-- ESTACIONAMIENTO -->
              <td class="px-4 py-4">
                <span v-if="fila.tiene_datos"
                  class="inline-flex overflow-hidden rounded-lg border border-slate-200 text-xs font-semibold">
                  <span class="px-3 py-1.5"
                    :class="fila.incluye_estacionamiento ? 'bg-[#2d8c4a]/10 text-[#1e6236]' : 'text-slate-400'">
                    Sí
                  </span>
                  <span class="px-3 py-1.5"
                    :class="!fila.incluye_estacionamiento ? 'bg-slate-100 text-slate-700' : 'text-slate-400'">
                    No
                  </span>
                </span>
                <span v-else class="text-slate-300">—</span>
              </td>

              <!-- FUENTE -->
              <td class="px-4 py-4">
                <span
                  class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
                  <span class="h-1.5 w-1.5 rounded-full bg-[#2d8c4a]/60"></span>
                  {{ fila.nombre_fuente }}
                </span>
              </td>

              <!-- ASESOR -->
              <td class="px-4 py-4 text-slate-800">{{ fila.nombre_asesor }}</td>

              <!-- CIERRE -->
              <td class="rlv-mono px-4 py-4 whitespace-nowrap text-slate-500">
                {{ formatearDiaMes(fila.fecha_cierre) }}
              </td>

              <!-- MONTO -->
              <td class="rlv-mono px-4 py-4 text-right font-medium whitespace-nowrap text-slate-900">
                <span v-if="fila.tiene_datos">{{ formatearMoneda(fila.monto_total, fila.moneda) }}</span>
                <span v-else class="text-slate-300">—</span>
              </td>

              <!-- ACCIÓN -->
          <!-- ACCIÓN -->
<td class="px-4 py-4 text-center">
  <div class="flex items-center justify-center gap-2">
    <button type="button" @click="verLead(fila.id_lead)" title="Ver detalle del lead"
      class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 transition-colors hover:border-[#2d8c4a]/50 hover:bg-[#2d8c4a]/10 hover:text-[#1e6236]">
      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
        <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    </button>

    <button type="button" @click.stop="verEmbudo(fila.id_lead)" title="Ver embudo de ventas"
      class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 transition-colors hover:border-[#2d8c4a]/50 hover:bg-[#2d8c4a]/10 hover:text-[#1e6236]">
      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round"
          d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
      </svg>
    </button>
  </div>
</td>
            </tr>

            <!-- SIN RESULTADOS -->
            <tr v-if="filas.length === 0">
              <td colspan="9"
                class="rounded-2xl border border-slate-200/80 bg-white px-4 py-8 text-center text-sm text-slate-400">
                No se encontraron cierres para los filtros seleccionados.
              </td>
            </tr>
          </template>

        </tbody>
      </table>
    </div>

    <!-- ============ PAGINACIÓN ============ -->
    <div v-if="!cargandoLeads && totalRegistros > 0" class="flex flex-col items-center gap-3 select-none">

   

      <div class="flex items-center justify-center gap-6">
        <button type="button" @click="paginaAnterior" :disabled="!hayAnterior || cargandoPagina"
          class="flex items-center gap-1.5 text-sm font-medium transition-colors"
          :class="!hayAnterior || cargandoPagina ? 'text-slate-300 cursor-not-allowed' : 'text-slate-400 hover:text-slate-600'">
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Anterior
        </button>

        <span class="rlv-mono text-sm font-semibold text-slate-900">
          {{ pagina + 1 }} <span class="font-normal text-slate-300">/</span> {{ totalPaginas }}
        </span>

        <button type="button" @click="paginaSiguiente" :disabled="!haySiguiente || cargandoPagina"
          class="flex items-center gap-1.5 text-sm font-semibold transition-colors"
          :class="!haySiguiente || cargandoPagina ? 'text-slate-300 cursor-not-allowed' : 'text-[#2d8c4a] hover:text-[#1e6236]'">
          Siguiente
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>

    <!-- ============ MODAL EXPORTAR CIERRES ============ -->
    <div v-if="mostrarModalExportar"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
      @click.self="cerrarModalExportar">
      <div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">

        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div class="flex items-center gap-2">
            <span class="h-1.5 w-1.5 rounded-full bg-[#2d8c4a]"></span>
            <h3 class="text-sm font-semibold uppercase tracking-wide text-slate-900">Exportar cierres a Excel</h3>
          </div>
          <button type="button" @click="cerrarModalExportar" :disabled="exportando"
            class="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:cursor-not-allowed">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="space-y-4 px-6 py-5">
          <p class="text-xs text-slate-500">Las fechas se aplican sobre la fecha de cierre.</p>

          <div v-if="puedeFiltrarPorAsesor">
            <label class="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">Asesor</label>
            <select v-model="exportIdAsesor" :disabled="cargandoAsesores || exportando"
              class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm outline-none transition focus:border-[#2d8c4a] focus:ring-4 focus:ring-[#2d8c4a]/10 disabled:opacity-60">
              <option :value="undefined">Todos los asesores</option>
              <option v-for="asesor in asesores" :key="asesor.id_asesor" :value="asesor.id_asesor">
                {{ asesor.nombre_abrev || asesor.nombre }}
              </option>
            </select>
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
        </div>

        <div class="flex justify-end gap-3 rounded-b-2xl border-t border-slate-100 bg-slate-50/60 px-6 py-4">
          <button type="button" @click="cerrarModalExportar" :disabled="exportando"
            class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-60">
            Cancelar
          </button>
          <button type="button" @click="exportarExcel" :disabled="exportando"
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
</template>

<script src="./historyLeads.ts" lang="ts"></script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap');

.rlv-display {
  font-family: 'Space Grotesk', 'Inter', sans-serif;
  letter-spacing: -0.01em;
}

.rlv-mono {
  font-family: 'Inter', ui-sans-serif, system-ui, sans-serif;
  font-variant-numeric: tabular-nums;
}
</style>