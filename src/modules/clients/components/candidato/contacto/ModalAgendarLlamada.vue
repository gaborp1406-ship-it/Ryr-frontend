<template>
  <transition name="fade">
    <div v-if="visible" class="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4"
      @click.self="cerrar">
      <div class="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div class="flex items-center gap-2 px-6 py-5 border-b border-slate-100">
          <span class="w-1.5 h-1.5 rounded-full bg-[#2d8c4a]"></span>
          <h2 class="text-sm font-semibold text-slate-900 uppercase tracking-wide">Agendar llamada</h2>
        </div>

        <div class="px-6 py-6 space-y-4">
          <p v-if="nombreCliente" class="text-sm text-slate-600">
            Llamada con <span class="font-semibold text-slate-800 capitalize">{{ nombreCliente }}</span>
            <span v-if="nombreProyecto"> · {{ nombreProyecto }}</span>
          </p>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">Fecha</label>
              <input v-model="fecha" type="date" :min="hoyLima"
                class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
            </div>
            <div>
              <label class="block text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">Hora</label>
              <input v-model="hora" type="time"
                class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
            </div>
          </div>

          <div>
            <label class="block text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">
              Descripción (opcional)
            </label>
            <textarea v-model="descripcion" rows="3" placeholder="Motivo de la llamada..."
              class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-slate-300"></textarea>
          </div>

          <p v-if="error" class="text-sm text-rose-600">{{ error }}</p>
        </div>

        <div class="flex justify-end gap-2 px-6 py-4 border-t border-slate-100">
          <button @click="cerrar" :disabled="guardando"
            class="px-4 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-semibold disabled:opacity-50">
            Cancelar
          </button>
          <button @click="guardar" :disabled="guardando || !fecha || !hora"
            class="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed">
            {{ guardando ? "Guardando..." : "Agendar" }}
          </button>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { useToast } from "vue-toastification";
import { useAuthStore } from "@/modules/auth/stores/auth.store";
import { agendarLlamada } from "@/modules/clients/actions/clientsReunion.action";

// ADAPTAR: id del tipo "Llamada" en tu tabla de tipos de actividad
const ID_TIPO_ACTIVIDAD_LLAMADA = 45;

const props = defineProps<{
  visible: boolean;
  idLead: number;
  nombreCliente?: string | null;
  nombreProyecto?: string | null;
}>();

const emit = defineEmits<{
  close: [];
  "llamada-agendada": [];
}>();

const toast = useToast();
const authStore = useAuthStore();

const fecha = ref("");
const hora = ref("");
const descripcion = ref("");
const guardando = ref(false);
const error = ref<string | null>(null);

// Fecha de hoy en Lima (YYYY-MM-DD)
const hoyLima = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });

watch(() => props.visible, (v) => {
  if (v) {
    fecha.value = "";
    hora.value = "";
    descripcion.value = "";
    error.value = null;
  }
});

function cerrar() {
  if (!guardando.value) emit("close");
}

async function guardar() {
  // 'sv-SE' da "YYYY-MM-DD HH:mm:ss", comparable como texto
  const ahoraLima = new Date().toLocaleString("sv-SE", { timeZone: "America/Lima" });
  if (`${fecha.value} ${hora.value}` <= ahoraLima) {
    error.value = "La fecha y hora deben ser posteriores a la actual.";
    return;
  }

  if (authStore.idEmploye == null) {
    error.value = "Usuario no autenticado";
    return;
  }

  guardando.value = true;
  error.value = null;

  try {
    const cliente = props.nombreCliente?.trim();

    await agendarLlamada({
      idAsesor: authStore.idEmploye,
      idLead: props.idLead,
      idTipoActividad: ID_TIPO_ACTIVIDAD_LLAMADA,
      titulo: cliente ? `Llamada con ${cliente}` : "Llamada",
      descripcion: descripcion.value.trim(),
      fecha: fecha.value,
      hora: hora.value,
      idUsuarioCreacion: authStore.idEmploye,
      lugar_plataforma: "Llamada telefónica",
      nombre_cliente: props.nombreCliente ?? null,
      nombre_proyecto: props.nombreProyecto ?? null,
    });

    toast.success("Llamada agendada. Te avisaremos 10 minutos antes.");
    emit("llamada-agendada");
    emit("close");
  } catch (e: any) {
    error.value = e?.message ?? "No se pudo agendar la llamada.";
  } finally {
    guardando.value = false;
  }
}
</script>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>