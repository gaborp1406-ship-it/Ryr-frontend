import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import { useAuthStore } from "@/modules/auth/stores/auth.store";
import { conectarSocket, getSocket } from "@/modules/leads/actions/socket.service";
import {
  eliminarRecordatorio,
  eliminarRecordatoriosLeidos,
  listarRecordatorios,
  marcarRecordatorioLeido,
  marcarTodosRecordatoriosLeidos,
  type IRecordatorio,
} from "../actions/recordatorios.action";

// ---------- Helpers de texto (fuera del composable para poder importarlos) ----------

function capitalizar(texto: string): string {
  return texto.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
}

export function esVisita(r: IRecordatorio): boolean {
  return r.tipo_actividad.toLowerCase().includes("visita");
}

/** Título: "Visita con Maria Fe" */
export function tituloRecordatorio(r: IRecordatorio): string {
  const cliente = r.nombre_cliente ? ` con ${capitalizar(r.nombre_cliente)}` : "";
  return `${r.tipo_actividad}${cliente}`;
}

/** Detalle: "En Oficina · Innova" o "Por Meet · Innova" */
export function detalleRecordatorio(r: IRecordatorio): string {
  const partes: string[] = [];
  if (r.lugar_plataforma) {
    partes.push(`${esVisita(r) ? "En" : "Por"} ${r.lugar_plataforma}`);
  }
  if (r.nombre_proyecto) partes.push(r.nombre_proyecto);
  return partes.join(" · ");
}

export function tiempoRecordatorio(r: IRecordatorio): string {
  return r.minutos_restantes > 0 ? `En ${r.minutos_restantes} min` : "Ahora";
}

/** Texto corto para el toast y el aviso del sistema */
export function textoRecordatorio(r: IRecordatorio): string {
  const detalle = detalleRecordatorio(r);
  return `${tiempoRecordatorio(r)}: ${tituloRecordatorio(r)}${detalle ? ` · ${detalle}` : ""}`;
}

// ---------- Composable ----------

export function useRecordatorios() {
  const authStore = useAuthStore();
  const router = useRouter();
  const toast = useToast();

  const recordatorios = ref<IRecordatorio[]>([]);
  const noLeidos = computed(() => recordatorios.value.filter((r) => !r.leido).length);

  async function cargar() {
    if (!authStore.idEmploye) return;
    try {
      recordatorios.value = await listarRecordatorios(authStore.idEmploye);
    } catch (e) {
      console.error("Error cargando recordatorios", e);
    }
  }

  function reproducirSonido() {
    const audio = new Audio("/sounds/notificacion.mp3");
    audio.volume = 0.6;
    audio.play().catch(() => {});
  }

  function onRecordatorio(r: IRecordatorio) {
    if (!recordatorios.value.some((x) => x.id === r.id)) {
      recordatorios.value.unshift({ ...r, leido: false });
    }
    reproducirSonido();
    toast.info(`⏰ ${textoRecordatorio(r)}`, { timeout: 8000 });

    if (document.hidden && "Notification" in window && Notification.permission === "granted") {
      new Notification("⏰ Recordatorio", { body: textoRecordatorio(r) });
    }
  }

  /** Click en el recordatorio: lo marca como leído y va al lead */
  async function abrir(r: IRecordatorio) {
    if (!r.leido) {
      r.leido = true;
      marcarRecordatorioLeido(r.id).catch((e) => console.error(e));
    }
    if (r.id_lead) router.push(`/clients/details/${r.id_lead}`);
  }

  async function eliminar(r: IRecordatorio) {
    const backup = [...recordatorios.value];
    recordatorios.value = recordatorios.value.filter((x) => x.id !== r.id);
    try {
      await eliminarRecordatorio(r.id);
    } catch (e) {
      console.error("Error eliminando recordatorio", e);
      recordatorios.value = backup;
      toast.error("No se pudo eliminar el recordatorio");
    }
  }

  async function limpiarLeidos() {
    if (!authStore.idEmploye) return;
    const backup = [...recordatorios.value];
    recordatorios.value = recordatorios.value.filter((x) => !x.leido);
    try {
      await eliminarRecordatoriosLeidos(authStore.idEmploye);
    } catch (e) {
      console.error("Error limpiando recordatorios", e);
      recordatorios.value = backup;
      toast.error("No se pudieron limpiar los recordatorios");
    }
  }

  async function marcarTodos() {
    if (!authStore.idEmploye) return;
    recordatorios.value.forEach((r) => (r.leido = true));
    try {
      await marcarTodosRecordatoriosLeidos(authStore.idEmploye);
    } catch (e) {
      console.error(e);
    }
  }

  onMounted(() => {
    if (!authStore.idEmploye) return;
    cargar();

    conectarSocket(authStore.idEmploye).on("recordatorio", onRecordatorio);

    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  });

  onBeforeUnmount(() => {
    getSocket()?.off("recordatorio", onRecordatorio);
  });

  return { recordatorios, noLeidos, abrir, eliminar, limpiarLeidos, marcarTodos };
}