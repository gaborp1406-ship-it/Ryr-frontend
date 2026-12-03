<template>
  <div class="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">

    <!-- Buscador + botón importar -->
    <div class="flex w-full lg:w-auto items-center gap-3 -translate-y-4">
      <div
        class="relative flex w-full lg:w-96 items-center rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <svg class="h-4 w-4 shrink-0 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"
          stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round"
            d="M21 21l-4.35-4.35m0 0a7.5 7.5 0 10-10.6 0 7.5 7.5 0 0010.6 0z" />
        </svg>
        <input v-model="search" type="text" placeholder="Buscar lead..."
          class="w-full bg-transparent px-3 text-[15px] text-slate-700 placeholder:text-slate-400 outline-none">
      </div>
      <button v-if="authStore.isAdmin || authStore.isDerivador" type="button" @click="abrirImportacion"
        class="flex shrink-0 items-center gap-2 rounded-full bg-[#1f7a4d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#186540] focus:outline-none focus:ring-4 focus:ring-[#2d8c4a]/20">
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round"
            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 7.5L12 3m0 0L7.5 7.5M12 3v13.5" />
        </svg>
        Importar Excel
      </button>
    </div>

    <div class="flex items-center gap-3">
      <div
        class="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 min-w-[104px] text-center">
        <div class="rlv-mono text-xl font-semibold tabular-nums leading-none text-slate-800">
          {{ totalHoy }}
        </div>
        <div class="text-[10px] uppercase tracking-[0.18em] text-slate-400 mt-1.5">
          Total hoy
        </div>
      </div>
      <div
        class="relative flex items-center gap-3 rounded-2xl border border-[#2d8c4a]/30 bg-[#2d8c4a]/5 pl-5 pr-5 py-3">
        <span class="relative flex h-2 w-2 shrink-0">
          <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4ea86b] opacity-50"></span>
          <span class="relative inline-flex h-2 w-2 rounded-full bg-[#4ea86b]"></span>
        </span>
        <div>
          <div class="text-[10px] uppercase tracking-[0.18em] text-[#2d8c4a]">
            Registrando como
          </div>
          <div class="rlv-mono font-semibold text-[15px] text-slate-800 leading-snug mt-0.5">
            {{ nombreUsuarioActual }}
          </div>
        </div>
      </div>
    </div>

  </div>

  <!-- ============ TABLA ============ -->
  <div class="mt-4 flex-1 overflow-auto">
    <table class="min-w-full border-separate border-spacing-y-3">

      <thead class="text-slate-900 uppercase tracking-[0.08em]">
        <tr>
          <th class="rlv-mono px-4 py-2 text-left text-[12px] font-semibold">Fecha</th>
          <th class="px-4 py-2 text-left text-[12px] font-semibold">Asesor</th>
          <th class="px-4 py-2 text-left text-[12px] font-semibold">Proyecto</th>
          <th class="px-4 py-2 text-left text-[12px] font-semibold">Nombre</th>
          <th class="rlv-mono px-4 py-2 text-left text-[12px] font-semibold">DNI</th>
          <th class="rlv-mono px-4 py-2 text-left text-[12px] font-semibold">Teléfono</th>
          <th class="px-4 py-2 text-left text-[12px] font-semibold">Fuente</th>
        </tr>
      </thead>

      <tbody class="text-sm text-slate-700">

        <!-- Skeleton mientras carga la lista de leads -->
        <template v-if="cargando">
          <tr v-for="n in 5" :key="'skeleton-' + n" class="animate-pulse">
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
              <div class="h-3 w-20 rounded bg-slate-200"></div>
            </td>
            <td class="rounded-r-2xl border-y border-r border-slate-200/80 bg-white px-4 py-5">
              <div class="h-3 w-16 rounded bg-slate-200"></div>
            </td>
          </tr>
        </template>

        <template v-else>
          <tr v-for="lead in leadsPaginados" :key="lead.id"
            class="group transition-all duration-500 [&>td]:border-y [&>td]:border-slate-200/80 [&>td]:bg-white [&>td:first-child]:relative [&>td:first-child]:pl-7 [&>td:first-child]:rounded-l-2xl [&>td:first-child]:border-l [&>td:first-child]:before:absolute [&>td:first-child]:before:left-3 [&>td:first-child]:before:top-3 [&>td:first-child]:before:bottom-3 [&>td:first-child]:before:w-1 [&>td:first-child]:before:rounded-full [&>td:first-child]:before:bg-[#2d8c4a] [&>td:last-child]:rounded-r-2xl [&>td:last-child]:border-r hover:[&>td]:border-y-[#2d8c4a]/60 hover:[&>td]:bg-[#eef3f0] hover:[&>td:first-child]:border-l-[#2d8c4a]/60 hover:[&>td:last-child]:border-r-[#2d8c4a]/60">
            <td class="rlv-mono px-4 py-4 whitespace-nowrap text-slate-500">{{ lead.fecha }}</td>

            <td class="px-4 py-4">
              <div class="flex items-center gap-2.5">
                <span
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2d8c4a]/10 text-xs font-semibold text-[#1e6236] rlv-mono">
                  {{lead.asesor ? lead.asesor.trim().split(' ').filter(Boolean).map(w =>
                    w[0]).slice(0, 2).join('').toUpperCase() : '—'}}
                </span>
                <span class="font-medium text-slate-800">{{ lead.asesor }}</span>
              </div>
            </td>

            <td class="px-4 py-4">
              <span
                class="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
                {{ lead.proyecto }}
              </span>
            </td>
            <td class="px-4 py-4 font-normal text-slate-800">{{ lead.nombre_cliente }}</td>
            <td class="rlv-mono px-4 py-4 tabular-nums text-slate-500">{{ lead.dni_cliente || '—' }}</td>
            <td class="rlv-mono px-4 py-4 tabular-nums text-slate-500">{{ lead.telefono_cliente || '—' }}</td>
            <td class="px-4 py-4">
              <span
                class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
                <span class="h-1.5 w-1.5 rounded-full bg-[#2d8c4a]/60"></span>
                {{ lead.fuente }}
              </span>
            </td>
          </tr>

          <tr v-if="leadsPaginados.length === 0">
            <td colspan="7"
              class="rounded-2xl border border-slate-200/80 bg-white px-4 py-8 text-center text-sm text-slate-400">
              No hay leads registrados hoy.
            </td>
          </tr>
        </template>

        <!-- Ticket nuevo -->
        <tr tabindex="0"
          class="relative transition-opacity [&>td]:border-y-2 [&>td]:border-dashed [&>td]:border-[#2d8c4a]/40 [&>td]:bg-[#2d8c4a]/[0.045] [&>td:first-child]:rounded-l-2xl [&>td:first-child]:border-l-2 [&>td:last-child]:rounded-r-2xl [&>td:last-child]:border-r-2"
          :class="{ 'opacity-60 pointer-events-none': guardando }">
          <td class="rlv-mono px-4 py-3.5 pl-7 whitespace-nowrap text-slate-500">
            <span v-if="guardando" class="flex items-center gap-1.5">
              <svg class="h-3.5 w-3.5 animate-spin text-[#2d8c4a]" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
              Guardando...
            </span>
            <span v-else>{{ fechaHoy }}</span>
          </td>

          <td class="px-4 py-3.5">
            <div class="flex items-center gap-2.5">
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2d8c4a] text-xs font-semibold text-white rlv-mono">
                {{nombreUsuarioActual ? nombreUsuarioActual.trim().split(' ').filter(Boolean).map(w => w[0]).slice(0,
                  2).join('').toUpperCase() : '—'}}
              </span>
              <span class="font-semibold text-slate-800">{{ nombreUsuarioActual }}</span>
            </div>
          </td>

          <td class="px-3 py-2.5">
            <FiltroSelect v-model="nuevoLead.proyecto" :opciones="opcionesProyecto" placeholder="Seleccione"
              :mostrar-todos="false" :buscable="false" :disabled="guardando" ancho="w-full" compacto arriba />
          </td>

          <td class="px-3 py-2.5">
            <input v-model="nuevoLead.nombre" @input="onNombreInput" :disabled="guardando" placeholder="Nombre completo"
              class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 shadow-sm outline-none transition focus:border-[#2d8c4a] focus:ring-4 focus:ring-[#2d8c4a]/10 disabled:opacity-60 disabled:cursor-not-allowed">
          </td>

          <td class="px-3 py-2.5">
            <input v-model="nuevoLead.dni" @input="onDniInput" :disabled="guardando" maxlength="10" inputmode="numeric"
              placeholder="87654321"
              class="rlv-mono w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 shadow-sm outline-none transition focus:border-[#2d8c4a] focus:ring-4 focus:ring-[#2d8c4a]/10 disabled:opacity-60 disabled:cursor-not-allowed">
          </td>

          <td class="px-3 py-2.5">
            <input v-model="nuevoLead.telefono" @input="onTelefonoInput" @keyup.enter="!guardando && guardarLead()"
              :disabled="guardando" maxlength="16" inputmode="tel" placeholder="987654321 o +57300..."
              class="rlv-mono w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 shadow-sm outline-none transition focus:border-[#2d8c4a] focus:ring-4 focus:ring-[#2d8c4a]/10 disabled:opacity-60 disabled:cursor-not-allowed">
          </td>

          <td class="px-3 py-2.5">
            <FiltroSelect v-model="nuevoLead.fuente" :opciones="opcionesFuenteSelect" placeholder="Seleccione"
              :mostrar-todos="false" :buscable="false" :disabled="guardando" ancho="w-full" compacto arriba />
          </td>
        </tr>

      </tbody>
    </table>
  </div>

  <!-- ============ PAGINACIÓN ============ -->
  <div v-if="!cargando && totalPaginas > 1" class="mt-4 flex items-center justify-center gap-6 select-none">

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

  <!-- ============ MODAL IMPORTACIÓN EXCEL ============ -->
  <ModalImportacion v-model="mostrarModalImportacion" :proyectos="proyectos" :opciones-fuente="opcionesFuente"
    @importado="onImportado" />

</template>

<script src="./RegisterleadView.ts" lang="ts"></script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&display=swap');

.rlv {
  font-family: 'Inter', ui-sans-serif, system-ui, sans-serif;
}

.rlv-display {
  font-family: 'Space Grotesk', 'Inter', sans-serif;
  letter-spacing: -0.01em;
}

.rlv-mono {
  font-family: 'JetBrains Mono', ui-monospace, monospace;
}
</style>