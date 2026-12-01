<template>
  <transition name="fade">
    <div v-if="visible" class="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm"
      @click.self="cerrar">
      <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div class="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/50">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                class="w-5 h-5 text-emerald-600">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 3" />
              </svg>
            </div>
            <div>
              <h3 class="text-sm font-semibold text-slate-900">Fecha fin de la reunión</h3>
              <p class="text-xs text-slate-500 mt-0.5">Indica cuándo terminó</p>
            </div>
          </div>
          <button @click="cerrar" :disabled="guardando"
            class="text-slate-400 hover:text-slate-600 disabled:opacity-40">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="px-6 py-6 space-y-5">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">Fecha fin</label>
              <input v-model="fecha" type="date" :min="hoyLima"
                class="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">Hora fin</label>
              <input v-model="hora" type="time"
                class="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" />
            </div>
          </div>

          <p v-if="error" class="text-sm text-rose-600 font-medium">{{ error }}</p>
        </div>

        <div class="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
          <button @click="cerrar" :disabled="guardando"
            class="px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">
            Cancelar
          </button>
          <button @click="guardar" :disabled="guardando || !fecha || !hora"
            class="px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#2d8c4a] hover:bg-[#256e3c] disabled:opacity-50 disabled:cursor-not-allowed">
            {{ guardando ? "Guardando..." : "Guardar" }}
          </button>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { useToast } from "vue-toastification";
import { registrarFinActividad } from "@/modules/clients/actions/clientsReunion.action";

const props = defineProps<{
  visible: boolean;
  idActividad: number | null;
}>();

const emit = defineEmits<{
  close: [];
  guardado: [];
}>();

const toast = useToast();

const fecha = ref("");
const hora = ref("");
const guardando = ref(false);
const error = ref<string | null>(null);

const hoyLima = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });

watch(() => props.visible, (v) => {
  if (v) {
    fecha.value = "";
    hora.value = "";
    error.value = null;
  }
});

function cerrar() {
  if (!guardando.value) emit("close");
}

async function guardar() {
  if (!props.idActividad) {
    error.value = "No se encontró la reunión.";
    return;
  }

  guardando.value = true;
  error.value = null;
  try {
    const r = await registrarFinActividad({
      idActividad: props.idActividad,
      fecha: fecha.value,
      hora: hora.value,
    });
    toast.success(r.detalle ?? "Fecha de fin registrada.");
    emit("guardado");
    emit("close");
  } catch (e: any) {
    error.value = e?.message ?? "No se pudo registrar la fecha de fin.";
  } finally {
    guardando.value = false;
  }
}
</script>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>