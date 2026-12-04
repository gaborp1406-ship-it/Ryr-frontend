import { defineComponent, ref, reactive, computed, onMounted } from "vue";
import type { IListarActividadLeadResponse } from "../../interfaces/clientsreunion.interface";
import {
  guardarInteresProyectosLead,
  listarActividadesPorLead,
  obtenerInfoAgendarReuLead,
} from "../../actions/clientsReunion.action";
import { finalizarEtapaContactoAgendarReunion } from "../../actions/clientsRealizarReunion";
import type { IFinalizarEtapaContactoAgendarReunionRequest } from "../../interfaces/clientsrealizarreunion";
import { listarProyectosLead } from "../../actions/clients.action";
import type { IProyectoLead } from "../../interfaces/clients.interface";
import { useAuthStore } from "@/modules/auth/stores/auth.store";

// Etiqueta de cada nivel de interés (1 = menos interesado, 5 = más interesado)
const ETIQUETAS_INTERES: Record<number, string> = {
  1: "Nada interesado",
  2: "Poco interesado",
  3: "Medianamente interesado",
  4: "Interesado",
  5: "Muy interesado",
};

export default defineComponent({
  props: {
    idLead: {
      type: [Number, String],
      required: true,
    },
  },
  emits: ["etapa-finalizada"],
  setup(props, { emit }) {
    const cargando = ref(true);
    const error = ref<string | null>(null);
    const reunion = ref<IListarActividadLeadResponse | null>(null);

    // Indica si el lead ya fue convertido a oportunidad (oculta el botón)
    const yaConvertido = ref(false);

    // Estado del botón "Convertir en oportunidad"
    const convirtiendo = ref(false);
    const errorConvertir = ref<string | null>(null);

    const estadoStyle: Record<string, string> = {
      Pendiente: "bg-amber-50 text-amber-600",
      Confirmada: "bg-[#2d8c4a]/10 text-[#2d8c4a]",
      Reprogramada: "bg-blue-50 text-blue-600",
      Cancelada: "bg-rose-50 text-rose-600",
      "Asistió": "bg-[#2d8c4a]/10 text-[#2d8c4a]",
      "No asistió": "bg-rose-50 text-rose-600",
    };

    // Estilo del badge según nombre_estado, con fallback por si llega un valor no mapeado
    const estadoStyleActual = computed(() => {
      if (!reunion.value) return "";
      return estadoStyle[reunion.value.nombre_estado] ?? "bg-slate-100 text-slate-500";
    });

    async function cargarReunion() {
      const idLead = Number(props.idLead);

      if (!idLead) {
        error.value = "No se encontró el ID del lead.";
        return;
      }

      const actividades = await listarActividadesPorLead(idLead);

      const actividadReunion =
        actividades.find((a) =>
          ["reuni", "visita", "video"].some((k) =>
            a.tipo_actividad.toLowerCase().includes(k)
          )
        ) ?? actividades[0];

      if (!actividadReunion) {
        error.value = "No se encontró información de la reunión.";
        return;
      }

      reunion.value = actividadReunion;
    }
    const authStore = useAuthStore();
    const puedeContactar = computed(() => authStore.isAgent);

    // Consulta si ya existe un registro de "agendar reunión" con estado true
    // (es decir, si el lead ya fue convertido a oportunidad)
    async function cargarInfoAgendarReu() {
      const idLead = Number(props.idLead);

      if (!idLead) return;

      const info = await obtenerInfoAgendarReuLead(idLead);
      yaConvertido.value = info.some((item) => item.estado === true);
    }

    // =========================================================
    // GRADO DE INTERÉS POR PROYECTO (obligatorio para convertir)
    // =========================================================
    const proyectosLead = ref<IProyectoLead[]>([]);
    const errorProyectos = ref<string | null>(null);

    // id_proyecto -> grado de interés (1 a 5)
    const intereses = reactive<Record<number, number>>({});

    // Proyecto que quedará como principal al convertir
    const principalElegido = ref<number | null>(null);

    async function cargarProyectosLead() {
      const idLead = Number(props.idLead);

      if (!idLead) return;

      errorProyectos.value = null;

      try {
        const lista = await listarProyectosLead(idLead);
        proyectosLead.value = lista;

        // limpia y precarga lo guardado
        Object.keys(intereses).forEach((k) => delete intereses[Number(k)]);
        for (const p of lista) {
          if (p.grado_interes) intereses[p.id_proyecto] = p.grado_interes;
        }
        // Precarga lo que ya estuviera guardado y el principal actual
        for (const p of lista) {
          if (p.grado_interes) intereses[p.id_proyecto] = p.grado_interes;
        }

        principalElegido.value =
          lista.find((p) => p.es_principal)?.id_proyecto ??
          lista[0]?.id_proyecto ??
          null;
      } catch (e) {
        proyectosLead.value = [];
        errorProyectos.value =
          e instanceof Error ? e.message : "No se pudieron cargar los proyectos del lead.";
      }
    }

    const seleccionarInteres = (idProyecto: number, valor: number) => {
      if (convirtiendo.value) return;
      intereses[idProyecto] = valor;
      errorConvertir.value = null;
    };

    const etiquetaInteres = (valor: number | undefined): string =>
      valor ? `${valor} · ${ETIQUETAS_INTERES[valor]}` : "Sin marcar";

    // Todos los proyectos del lead tienen un interés entre 1 y 5
    const interesCompleto = computed(
      () =>
        proyectosLead.value.length > 0 &&
        proyectosLead.value.every((p) => {
          const v = intereses[p.id_proyecto];
          return Number.isInteger(v) && v >= 1 && v <= 5;
        })
    );

    const proyectosSinInteres = computed(() =>
      proyectosLead.value.filter((p) => !intereses[p.id_proyecto])
    );

    async function cargarDatos() {
      cargando.value = true;
      error.value = null;

      try {
        await Promise.all([
          cargarReunion(),
          cargarInfoAgendarReu(),
          cargarProyectosLead(),
        ]);
      } catch (e) {
        error.value =
          e instanceof Error ? e.message : "Error al cargar la información de la reunión.";
      } finally {
        cargando.value = false;
      }
    }

    // Convierte el lead en oportunidad:
    // 1) guarda el interés de cada proyecto (y confirma el principal)
    // 2) finaliza la etapa
    async function convertirOportunidad() {
      const idLead = Number(props.idLead);

      if (!idLead) {
        errorConvertir.value = "No se encontró el ID del lead.";
        return;
      }

      if (!interesCompleto.value) {
        errorConvertir.value =
          "Marca el grado de interés (1 a 5) de cada proyecto para continuar.";
        return;
      }

      if (!authStore.idEmploye) {
        errorConvertir.value = "No se encontró el usuario de sesión.";
        return;
      }

      convirtiendo.value = true;
      errorConvertir.value = null;

      try {
        await guardarInteresProyectosLead({
          id_lead: idLead,
          intereses: proyectosLead.value.map((p) => ({
            id_proyecto: p.id_proyecto,
            grado_interes: intereses[p.id_proyecto],
          })),
          id_proyecto_principal: principalElegido.value,
          usuario_modificacion: authStore.idEmploye,
        });

        const payload: IFinalizarEtapaContactoAgendarReunionRequest = {
          id_lead: idLead,
          // 👇 agrega aquí más campos si la interfaz real los exige
        };

        await finalizarEtapaContactoAgendarReunion(payload);

        yaConvertido.value = true;
        await cargarProyectosLead();
        emit("etapa-finalizada");
      } catch (e) {
        errorConvertir.value =
          e instanceof Error
            ? e.message
            : "Error al convertir el lead en oportunidad.";
      } finally {
        convirtiendo.value = false;
      }
    }

    onMounted(cargarDatos);

    return {
      cargando,
      error,
      reunion,
      estadoStyleActual,
      yaConvertido,
      convirtiendo,
      errorConvertir,
      puedeContactar,
      convertirOportunidad,

      // grado de interés
      proyectosLead,
      errorProyectos,
      intereses,
      principalElegido,
      seleccionarInteres,
      etiquetaInteres,
      interesCompleto,
      proyectosSinInteres,
    };
  },
});