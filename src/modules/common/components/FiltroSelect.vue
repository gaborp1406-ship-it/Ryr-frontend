<template>
  <div ref="raiz" class="relative" :class="ancho">
    <button type="button" :disabled="disabled" @click="alternar"
      class="relative flex w-full items-center justify-center border font-semibold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60"
      :class="[
        compacto ? 'rounded-md px-6 py-1.5 text-xs' : 'rounded-md px-7 py-2 text-[13px]',
        seleccionada
          ? 'border-[#0a0a0a] bg-[#0a0a0a] text-white'
          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400',
      ]">
      <span class="truncate">{{ seleccionada?.label || placeholder }}</span>
      <!-- abierto: flecha hacia abajo · cerrado: flecha hacia arriba -->
      <svg class="absolute top-1/2 h-3 w-3 -translate-y-1/2 transition-transform duration-200"
        :style="{ color: seleccionada ? 'rgba(255,255,255,0.7)' : '#94a3b8' }"
        :class="[compacto ? 'right-2.5' : 'right-3', abierto ? 'rotate-0' : 'rotate-180']" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" stroke-width="2.5">
        <path stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6" />
      </svg>
    </button>

    <!-- El panel se dibuja en <body> para que ningún contenedor con overflow lo recorte -->
    <Teleport to="body">
      <div v-if="abierto" ref="panel" :style="estiloPanel"
        class="fixed overflow-hidden rounded-md border border-slate-300 bg-white p-1 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.3)]">

        <div v-if="buscable" class="p-0.5 pb-1.5">
          <input v-model="query" type="text" placeholder="Buscar..."
            class="w-full rounded border border-slate-200 bg-slate-50/60 px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 outline-none transition focus:border-[#0a0a0a] focus:bg-white focus:ring-2 focus:ring-[#0a0a0a]/10">
        </div>

        <div class="flex max-h-48 flex-col gap-0.5 overflow-auto pr-0.5 [scrollbar-width:thin]">
          <button v-if="mostrarTodos" type="button" @click="elegir(undefined)"
            class="mb-0.5 flex w-full items-center justify-between rounded border border-dashed border-slate-300 px-2.5 py-1.5 text-left text-xs text-slate-500 transition-colors hover:border-slate-400 hover:bg-slate-100 hover:text-slate-800">
            {{ textoTodos }}
          </button>

          <button v-for="op in filtradas" :key="String(op.value)" type="button" @click="elegir(op.value)"
            class="flex w-full items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-left text-xs transition-colors"
            :class="modelValue === op.value
              ? 'border-[#0a0a0a] bg-[#0a0a0a] font-semibold text-white'
              : 'border-transparent text-slate-700 hover:border-slate-200 hover:bg-slate-100'">
            <span class="truncate">{{ op.label }}</span>
            <span v-if="modelValue === op.value"
              class="flex h-4 w-4 shrink-0 items-center justify-center rounded-sm bg-white text-[#0a0a0a]">
              <svg class="h-2.5 w-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </span>
          </button>

          <p v-if="filtradas.length === 0" class="px-2.5 py-2 text-center text-xs text-slate-400">Sin resultados</p>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts" generic="T extends string | number">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  modelValue?: T | '' | null
  opciones: { value: T; label: string }[]
  placeholder: string
  textoTodos?: string
  disabled?: boolean
  /** Muestra el cuadro de búsqueda; por defecto solo si hay más de 6 opciones */
  buscable?: boolean
  /** Clase de ancho del botón: 'w-44' (filtros) o 'w-full' (formularios/modales) */
  ancho?: string
  /** Tamaño de campo de formulario (más bajo, texto normal), para usar dentro de tablas/modales */
  compacto?: boolean
  /** Prefiere abrir hacia arriba (si hay espacio). Si no cabe, se ajusta solo */
  arriba?: boolean
  /** Muestra la opción para quitar la selección */
  mostrarTodos?: boolean
}>(), {
  textoTodos: 'Todos',
  disabled: false,
  buscable: undefined,
  ancho: 'w-44',
  compacto: false,
  arriba: false,
  mostrarTodos: true,
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: T | undefined): void
  (e: 'change', v: T | undefined): void
}>()

const abierto = ref(false)
const query = ref('')
const raiz = ref<HTMLElement | null>(null)
const panel = ref<HTMLElement | null>(null)

const pos = reactive({ top: 0, left: 0, width: 200, listo: false })

const estiloPanel = computed(() => ({
  top: `${pos.top}px`,
  left: `${pos.left}px`,
  width: `${pos.width}px`,
  zIndex: 9999,
  visibility: pos.listo ? 'visible' : 'hidden',
} as Record<string, string | number>))

const buscable = computed(() => props.buscable ?? props.opciones.length > 6)

const seleccionada = computed(() =>
  props.opciones.find(o => o.value === props.modelValue) ?? null
)

const filtradas = computed(() => {
  const q = query.value.trim().toLowerCase()
  return q ? props.opciones.filter(o => o.label.toLowerCase().includes(q)) : props.opciones
})

function posicionar() {
  if (!raiz.value || !panel.value) return

  const rect = raiz.value.getBoundingClientRect()
  const ancho = props.ancho === 'w-full' ? rect.width : Math.max(rect.width, 200)
  const alto = panel.value.offsetHeight
  const margen = 4

  const espacioAbajo = window.innerHeight - rect.bottom
  const espacioArriba = rect.top

  const cabeAbajo = espacioAbajo >= alto + margen * 2
  const cabeArriba = espacioArriba >= alto + margen * 2

  const abrirArriba = props.arriba
    ? cabeArriba || !cabeAbajo && espacioArriba > espacioAbajo
    : !cabeAbajo && espacioArriba > espacioAbajo

  pos.top = abrirArriba ? Math.max(margen, rect.top - alto - margen) : rect.bottom + margen
  pos.left = Math.min(Math.max(margen, rect.left), window.innerWidth - ancho - margen)
  pos.width = ancho
  pos.listo = true
}

function alternar() {
  abierto.value = !abierto.value
}

watch(abierto, async (v) => {
  if (v) {
    pos.listo = false
    await nextTick()
    posicionar()
    window.addEventListener('scroll', posicionar, true)
    window.addEventListener('resize', posicionar)
  } else {
    window.removeEventListener('scroll', posicionar, true)
    window.removeEventListener('resize', posicionar)
  }
})

// Al filtrar cambia el alto del panel: se recalcula la posición
watch(filtradas, async () => {
  if (!abierto.value) return
  await nextTick()
  posicionar()
})

function elegir(valor: T | undefined) {
  emit('update:modelValue', valor)
  emit('change', valor)
  abierto.value = false
  query.value = ''
}

function clickFuera(e: MouseEvent) {
  const t = e.target as Node
  if (raiz.value?.contains(t) || panel.value?.contains(t)) return
  abierto.value = false
}

onMounted(() => document.addEventListener('click', clickFuera))
onBeforeUnmount(() => {
  document.removeEventListener('click', clickFuera)
  window.removeEventListener('scroll', posicionar, true)
  window.removeEventListener('resize', posicionar)
})
</script>