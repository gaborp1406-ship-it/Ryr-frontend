<template>
  <div class="p-6 space-y-5">

    <!-- Estado de carga -->
    <div v-if="cargando"
      class="bg-white border border-slate-200 rounded-2xl shadow-sm px-6 py-16 flex flex-col items-center justify-center gap-3">
      <svg class="w-8 h-8 animate-spin text-[#2d8c4a]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
        fill="none">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
      <p class="text-sm font-medium text-slate-400 animate-pulse">
        Cargando información de la reunión...
      </p>
    </div>

    <!-- Error -->
    <div v-else-if="error"
      class="bg-white border border-rose-200 rounded-2xl shadow-sm px-6 py-10 text-center text-sm text-rose-500">
      {{ error }}
    </div>

    <!-- Card: Detalle de la reunión -->
    <div v-else-if="reunion" class="bg-white border border-slate-200 rounded-2xl shadow-sm">

      <div class="flex items-center justify-between px-6 py-5 border-b border-slate-100">
        <div class="flex items-center gap-2">
          <span class="w-1.5 h-1.5 rounded-full bg-[#2d8c4a]"></span>
          <h2 class="text-sm font-semibold text-slate-900 uppercase tracking-wide">
            Reunión Programada
          </h2>
        </div>
        <span :class="['text-xs font-semibold px-2.5 py-1 rounded-full', estadoStyleActual]">
          {{ reunion.nombre_estado }}
        </span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5 px-6 py-6">

        <div>
          <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
            Tipo de reunión
          </p>
          <span
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2d8c4a]/10 text-[#2d8c4a] text-xs font-semibold">
            {{ reunion.tipo_actividad }}
          </span>
        </div>

        <div>
          <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
            Título
          </p>
          <p class="text-sm font-semibold text-slate-800">
            {{ reunion.titulo }}
          </p>
        </div>

        <div>
          <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
            Fecha
          </p>
          <p class="text-sm font-semibold text-slate-800">
            {{ reunion.fecha }}
          </p>
        </div>

        <div>
          <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
            Hora
          </p>
          <p class="text-sm font-semibold text-slate-800">
            {{ reunion.hora }}
          </p>
        </div>

        <div v-if="reunion.descripcion" class="md:col-span-2">
          <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
            Descripción
          </p>
          <p class="text-sm text-slate-600">
            {{ reunion.descripcion }}
          </p>
        </div>

      </div>

<!-- Grado de interés por proyecto -->
<div v-if="puedeContactar || yaConvertido" class="border-t border-slate-100 px-6 py-5 space-y-4">

  <div>
    <p class="text-[11px] font-medium text-slate-400 uppercase tracking-wide">
      Grado de interés
    </p>
    <p v-if="!yaConvertido" class="mt-0.5 text-xs text-slate-500">
      Marca qué tan interesado está el cliente en
      {{ proyectosLead.length > 1 ? 'cada proyecto' : 'el proyecto' }}
      (1 = nada interesado, 5 = muy interesado). Es obligatorio para convertir en oportunidad.
    </p>
    <p v-else class="mt-0.5 text-xs text-slate-500">
      Interés registrado al convertir en oportunidad.
    </p>
  </div>

  <p v-if="errorProyectos" class="text-xs font-medium text-rose-500">
    {{ errorProyectos }}
  </p>

  <p v-else-if="proyectosLead.length === 0" class="text-xs font-medium text-amber-600">
    Este lead no tiene proyectos registrados, no se puede indicar el interés.
  </p>

  <div v-for="p in proyectosLead" :key="p.id_proyecto" class="rounded-xl border border-slate-200 px-4 py-3">

    <div class="flex items-center justify-between gap-3">
      <p class="truncate text-sm font-semibold text-slate-800">
        {{ p.proyecto }}
        <span v-if="yaConvertido && p.id_proyecto === principalElegido"
          class="ml-2 rounded-full bg-[#2d8c4a]/10 px-2 py-0.5 text-[10px] font-semibold text-[#2d8c4a]">
          Principal
        </span>
      </p>

      <label v-if="!yaConvertido && proyectosLead.length > 1"
        class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-500">
        <input type="radio" name="proyecto-principal" :value="p.id_proyecto" v-model="principalElegido"
          :disabled="convirtiendo" class="h-3.5 w-3.5 accent-[#2d8c4a]" />
        Principal
      </label>
    </div>

    <div class="mt-2 flex items-center gap-1.5">
      <button v-for="n in 5" :key="n" type="button" @click="seleccionarInteres(p.id_proyecto, n)"
        :disabled="convirtiendo || yaConvertido" :aria-label="`Interés ${n} de 5 en ${p.proyecto}`"
        :aria-pressed="intereses[p.id_proyecto] === n"
        class="group flex-1 py-2 disabled:cursor-default">
        <span class="block h-2.5 rounded-full transition-colors"
          :class="(intereses[p.id_proyecto] ?? 0) >= n
            ? 'bg-[#2d8c4a]'
            : (yaConvertido ? 'bg-slate-200' : 'bg-slate-200 group-hover:bg-[#2d8c4a]/40')"></span>
      </button>
    </div>

    <div class="flex items-center justify-between text-[10px] text-slate-400">
      <span>1 · Nada interesado</span>
      <span class="text-xs font-semibold" :class="intereses[p.id_proyecto] ? 'text-[#1e6236]' : 'text-slate-400'">
        {{ etiquetaInteres(intereses[p.id_proyecto]) }}
      </span>
      <span>5 · Muy interesado</span>
    </div>
  </div>

</div>
      <!-- Acciones: solo se muestran si el lead aún no fue convertido -->
      <div v-if="!yaConvertido"
        class="border-t border-slate-100 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

        <p v-if="errorConvertir" class="text-xs text-rose-500 font-medium">
          {{ errorConvertir }}
        </p>

        <p v-else-if="puedeContactar && proyectosSinInteres.length > 0" class="text-xs font-medium text-amber-600">
          Falta el interés de: {{proyectosSinInteres.map(p => p.proyecto).join(', ')}}
        </p>

        <span v-else></span>

        <div class="flex flex-wrap gap-2 sm:justify-end">

          <button v-if="puedeContactar" @click="convertirOportunidad" :disabled="convirtiendo || !interesCompleto"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2d8c4a] hover:bg-[#256e3c] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors duration-200">

            <svg v-if="convirtiendo" class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" stroke-width="2">
              <path d="M12 2a10 10 0 0 1 10 10" stroke-linecap="round" />
            </svg>

            {{ convirtiendo ? "Convirtiendo..." : "Convertir en oportunidad" }}
          </button>
        </div>

      </div>

    </div>

  </div>
</template>

<script src="./ClientsReunion.ts" lang="ts"></script>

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