<template>
  <div class="mx-auto max-w-6xl px-2 py-6 text-slate-900">
    <!-- Tabs -->
    <div class="mb-5 flex gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
      <button v-for="t in tabs" :key="t.id" type="button"
        class="flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all"
        :class="tab === t.id
          ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/30'
          : 'text-slate-600 hover:bg-slate-50'" @click="cambiarTab(t.id)">
        {{ t.label }}
        <span class="rounded-full px-2 py-0.5 text-[11px]"
          :class="tab === t.id ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'">{{ t.n }}</span>
      </button>
    </div>

    <!-- ══════════════ RECLAMOS ══════════════ -->
    <section v-if="tab === 'reclamos'" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <!-- Filtros -->
      <div class="mb-4 flex flex-wrap items-end gap-3">
        <label class="text-xs font-medium text-slate-500">
          Estado
          <select v-model="filtroReclamos.estado"
            class="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900">
            <option value="PENDIENTE">Pendientes</option>
            <option value="ATENDIDO">Atendidos</option>
            <option value="TODOS">Todos</option>
          </select>
        </label>
   
        <button type="button" :disabled="cargandoReclamos"
          class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
          @click="cargarReclamos">
          {{ cargandoReclamos ? 'Buscando…' : 'Buscar' }}
        </button>
      </div>

      <p v-if="cargandoReclamos" class="py-10 text-center text-sm text-slate-500">Cargando reclamos…</p>
      <p v-else-if="!reclamos.length" class="py-10 text-center text-sm text-slate-500">
        No hay reclamos con esos filtros.
      </p>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[760px] border-collapse text-[13px]">
          <thead>
            <tr class="text-left text-[11px] uppercase tracking-wide text-slate-500">
              <th class="border-b border-slate-200 px-2.5 py-2 font-medium">Fecha</th>
              <th class="border-b border-slate-200 px-2.5 py-2 font-medium">Teléfono</th>
              <th class="border-b border-slate-200 px-2.5 py-2 font-medium">Tipo</th>
              <th class="border-b border-slate-200 px-2.5 py-2 font-medium">Mensaje</th>
              <th class="border-b border-slate-200 px-2.5 py-2 font-medium">Estado</th>
              <th class="border-b border-slate-200 px-2.5 py-2 text-right font-medium">Acción</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="r in reclamos" :key="r.id">
              <tr class="cursor-pointer hover:bg-slate-50" @click="alternarReclamo(r.id)">
                <td class="whitespace-nowrap border-b border-slate-100 px-2.5 py-2.5 align-top">
                  {{ formatearFecha(r.fecha_creacion) }}
                </td>
                <td class="whitespace-nowrap border-b border-slate-100 px-2.5 py-2.5 align-top">
                  {{ r.telefono || r.id_whatsapp }}
                </td>
                <td class="border-b border-slate-100 px-2.5 py-2.5 align-top">
                  <span class="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">{{ r.tipo
                  }}</span>
                </td>
                <td class="border-b border-slate-100 px-2.5 py-2.5 align-top">
                  <p :class="reclamoAbierto === r.id ? '' : 'line-clamp-2'" class="max-w-md whitespace-pre-wrap">
                    {{ r.mensaje }}
                  </p>
                </td>
                <td class="border-b border-slate-100 px-2.5 py-2.5 align-top">
                  <span class="whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold"
                    :class="r.estado === 'ATENDIDO' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-100 text-amber-600'">
                    {{ r.estado }}
                  </span>
                  <div v-if="r.fecha_atencion" class="mt-1 text-[11px] text-slate-500">
                    {{ formatearFecha(r.fecha_atencion) }}
                  </div>
                </td>
                <td class="border-b border-slate-100 px-2.5 py-2.5 text-right align-top">
                  <button v-if="r.estado === 'PENDIENTE'" type="button" :disabled="atendiendoId !== null"
                    class="rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                    @click.stop="marcarAtendido(r)">
                    {{ atendiendoId === r.id ? 'Guardando…' : 'Marcar atendido' }}
                  </button>
                </td>
              </tr>
              <tr v-if="reclamoAbierto === r.id && r.datos">
                <td colspan="6" class="border-b border-slate-100 bg-slate-50 px-4 py-3">
                  <div class="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Datos del cliente
                  </div>
                  <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
                    <template v-for="(valor, clave) in r.datos" :key="clave">
                      <dt class="text-slate-500">{{ clave }}</dt>
                      <dd class="break-words font-medium">{{ typeof valor === 'object' ? JSON.stringify(valor) : valor
                      }}</dd>
                    </template>
                  </dl>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </section>

    <!-- ══════════════ RESERVACIONES ══════════════ -->
    <section v-else class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <!-- Filtros -->
      <div class="mb-4 flex flex-wrap items-end gap-3">
        <label class="text-xs font-medium text-slate-500">
          Estado
          <select v-model="filtroReservas.estado"
            class="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900">
            <option value="PENDIENTE">Pendientes</option>
            <option value="DERIVADO">Derivadas</option>
            <option value="TODOS">Todas</option>
          </select>
        </label>
    
        <button type="button" :disabled="cargandoReservas"
          class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
          @click="cargarReservaciones">
          {{ cargandoReservas ? 'Buscando…' : 'Buscar' }}
        </button>
      </div>

      <!-- Acciones de derivación -->
      <div class="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
        <button type="button" :disabled="derivando !== null || !pendientes.length"
          class="rounded-full bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
          @click="derivarTodos">
          {{ derivando === 'todos' ? 'Derivando…' : `Derivar todos (${pendientes.length})` }}
        </button>
        <button type="button" :disabled="derivando !== null || !seleccion.length"
          class="rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          @click="derivarSeleccionados">
          {{ derivando === 'seleccion' ? 'Derivando…' : `Derivar seleccionados (${seleccion.length})` }}
        </button>

      </div>

      <!-- Informe de la última derivación -->
      <div v-if="informe" class="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs">
        <div class="mb-1 flex items-center justify-between">
          <b class="text-emerald-800">Resultado de la derivación</b>
          <button type="button" class="font-semibold text-emerald-700 underline" @click="informe = null">Cerrar</button>
        </div>
        <p class="text-slate-700">
          Revisadas: <b>{{ informe.revisadas }}</b> ·
          Derivadas: <b class="text-emerald-700">{{ informe.derivadas }}</b> ·
          Pendientes: <b>{{ informe.pendientes }}</b> ·
          Por revisar: <b>{{ informe.revisar }}</b> ·
          Errores: <b class="text-red-600">{{ informe.errores }}</b>
        </p>
        <p v-if="informe.sinAsesores" class="mt-1 font-semibold text-amber-700">
          No hay asesores activos: se detuvo la derivación y el resto sigue pendiente.
        </p>
        <ul v-if="informe.detalle.length"
          class="mt-2 max-h-40 list-disc space-y-0.5 overflow-y-auto pl-5 text-slate-600">
          <li v-for="(d, i) in informe.detalle" :key="i">{{ d }}</li>
        </ul>
      </div>

      <p v-if="cargandoReservas" class="py-10 text-center text-sm text-slate-500">Cargando reservaciones…</p>
      <p v-else-if="!reservaciones.length" class="py-10 text-center text-sm text-slate-500">
        No hay reservaciones con esos filtros.
      </p>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[860px] border-collapse text-[13px]">
          <thead>
            <tr class="text-left text-[11px] uppercase tracking-wide text-slate-500">
              <th class="w-8 border-b border-slate-200 px-2.5 py-2">
                <input type="checkbox" :checked="todosMarcados" :disabled="!pendientes.length"
                  class="h-4 w-4 accent-emerald-600" title="Marcar todas las pendientes" @change="alternarTodos" />
              </th>
              <th class="border-b border-slate-200 px-2.5 py-2 font-medium">Cliente</th>
              <th class="border-b border-slate-200 px-2.5 py-2 font-medium">Proyecto</th>
              <th class="border-b border-slate-200 px-2.5 py-2 font-medium">Documento</th>
              <th class="border-b border-slate-200 px-2.5 py-2 font-medium">Estado</th>
              <th class="border-b border-slate-200 px-2.5 py-2 text-right font-medium">Acción</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="r in reservaciones" :key="r.id">
              <tr class="cursor-pointer hover:bg-slate-50" @click="alternarReserva(r.id)">
                <td class="border-b border-slate-100 px-2.5 py-2.5 align-top" @click.stop>
                  <input v-if="r.estado === 'PENDIENTE'" v-model="seleccion" type="checkbox" :value="r.id"
                    class="h-4 w-4 accent-emerald-600" />
                </td>
                
                <td class="border-b border-slate-100 px-2.5 py-2.5 align-top">
                  <div class="font-semibold">{{ nombreCompleto(r) }}</div>
                  <div class="text-xs text-slate-500">{{ r.telefono || r.id_whatsapp }}</div>
                </td>
                <td class="border-b border-slate-100 px-2.5 py-2.5 align-top">
                  {{ r.proyecto_nombre || '—' }}
                </td>
              <td class="border-b border-slate-100 px-2.5 py-2.5 align-top">
                  {{ r.numero_documento || '—' }}
                </td>
                <td class="border-b border-slate-100 px-2.5 py-2.5 align-top">
                  <span class="whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="r.estado === 'DERIVADO'
                    ? 'bg-emerald-50 text-emerald-700'
                    : r.estado === 'ERROR' ? 'bg-red-100 text-red-600'
                      : 'bg-amber-100 text-amber-600'">
                    {{ r.estado }}
                  </span>
                  <div v-if="r.id_lead" class="mt-1 text-[11px] text-slate-500">Lead #{{ r.id_lead }}</div>
                </td>
                <td class="whitespace-nowrap border-b border-slate-100 px-2.5 py-2.5 text-right align-top">
                  <button v-if="r.estado === 'PENDIENTE'" type="button" :disabled="derivando !== null"
                    class="rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                    @click.stop="derivarUno(r)">
                    {{ derivando === r.id ? 'Derivando…' : 'Derivar' }}
                  </button>
                  <button v-else-if="r.estado === 'REVISAR' || r.estado === 'ERROR'" type="button"
                    class="rounded-full border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                    @click.stop="reabrir(r)">
                    Reabrir
                  </button>
                </td>
              </tr>

              <!-- Detalle -->
              <tr v-if="reservaAbierta === r.id">
                <td colspan="7" class="border-b border-slate-100 bg-slate-50 px-4 py-3 text-xs">
                  <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                    <dt class="text-slate-500">DNI</dt>
                    <dd class="font-medium">{{ r.numero_documento || '—' }}</dd>
                    <dt class="text-slate-500">Intentos</dt>
                    <dd class="font-medium">{{ r.intentos }}</dd>
                    <template v-if="r.fecha_derivacion">
                      <dt class="text-slate-500">Derivada</dt>
                      <dd class="font-medium">{{ formatearFecha(r.fecha_derivacion) }}</dd>
                    </template>
                    <template v-if="r.accion_crm">
                      <dt class="text-slate-500">Acción CRM</dt>
                      <dd class="font-medium">{{ r.accion_crm }}</dd>
                    </template>
                    <template v-if="r.error">
                      <dt class="text-slate-500">Error</dt>
                      <dd class="font-medium text-red-600">{{ r.error }}</dd>
                    </template>
                  </dl>
                  <div v-if="r.resumen" class="mt-3">
                    <div class="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Resumen</div>
                    <p class="whitespace-pre-wrap text-slate-700">{{ r.resumen }}</p>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script src="./AriaView.ts" lang="ts"></script>