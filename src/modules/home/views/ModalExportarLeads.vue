<template>
    <div v-if="abierto" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        @click.self="cerrar">
        <div class="w-full max-w-[460px] rounded-[18px] border border-slate-200 bg-white p-[22px] shadow-xl">
            <!-- HEADER -->
            <div class="mb-[18px] flex items-start justify-between gap-[10px]">
                <div>
                    <span class="mb-[4px] block text-[11px] font-bold tracking-[0.13em] text-[#2d8c4a]">
                        EXPORTAR
                    </span>
                    <h2 class="m-0 text-[18px] font-bold tracking-[-0.02em]">Leads por semana</h2>
                </div>

                <button type="button" class="text-[20px] leading-none text-slate-400 hover:text-slate-700"
                    :disabled="exportando" @click="cerrar">
                    ×
                </button>
            </div>

            <div class="flex flex-col gap-[14px]">
                <!-- FECHAS -->
                <div class="grid grid-cols-2 gap-[10px]">
                    <div class="flex flex-col gap-[5px]">
                        <label class="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">Fecha
                            inicio</label>
                        <input v-model="inicio" type="date"
                            class="h-[40px] rounded-[9px] border border-slate-200 bg-slate-50 px-[10px] text-[13px] font-medium text-slate-700 outline-none focus:border-[#2d8c4a] focus:bg-white" />
                    </div>

                    <div class="flex flex-col gap-[5px]">
                        <label class="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">Fecha
                            fin</label>
                        <input v-model="fin" type="date"
                            class="h-[40px] rounded-[9px] border border-slate-200 bg-slate-50 px-[10px] text-[13px] font-medium text-slate-700 outline-none focus:border-[#2d8c4a] focus:bg-white" />
                    </div>
                </div>

                <!-- ASESOR (solo si NO es asesor) -->
                <div v-if="!esAgent" class="flex flex-col gap-[5px]">
                    <label class="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">Asesor</label>
                    <select v-model="asesor"
                        class="h-[40px] rounded-[9px] border border-slate-200 bg-slate-50 px-[10px] text-[13px] font-medium text-slate-700 outline-none focus:border-[#2d8c4a] focus:bg-white">
                        <option value="">Todos los asesores</option>
                        <option v-for="a in asesores" :key="a.id_asesor" :value="String(a.id_asesor)">
                            {{ a.asesor }}
                        </option>
                    </select>
                </div>

                <p v-else class="m-0 rounded-[9px] bg-slate-50 px-[12px] py-[9px] text-[12px] text-slate-500">
                    Se exportarán únicamente tus leads.
                </p>

                <!-- PROYECTOS -->
                <div class="flex flex-col gap-[7px]">
                    <div class="flex items-center justify-between">
                        <label class="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                            Proyectos
                        </label>

                        <span class="text-[10px] text-slate-400">
                            {{ idsProyectoSeleccionados.length === 0
                                ? 'Todos los proyectos'
                                : `${idsProyectoSeleccionados.length} seleccionados` }}
                        </span>
                    </div>

                    <div v-if="cargandoProyectos"
                        class="rounded-[9px] border border-slate-200 bg-slate-50 p-3 text-center text-[12px] text-slate-400">
                        Cargando proyectos...
                    </div>

                    <div v-else-if="proyectos.length"
                        class="grid grid-cols-2 gap-[8px] rounded-[9px] border border-slate-200 bg-slate-50 p-[12px]">

                        <label v-for="proyecto in proyectos" :key="proyecto.id_proyecto"
                            class="flex cursor-pointer items-center gap-[7px] text-[12px] font-medium text-slate-700">
                            <input v-model="idsProyectoSeleccionados" type="checkbox" :value="proyecto.id_proyecto"
                                class="h-[15px] w-[15px] cursor-pointer accent-[#2d8c4a]" />

                            {{ proyecto.nombre }}
                        </label>
                    </div>

                    <p class="m-0 text-[10px] text-slate-400">
                        Si no seleccionas ningún proyecto, se incluirán todos.
                    </p>
                </div>

             

                <p v-if="error" class="m-0 text-[12px] font-medium text-red-600">{{ error }}</p>
            </div>

            <!-- ACCIONES -->
            <div class="mt-[20px] flex justify-end gap-[10px]">
                <button type="button" :disabled="exportando"
                    class="h-[40px] rounded-[9px] border border-slate-200 bg-white px-[15px] text-[12px] font-bold text-slate-500 transition hover:bg-slate-50 disabled:opacity-50"
                    @click="cerrar">
                    Cancelar
                </button>

                <button type="button" :disabled="exportando"
                    class="flex h-[40px] items-center gap-[7px] rounded-[9px] bg-[#2d8c4a] px-[15px] text-[12px] font-bold text-white shadow-[0_3px_10px_rgba(45,140,74,0.2)] transition hover:bg-[#24763d] disabled:cursor-not-allowed disabled:opacity-60"
                    @click="exportar">
                    {{ exportando ? 'Generando...' : 'Exportar Excel' }}
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { obtenerLeadsSemanalRyr } from '../actions/home.actions';
import { listarProyectos } from '@/modules/leads/actions/lead.action';
import { exportarLeadsSemanalRyr } from '../utils/exportarLeadsSemanalRyr';
import type { IListarProyectoResponse } from '@/modules/leads/interfaces/lead.interface';

interface AsesorOpcion {
  id_asesor: number;
  asesor: string;
}

const props = defineProps<{
  abierto: boolean;
  fechaInicio: string;
  fechaFin: string;
  idAsesor: number | null;
  idEmpresa: number;
  asesores: AsesorOpcion[];
  esAgent: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:abierto', valor: boolean): void;
}>();

const inicio = ref('');
const fin = ref('');
const asesor = ref('');

const proyectos = ref<IListarProyectoResponse[]>([]);
const idsProyectoSeleccionados = ref<number[]>([]);
const cargandoProyectos = ref(false);

const exportando = ref(false);
const error = ref('');

// Al abrir el modal
watch(
  () => props.abierto,
  async (abierto) => {
    if (!abierto) return;

    inicio.value = props.fechaInicio;
    fin.value = props.fechaFin;
    asesor.value = props.idAsesor ? String(props.idAsesor) : '';

    idsProyectoSeleccionados.value = [];
    error.value = '';

    try {
      cargandoProyectos.value = true;
      proyectos.value = await listarProyectos(1);
    } catch (e) {
      error.value = e instanceof Error
        ? e.message
        : 'Error al cargar los proyectos.';
    } finally {
      cargandoProyectos.value = false;
    }
  },
);

// Si es asesor: SIEMPRE su propio id
const idAsesorFinal = computed<number | null>(() => {
  if (props.esAgent) return props.idAsesor;
  return asesor.value ? Number(asesor.value) : null;
});

const cerrar = () => {
  if (!exportando.value) emit('update:abierto', false);
};

const exportar = async () => {
  error.value = '';

  if (!inicio.value || !fin.value) {
    error.value = 'Selecciona la fecha de inicio y la fecha fin.';
    return;
  }

  if (inicio.value > fin.value) {
    error.value = 'La fecha de inicio no puede ser mayor que la fecha fin.';
    return;
  }

  if (props.esAgent && !props.idAsesor) {
    error.value = 'No se pudo identificar tu usuario.';
    return;
  }

  if (cargandoProyectos.value) {
    error.value = 'Espera a que terminen de cargar los proyectos.';
    return;
  }

  try {
    exportando.value = true;

    const semanas = await obtenerLeadsSemanalRyr({
      fechaInicio: inicio.value,
      fechaFin: fin.value,
      idAsesor: idAsesorFinal.value,

      // Si está vacío, enviamos undefined = todos los proyectos
      idsProyecto: idsProyectoSeleccionados.value.length
        ? idsProyectoSeleccionados.value
        : undefined,
    });

    if (!semanas.length) {
      error.value = 'No hay datos para ese rango.';
      return;
    }

  const proyectosParaExcel = idsProyectoSeleccionados.value.length
  ? proyectos.value.filter(p =>
      idsProyectoSeleccionados.value.includes(p.id_proyecto)
    )
  : proyectos.value;

await exportarLeadsSemanalRyr(
  semanas,
  `Leads_RYR_${inicio.value}_al_${fin.value}.xlsx`,
  proyectosParaExcel,
);
    emit('update:abierto', false);
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Error al exportar.';
  } finally {
    exportando.value = false;
  }
};
</script>