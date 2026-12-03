<template>
  <div v-if="abierto"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
    <div class="bg-white rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col">

      <div class="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <h3 class="text-sm font-semibold text-slate-900">Datos del cierre</h3>
        <button @click="cerrar" :disabled="guardando" class="text-slate-400 hover:text-slate-600">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="px-6 py-5 space-y-5 overflow-y-auto">
        <p class="text-xs text-slate-500">
          Completa esto antes de formalizar la venta. Los campos con * son obligatorios.
        </p>

        <div v-if="cliente || asesor || fuente"
          class="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3 text-xs text-slate-500 space-y-1">
          <p v-if="cliente">Cliente <b class="text-slate-800">{{ cliente }}</b></p>
          <p v-if="fuente">Fuente <b class="text-slate-800">{{ fuente }}</b></p>
          <p v-if="asesor">Asesor <b class="text-slate-800">{{ asesor }}</b></p>
        </div>

        <!-- UNIDAD -->
        <section class="space-y-3">
          <h4 class="text-sm font-semibold text-slate-900">Unidad</h4>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label :class="lbl">Proyecto *</label>
              <select v-model.number="form.id_proyecto" :class="inp">
                <option :value="null" disabled>Elegir</option>
                <option v-for="p in proyectos" :key="p.id_proyecto" :value="p.id_proyecto">
                  {{ p.nombre }}
                </option>
              </select>
            </div>
            <div>
              <label :class="lbl">N° de departamento *</label>
              <input v-model="form.numero_departamento" placeholder="Ej. 1204" :class="inp" />
            </div>
          </div>
          <div>
            <label :class="lbl">Fecha de cierre *</label>
            <input type="date" v-model="form.fecha_cierre" :class="inp" />
          </div>
        </section>

        <!-- VENTA -->
        <section class="space-y-3 pt-4 border-t border-slate-100">
          <h4 class="text-sm font-semibold text-slate-900">Venta</h4>
          <div>
            <label :class="lbl">Moneda *</label>
            <select v-model="form.moneda" :class="inp">
              <option value="USD">Dólares (US$)</option>
              <option value="PEN">Soles (S/)</option>
            </select>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label :class="lbl">Monto del departamento ({{ simbolo }}) *</label>
              <input type="number" min="0" step="0.01" v-model.number="form.monto_departamento" :class="inp" />
            </div>
            <div>
              <label :class="lbl">Separación pagada ({{ simbolo }})</label>
              <input type="number" min="0" step="0.01" v-model.number="form.separacion_pagada" :class="inp" />
            </div>
          </div>

          <!-- Forma de pago: viene de Negociación, solo lectura -->
          <div>
            <label :class="lbl">Forma de pago</label>
            <div class="w-full rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5 text-sm"
              :class="formaPago ? 'text-slate-700' : 'text-amber-600'">
              {{ formaPago?.nombre ?? 'No definida en la etapa de Negociación' }}
            </div>
            <p class="mt-1 text-[11px] text-slate-400">Se toma de la etapa de Negociación.</p>
          </div>

          <div>
            <label :class="lbl">Observaciones</label>
            <textarea v-model="form.observaciones" rows="3" maxlength="500" :class="inp + ' resize-none'"></textarea>
          </div>
        </section>

        <!-- ESTACIONAMIENTO -->
        <section class="space-y-3 pt-4 border-t border-slate-100">
          <h4 class="text-sm font-semibold text-slate-900">Estacionamiento</h4>
          <div>
            <label :class="lbl">¿Incluye estacionamiento? *</label>
            <select v-model="form.incluye_estacionamiento" :class="inp">
              <option :value="true">Sí</option>
              <option :value="false">No</option>
            </select>
          </div>
          <div v-if="form.incluye_estacionamiento" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label :class="lbl">N° de estacionamiento *</label>
              <input v-model="form.numero_estacionamiento" placeholder="Ej. E-12" :class="inp" />
            </div>
            <div>
              <label :class="lbl">Monto del estacionamiento ({{ simbolo }}) *</label>
              <input type="number" min="0" step="0.01" v-model.number="form.monto_estacionamiento" :class="inp" />
            </div>
          </div>
        </section>

        <p v-if="error" class="text-sm text-rose-600">{{ error }}</p>
      </div>

      <div class="flex justify-end gap-2 px-6 py-4 border-t border-slate-100">
        <button @click="cerrar" :disabled="guardando"
          class="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 border border-slate-200 hover:bg-slate-50 disabled:opacity-50">
          Cancelar
        </button>
        <button @click="guardar" :disabled="!valido || guardando"
          class="px-4 py-2 rounded-lg text-sm font-semibold bg-[#2d8c4a] hover:bg-[#256e3c] text-white disabled:opacity-50 disabled:cursor-not-allowed">
          {{ guardando ? 'Guardando...' : 'Guardar datos' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { guardarDatosCierre, type IDatosCierre, type IFormaPagoNegociacion } from "../../actions/clientsCierre";
import type { IListarProyectoResponse } from "../../interfaces/clients.interface";
import type { TMoneda } from "@/modules/leads/actions/lead.action";

const props = defineProps<{
  abierto: boolean;
  idEtapaCierre: number | null;
  datos?: IDatosCierre | null; // datos ya guardados (para editar)
  proyectos: IListarProyectoResponse[];
  formaPago?: IFormaPagoNegociacion | null; // viene de Negociación
  cliente?: string;
  fuente?: string;
  asesor?: string;
}>();
const emit = defineEmits<{ (e: "cerrar"): void; (e: "guardado"): void }>();

const lbl = "block text-xs font-medium text-slate-500 mb-1.5";
const inp =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#2d8c4a] focus:ring-2 focus:ring-[#2d8c4a]/20";

// Fecha local (toISOString usaría UTC y en Perú a la noche daría el día siguiente)
const hoy = () => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
};

const vacio = () => ({
  moneda: "USD" as TMoneda,
  id_proyecto: null as number | null,
  numero_departamento: "",
  fecha_cierre: hoy(),
  monto_departamento: null as number | null,
  separacion_pagada: null as number | null,
  observaciones: "" as string | null,
  incluye_estacionamiento: false,
  numero_estacionamiento: "" as string | null,
  monto_estacionamiento: null as number | null,
});

const form = ref(vacio());
const simbolo = computed(() => (form.value.moneda === "PEN" ? "S/" : "US$"));
const guardando = ref(false);
const error = ref<string | null>(null);

watch(
  () => props.abierto,
  (abierto) => {
    if (!abierto) return;
    error.value = null;
    form.value = props.datos
      ? {
          ...vacio(),
          moneda: props.datos.moneda ?? "USD",
          id_proyecto: props.datos.id_proyecto,
          numero_departamento: props.datos.numero_departamento,
          fecha_cierre: props.datos.fecha_cierre,
          monto_departamento: props.datos.monto_departamento,
          separacion_pagada: props.datos.separacion_pagada,
          observaciones: props.datos.observaciones ?? "",
          incluye_estacionamiento: props.datos.incluye_estacionamiento,
          numero_estacionamiento: props.datos.numero_estacionamiento ?? "",
          monto_estacionamiento: props.datos.monto_estacionamiento,
        }
      : vacio();
  }
);

const valido = computed(() => {
  const f = form.value;
  const base =
    !!f.id_proyecto &&
    !!f.numero_departamento.trim() &&
    !!f.fecha_cierre &&
    f.monto_departamento !== null &&
    f.monto_departamento > 0;
  if (!f.incluye_estacionamiento) return base;
  return (
    base &&
    !!f.numero_estacionamiento?.trim() &&
    f.monto_estacionamiento !== null &&
    f.monto_estacionamiento >= 0
  );
});

function cerrar() {
  if (!guardando.value) emit("cerrar");
}

async function guardar() {
  if (!valido.value || !props.idEtapaCierre) return;
  try {
    guardando.value = true;
    error.value = null;
    const f = form.value;
    await guardarDatosCierre({
      id_etapa_cierre: props.idEtapaCierre,
      moneda: f.moneda,
      id_proyecto: f.id_proyecto,
      numero_departamento: f.numero_departamento.trim(),
      fecha_cierre: f.fecha_cierre,
      monto_departamento: f.monto_departamento,
      separacion_pagada: f.separacion_pagada,
      observaciones: f.observaciones?.trim() || null,
      incluye_estacionamiento: f.incluye_estacionamiento,
      numero_estacionamiento: f.incluye_estacionamiento ? f.numero_estacionamiento?.trim() || null : null,
      monto_estacionamiento: f.incluye_estacionamiento ? f.monto_estacionamiento : null,
    });
    emit("guardado");
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Error al guardar los datos";
  } finally {
    guardando.value = false;
  }
}
</script>