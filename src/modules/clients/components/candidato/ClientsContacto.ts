import IconWhatsapp from "@/modules/common/icons/IconWhatsapp.vue";
import { defineComponent, ref, computed, onMounted, onUnmounted, watch } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import ModalEvidenciaWs from "./contacto/ModalEvidenciaWs.vue";
import ModalEvidenciaGmail from "./contacto/ModalEvidenciaGmail.vue";
import ModalLlamada from "@/modules/clients/components/candidato/llamada/views/ModalLlamada.vue";
import ModalMotivoDesistio from "@/modules/clients/components/candidato/contacto/ModalMotivoDesistio.vue";
import ModalAgendarReu from "@/modules/clients/components/candidato/contacto/ModalAgendarReu.vue";
import ClientsContactoHistorial from "@/modules/clients/components/candidato/ClientsContactoHistorial.vue";
import type { HistorialItem } from "@/modules/clients/components/candidato/ClientsContactoHistorial";
import {
  finalizarEtapaContactoDesistio,
  guardarMensajeLeadEtapaContacto,
  obtenerEstadoContactoLead,
  obtenerHistorialMensajesLeadEtapaContacto,
  obtenerOrigenCliente,
  registrarOrigenCliente,
  registrarPrimerContacto,
} from "@/modules/clients/actions/clientsContacto.action";
import type { IHistorialMensajeLeadEtapaContactoResponse, IListarOpcionesResponse } from "../../interfaces/clientscontacto.interface.js";
import { useAuthStore } from "@/modules/auth/stores/auth.store";
import { useSipPhone } from "@/modules/clients/components/candidato/llamada/composables/useSipPhone.js";
import { useLlamadaSaliente } from "@/modules/clients/components/candidato/llamada/composables/useLlamadaSaliente.js";
import { conectarEventosLlamada } from "@/modules/clients/components/candidato/llamada/actions/Gestioninteraction.action.js";
import { obtenerEtapaActualLead } from "../../actions/clients.action.js";
import ModalAgendarLlamada from "@/modules/clients/components/candidato/contacto/ModalAgendarLlamada.vue";
interface HistorialRefExpuesto {
  cargarHistorial: () => Promise<void>;
  agregarItem: (item: HistorialItem) => void;
  idEstadoContacto: { value: number | null };
  totalHistorial: { value: number }; // 👈 nuevo
}

const MENSAJES_POR_PAGINA = 2;

export default defineComponent({
  components: {
    IconWhatsapp,
    ModalAgendarReu,
    ModalAgendarLlamada,
    ModalLlamada,
    ModalEvidenciaWs,
    ModalEvidenciaGmail,
    ModalMotivoDesistio,
    ClientsContactoHistorial,
  },
  props: {
    idLead: {
      type: Number,
      required: true,
    },
  },
  emits: {
    "etapa-finalizada": () => true,
  },
  setup(props, { emit }) {
    const router = useRouter();
    const toast = useToast();
    const authStore = useAuthStore();
    const idEstadoContacto = ref<number | null>(null);
    const idEtapa = ref<number | null>(null);
    const telefonoLead = ref<string | null>(null);
    const nombreCliente = ref<string | null>(null);
    const nombreProyecto = ref<string | null>(null);
    const etapaActual = ref<number | null>(null);
    const cargandoEtapa = ref(true);
    const etapasLead = ref<any[]>([]);
    const ETAPAS_QUE_BLOQUEAN_DIRECTAMENTE = [3, 5, 7, 8];
    const RANGO_ETAPAS_CIERRE = [5, 6, 7, 8];

    // 👇 nuevo: true si CUALQUIER etapa entre 5 y 8 ya fue realizada
    const algunaEtapaCierreRealizada = computed(() => {
      return etapasLead.value.some(
        (etapa: any) =>
          RANGO_ETAPAS_CIERRE.includes(Number(etapa.id_etapa)) &&
          etapa.realizada === true
      );
    });
    // Reemplaza tieneHistorialContacto por un ref local
    const totalHistorialContacto = ref(0);

    function onTotalHistorialActualizado(total: number) {
      totalHistorialContacto.value = total;
    }

    const puedeAgendarReunion = computed(() => {
      const tieneMensaje = historialMensajes.value.length > 0;
      return tieneMensaje && totalHistorialContacto.value > 0;
    });
    const etapaBloqueada = computed(() => {
      if (ETAPAS_QUE_BLOQUEAN_DIRECTAMENTE.includes(Number(etapaActual.value))) {
        return true;
      }

      if (algunaEtapaCierreRealizada.value) {
        return true;
      }

      return false;
    });

    const puedeInteractuar = computed(() => {
      return !cargandoEtapa.value && !etapaBloqueada.value;
    });
    const cargarEtapaActual = async () => {
      cargandoEtapa.value = true;

      try {
        const respuesta: any = await obtenerEtapaActualLead(props.idLead);

        let etapaActualId: number | null = null;

        if (Array.isArray(respuesta)) {
          etapasLead.value = respuesta; // 👈 nuevo: guarda el array completo

          const etapaActualEncontrada = respuesta.find(
            (etapa: any) => etapa.estado_actual === true
          );

          if (etapaActualEncontrada) {
            etapaActualId = Number(etapaActualEncontrada.id_etapa);
          }
        } else if (respuesta?.id_etapa != null) {
          etapasLead.value = [respuesta]; // 👈 nuevo
          etapaActualId = Number(respuesta.id_etapa);
        }

        etapaActual.value = etapaActualId;

        console.log("Etapa REAL:", etapaActual.value);
      } catch (error) {
        console.error("Error cargando etapa actual:", error);
        etapaActual.value = null;
        etapasLead.value = []; // 👈 nuevo
      } finally {
        cargandoEtapa.value = false;
      }
    };
    const cargando = ref(true);
    const historialRef = ref<HistorialRefExpuesto | null>(null);

    // ---------- Historial de mensajes ----------
    const nuevoMensaje = ref("");
    const enviandoMensaje = ref(false);
    const historialMensajes = ref<IHistorialMensajeLeadEtapaContactoResponse[]>([]);
    const cargandoHistorialMensajes = ref(false);
    const paginaActual = ref(1);

    const mensajesOrdenados = computed(() =>
      [...historialMensajes.value].sort(
        (a, b) =>
          new Date(b.fecha_creacion).getTime() -
          new Date(a.fecha_creacion).getTime()
      )
    );

    const totalPaginas = computed(() =>
      Math.max(1, Math.ceil(mensajesOrdenados.value.length / MENSAJES_POR_PAGINA))
    );

    const mensajesPaginados = computed(() => {
      const inicio = (paginaActual.value - 1) * MENSAJES_POR_PAGINA;
      return mensajesOrdenados.value.slice(inicio, inicio + MENSAJES_POR_PAGINA);
    });

    watch(totalPaginas, (nuevoTotal) => {
      if (paginaActual.value > nuevoTotal) {
        paginaActual.value = nuevoTotal;
      }
    });

    function irPaginaAnterior() {
      if (paginaActual.value > 1) {
        paginaActual.value -= 1;
      }
    }

    function irPaginaSiguiente() {
      if (paginaActual.value < totalPaginas.value) {
        paginaActual.value += 1;
      }
    }

    async function cargarHistorialMensajes() {
      if (!idEstadoContacto.value) return;

      cargandoHistorialMensajes.value = true;
      try {
        const data = await obtenerHistorialMensajesLeadEtapaContacto(
          idEstadoContacto.value
        );
        historialMensajes.value = data ?? [];
      } catch (error: any) {
        console.error("Error cargando historial de mensajes", error);
        toast.error(error.message ?? "No se pudo cargar el historial de mensajes");
      } finally {
        cargandoHistorialMensajes.value = false;
      }
    }

    async function enviarMensaje() {
      if (!idEstadoContacto.value) return;

      if (!nuevoMensaje.value.trim()) {
        toast.error("El mensaje no puede estar vacío");
        return;
      }

      enviandoMensaje.value = true;
      try {
        await guardarMensajeLeadEtapaContacto(
          idEstadoContacto.value,
          nuevoMensaje.value
        );
        nuevoMensaje.value = "";
        toast.success("Mensaje guardado correctamente");
        paginaActual.value = 1;
        await cargarHistorialMensajes();
      } catch (error: any) {
        console.error("Error guardando mensaje", error);
        toast.error(error.message ?? "No se pudo guardar el mensaje");
      } finally {
        enviandoMensaje.value = false;
      }
    }

    // ---------- Llamada (SIP + SSE + estado de la llamada) ----------
    const eventSource = ref<EventSource | null>(null);
    const { sipCredentials, sipRegistrado, cargandoTelefono, conectarTelefono, micSilenciado, toggleMic } = useSipPhone();


    const {
      currentCallId,
      isCalling,
      estadoLlamada,
      llamadaActiva,
      numeroDestino,
      duracionSegundos,

      procesarEventoLlamada,
      makeCall: realizarLlamadaSaliente,
      hangup,
    } = useLlamadaSaliente();




    function formatFechaSimple(
      valor: string | null | undefined
    ): string {
      if (!valor) return "-";

      // Conservar la fecha calendario recibida de PostgreSQL.
      // No interpretar la medianoche UTC como una fecha de otro día.
      const match = valor.match(/^(\d{4})-(\d{2})-(\d{2})/);

      if (match) {
        const [, anio, mes, dia] = match;

        // Mediodía UTC evita que la conversión a Lima
        // cambie el día calendario.
        const fecha = new Date(
          Date.UTC(
            Number(anio),
            Number(mes) - 1,
            Number(dia),
            12
          )
        );

        return fecha.toLocaleDateString("es-PE", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "America/Lima",
        });
      }

      return valor;
    }

    function formatHoraSimple(valor: string | null | undefined): string {
      if (!valor) return "-";
      const soloHoraMatch = valor.match(/^(\d{1,2}):(\d{2}):(\d{2})/);
      if (soloHoraMatch) {
        const [, horas, minutos] = soloHoraMatch;
        const fechaAuxiliar = new Date();
        fechaAuxiliar.setHours(Number(horas), Number(minutos), 0, 0);
        return fechaAuxiliar.toLocaleTimeString("es-PE", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        });
      }
      const d = new Date(valor);
      if (!isNaN(d.getTime())) {
        return d.toLocaleTimeString("es-PE", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        });
      }
      return valor;
    }

    function formatFechaHoraCompleta(valor: string | null | undefined): string {
      if (!valor) return "-";

      // PostgreSQL timestamp without time zone:
      // se interpreta como hora local de America/Lima,
      // sin convertirla a UTC.
      const match = valor.match(
        /^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?/
      );

      if (match) {
        const [, anio, mes, dia, horas, minutos] = match;

        const fecha = new Date(
          Number(anio),
          Number(mes) - 1,
          Number(dia)
        );

        const fechaFormateada = fecha.toLocaleDateString("es-PE", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "America/Lima",
        });

        const horaFormateada = `${horas}:${minutos}`;

        const [hora, minuto] = horaFormateada.split(":");
        const horaNumero = Number(hora);

        const hora12 = horaNumero % 12 || 12;
        const periodo = horaNumero >= 12 ? "p. m." : "a. m.";

        return `${fechaFormateada} · ${hora12}:${minuto} ${periodo}`;
      }

      return valor;
    }

    async function cargarEstadoContacto() {
      try {
        const estado = await obtenerEstadoContactoLead(props.idLead);

        idEstadoContacto.value = estado.id_estado_contacto;
        estadoContacto.value = estado.estado;

        idEtapa.value = estado.id_etapa;

        telefonoLead.value = estado.telefono
          ? String(estado.telefono)
          : null;

        nombreCliente.value = estado.nombre_cliente ?? null;
        nombreProyecto.value = estado.nombre_proyecto ?? null;

        contacto.value = {
          fecha: formatFechaSimple(estado.fecha_primer_contacto),
          hora: formatHoraSimple(estado.hora_primer_contacto),
          tiempo: formatTiempoContacto(estado.tiempo_contacto),
        };
      } catch (error) {
        console.error("Error cargando estado contacto", error);
      } finally {
        cargando.value = false;
      }
    }


    const contacto = ref({
      fecha: "-",
      hora: "-",
      tiempo: "-",
    });


    function formatTiempoContacto(
      valor:
        | string
        | {
          days?: number;
          hours?: number;
          minutes?: number;
          seconds?: number;
          milliseconds?: number;
        }
        | null
        | undefined
    ): string {
      if (valor == null || valor === "") return "-";

      let dias = 0;
      let horas = 0;
      let minutos = 0;
      let segundos = 0;

      if (typeof valor === "object") {
        dias = Number(valor.days ?? 0);
        horas = Number(valor.hours ?? 0);
        minutos = Number(valor.minutes ?? 0);
        segundos = Math.floor(Number(valor.seconds ?? 0));
      } else {
        // Formato PostgreSQL: 6 days 01:31:29.609095
        const match = valor.match(
          /^(?:(-?\d+)\s+days?\s+)?(-?\d+):(\d{2}):(\d{2})/
        );

        if (!match) return valor;

        dias = Number(match[1] ?? 0);
        horas = Number(match[2] ?? 0);
        minutos = Number(match[3] ?? 0);
        segundos = Number(match[4] ?? 0);
      }

      const partes: string[] = [];

      if (dias !== 0) partes.push(`${dias} día${Math.abs(dias) !== 1 ? "s" : ""}`);
      if (horas !== 0) partes.push(`${horas} h`);
      if (minutos !== 0) partes.push(`${minutos} min`);
      if (segundos !== 0) partes.push(`${segundos} s`);

      return partes.length > 0 ? partes.join(" ") : "0 s";
    }

    function onPrimerContactoCargado(payload: {
      fecha: string;
      hora: string;
      tiempo?: string;
    }) {
      contacto.value = {
        fecha: payload.fecha,
        hora: payload.hora,
        tiempo: payload.tiempo ?? "-",
      };
    }

    // Cargar historial de mensajes en cuanto tengamos el id de estado de contacto
    watch(idEstadoContacto, (nuevoId) => {
      if (nuevoId) {
        cargarHistorialMensajes();
      }
    });

    // ---------- Llamada ----------
    const modalLlamadaAbierto = ref(false);

    watch(estadoLlamada, (nuevoEstado, estadoAnterior) => {
      if (nuevoEstado === "idle" && estadoAnterior !== "idle") {
        modalLlamadaAbierto.value = false;
        recargarDespuesDeLlamada();
      }
    });

    async function recargarDespuesDeLlamada() {

      const esPrimerContacto = contacto.value.fecha === "-";

      if (esPrimerContacto && idEstadoContacto.value != null) {
        try {
          await registrarPrimerContacto(idEstadoContacto.value);
        } catch (error) {

        }
      }

      await historialRef.value?.cargarHistorial();
      await cargarEstadoContacto();
      setTimeout(() => {
        historialRef.value?.cargarHistorial();
      }, 4000);
    }


    async function abrirModalLlamada() {
      modalLlamadaAbierto.value = true;

      try {
        // Validar teléfono
        if (!telefonoLead.value) {
          throw new Error("El lead no tiene un teléfono registrado");
        }

        // Validar etapa
        if (idEtapa.value == null) {
          throw new Error("No se pudo obtener la etapa actual del lead");
        }

        // Conectar teléfono SIP si aún no está registrado
        if (!sipRegistrado.value) {
          const credenciales = await conectarTelefono();

          if (!eventSource.value) {
            eventSource.value = conectarEventosLlamada(
              credenciales.agentExtension,
              procesarEventoLlamada
            );
          }
        }

        if (!sipCredentials.value) {
          throw new Error("No se pudieron obtener las credenciales SIP");
        }

        if (authStore.idEmploye == null) {
          throw new Error("Usuario no autenticado");
        }


        // Realizar llamada al teléfono REAL del lead
        await realizarLlamadaSaliente(telefonoLead.value, {
          agentExtension: sipCredentials.value.agentExtension,
          idTrabajador: authStore.idEmploye,
          id_etapa_lead: idEtapa.value,
        });

      } catch (error: any) {
        console.error("Error al iniciar la llamada", error);

        toast.error(
          error.message ?? "No se pudo iniciar la llamada"
        );

        modalLlamadaAbierto.value = false;
      }
    }




    // ---------- Origen del cliente (pregunta obligatoria, 1 vez por cliente) ----------
    const origenRegistrado = ref(false);
    const cargandoOrigen = ref(true);
    const guardandoOrigen = ref(false);
    const respuestaOrigen = ref("");
    const origenGuardado = ref<{ respuesta: string; fecha_creacion: string | null } | null>(null);

    const puedeGuardarOrigen = computed(
      () => respuestaOrigen.value.trim().length > 0
    );

    async function cargarOrigen() {
      cargandoOrigen.value = true;
      try {
        const { origen_cliente, respuesta, fecha_creacion } =
          await obtenerOrigenCliente(props.idLead);

        origenRegistrado.value = origen_cliente;
        origenGuardado.value = respuesta
          ? { respuesta, fecha_creacion }
          : null;
      } catch (error) {
        console.error("Error cargando origen del cliente", error);
        origenRegistrado.value = false;
        origenGuardado.value = null;
      } finally {
        cargandoOrigen.value = false;
      }
    }

    async function guardarOrigen() {
      if (!puedeGuardarOrigen.value) return;

      guardandoOrigen.value = true;
      try {
        await registrarOrigenCliente(props.idLead, respuestaOrigen.value.trim());
        toast.success("Origen del cliente registrado");
        // Recarga desde el backend para traer respuesta y fecha reales
        await cargarOrigen();
      } catch (error: any) {
        console.error("Error guardando origen", error);
        toast.error(error.message ?? "No se pudo registrar el origen del cliente");
      } finally {
        guardandoOrigen.value = false;
      }
    }

    // Bloquea Desistir y Agendar reunión hasta responder la pregunta
    const puedeDesistirOAgendar = computed(
      () => puedeInteractuar.value && origenRegistrado.value
    );


    async function cerrarModalLlamada() {
      // Si hay una llamada en curso, cuelga antes de cerrar el modal
      if (llamadaActiva.value || estadoLlamada.value !== "idle") {
        await hangup();
      }
      modalLlamadaAbierto.value = false;
    }

    const modalAgendarReunionAbierto = ref(false);

    function agendarReunion() {
      if (!origenRegistrado.value) {
        toast.error("Primero registra cómo se enteró el cliente");
        return;
      }
      modalAgendarReunionAbierto.value = true;
    }

    function cerrarModalAgendarReunion() {
      modalAgendarReunionAbierto.value = false;
    }



    // ---------- Agendar llamada ----------
    const modalAgendarLlamadaAbierto = ref(false);

    function abrirModalAgendarLlamada() {
      modalAgendarLlamadaAbierto.value = true;
    }

    function cerrarModalAgendarLlamada() {
      modalAgendarLlamadaAbierto.value = false;
    }

    async function onLlamadaAgendada() {
      // A diferencia de la reunión, NO emite "etapa-finalizada":
      // agendar una llamada no cambia la etapa del lead.
      cerrarModalAgendarLlamada();
      await historialRef.value?.cargarHistorial();
    }
    // ---------- WhatsApp ----------
    const modalWhatsappAbierto = ref(false);

    function abrirModalWhatsapp() {
      modalWhatsappAbierto.value = true;
    }

    function cerrarModalWhatsapp() {
      modalWhatsappAbierto.value = false;
    }

    async function onGuardarWhatsapp() {
      await historialRef.value?.cargarHistorial();
      await cargarEstadoContacto();
      cerrarModalWhatsapp();
    }

    // ---------- Email ----------
    const modalEmailAbierto = ref(false);

    function abrirModalEmail() {
      modalEmailAbierto.value = true;
    }

    function cerrarModalEmail() {
      modalEmailAbierto.value = false;
    }

    async function onGuardarEmail() {
      await historialRef.value?.cargarHistorial();
      await cargarEstadoContacto();
      cerrarModalEmail();
    }

    const modalDesistioAbierto = ref(false);

    function abrirModalDesistio() {
      if (!origenRegistrado.value) {
        toast.error("Primero registra cómo se enteró el cliente");
        return;
      }
      modalDesistioAbierto.value = true;
    }
    const estadoContacto = ref(false);
    function cerrarModalDesistio() {
      modalDesistioAbierto.value = false;
    }

    async function onConfirmarDesistio(
      opcion: IListarOpcionesResponse,
      motivo_otro?: string
    ) {
      try {
        await finalizarEtapaContactoDesistio({
          id_lead: props.idLead,
          motivo: opcion.id,
          motivo_otro,
        });

        cerrarModalDesistio();
        emit("etapa-finalizada");
      } catch (error: any) {
        console.error("Error finalizando desistimiento", error);

        toast.error(
          error?.message ?? "No se pudo registrar el desistimiento."
        );
      }
    }
    const puedeContactar = computed(() => authStore.isAgent);

    async function onReunionAgendada() {
      cerrarModalAgendarReunion();
      emit("etapa-finalizada");
    }
    function cerrarModalLlamadaAuto() {
      modalLlamadaAbierto.value = false;
    }

    onMounted(async () => {
      await cargarEtapaActual();
      await cargarEstadoContacto();
      await cargarOrigen();   // 👈 esto falta
    });

    onUnmounted(() => {
      if (eventSource.value) {
        eventSource.value.close();
        eventSource.value = null;
      }
    });

    return {
      idLead: props.idLead,
      contacto,
      cargando,
      historialRef,
      onPrimerContactoCargado,

      modalWhatsappAbierto,
      abrirModalWhatsapp,
      cerrarModalWhatsapp,
      onGuardarWhatsapp,
      modalEmailAbierto,
      abrirModalEmail,
      puedeContactar,
      cerrarModalEmail,
      onGuardarEmail,
      idEtapa,
      micSilenciado,
      toggleMic,
      // Llamada
      modalLlamadaAbierto,
      abrirModalLlamada,
      cerrarModalLlamada,
      estadoLlamada,
      llamadaActiva,
      numeroDestino,
      duracionSegundos,
      onTotalHistorialActualizado,
      modalDesistioAbierto,
      origenGuardado,
      estadoContacto,
      abrirModalDesistio,
      onReunionAgendada,
      cerrarModalDesistio,
      onConfirmarDesistio,
      puedeInteractuar,
      // Historial de mensajes
      nuevoMensaje,
      enviandoMensaje,
      historialMensajes,
      cargandoHistorialMensajes,
      nombreCliente,
      nombreProyecto,
      mensajesPaginados,
      paginaActual,
      totalPaginas,
      enviarMensaje,

      irPaginaAnterior,
      irPaginaSiguiente,
      formatFechaHoraCompleta,
      puedeAgendarReunion,
      idEstadoContacto,
      cargandoTelefono,
      origenRegistrado,
      cargandoOrigen,
      guardandoOrigen,
      respuestaOrigen,
      puedeGuardarOrigen,
      guardarOrigen,
      puedeDesistirOAgendar,

      modalAgendarReunionAbierto,
      cerrarModalAgendarReunion,
      agendarReunion,
      modalAgendarLlamadaAbierto,   // 👈 nuevo
      abrirModalAgendarLlamada,     // 👈 nuevo
      cerrarModalAgendarLlamada,    // 👈 nuevo
      onLlamadaAgendada,            // 👈 nuevo
    };
  },
});