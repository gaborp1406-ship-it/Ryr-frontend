import { defineComponent, ref, computed, onMounted, onUnmounted, watch } from "vue";
import { useToast } from "vue-toastification";
import { useAuthStore } from "@/modules/auth/stores/auth.store";
import {
  useReunionData,
  useReprogramacion,
  useDesistimiento,
  useFinalizarActividad,
  claseEstadoExport,
  type HistorialItem,
} from "./atencion/Usereuniondata";
import ModalEvidenciaGmail from "@/modules/clients/components/oportunidad/contacto/ModalEvidenciaGmail.vue";
import ModalEvidenciaWs from "@/modules/clients/components/oportunidad/contacto/ModalEvidenciaWs.vue";
import IconWhatsapp from "@/modules/common/icons/IconWhatsapp.vue";
import ModalReprogramar from "@/modules/clients/components/oportunidad/atencion/Modalreprogramar.vue";
import ModalDesistir from "@/modules/clients/components/oportunidad/atencion/Modaldesistir.vue";
import ModalAgendarReu from "@/modules/clients/components/oportunidad/atencion/ModalAgendarReu.vue";
import ModalLlamada from "@/modules/clients/components/oportunidad/atencion/llamada/views/ModalLlamada.vue";
import { finalizarEtapaAtencion, guardarMensajeLeadEtapaReunion, obtenerHistorialMensajesLeadEtapaReunion } from "../../actions/clients.atencion.action";
import { useSipPhone } from "./atencion/llamada/composables/useSipPhone";
import { useLlamadaSaliente } from "./atencion/llamada/composables/useLlamadaSaliente";
import { conectarEventosLlamada } from "./atencion/llamada/actions/Gestioninteraction.action";
import { obtenerEtapaActualLead } from "../../actions/clients.action";
import type { IHistorialMensajeLeadEtapaReunionResponse } from "../../interfaces/clients.atencion.interface";
import ModalAgendarLlamada from "../candidato/contacto/ModalAgendarLlamada.vue";
import ModalFechaFinReunion from "@/modules/clients/components/oportunidad/atencion/ModalFechaFinReunion.vue";

const ITEMS_POR_PAGINA = 3;
const MENSAJES_POR_PAGINA = 2;
export default defineComponent({
  components: {
    IconWhatsapp,
    ModalEvidenciaWs,
    ModalEvidenciaGmail,
    ModalReprogramar,
    ModalDesistir,
    ModalAgendarReu,
    ModalAgendarLlamada,
    ModalLlamada,
    ModalFechaFinReunion
  },
  props: {
    idLead: {
      type: [Number, String],
      required: true,
    },
  },
  emits: ["etapa-finalizada"],
  setup(props, { emit }) {
    const toast = useToast();
    const authStore = useAuthStore();
    const etapaActual = ref<number | null>(null);
    const cargandoEtapa = ref(true);
    const etapaActualRealizada = ref<boolean>(false);
    const ETAPAS_BLOQUEO_TOTAL = [8];
    const ETAPAS_BLOQUEO_SI_REALIZADA = [7];
    const modalFechaFinAbierto = ref(false);

    const idActividadActual = computed<number | null>(() => {
      const id = (reunion.reunion.value as any)?.id_actividad;
      return id ? Number(id) : null;
    });

    function abrirModalFechaFin() {
      modalFechaFinAbierto.value = true;
    }
    function cerrarModalFechaFin() {
      modalFechaFinAbierto.value = false;
    }
    async function onFechaFinGuardada() {
      await Promise.all([reunion.cargarReunion(), reunion.cargarHistorialReuniones()]);
    }
    const etapaBloqueada = computed(() => {
      const etapa = Number(etapaActual.value);
      if (ETAPAS_BLOQUEO_TOTAL.includes(etapa)) return true;
      if (ETAPAS_BLOQUEO_SI_REALIZADA.includes(etapa) && etapaActualRealizada.value) return true;
      return false;
    });

    const puedeInteractuar = computed(() => {
      if (cargandoEtapa.value) return false;
      if (etapaActual.value === null) return false;

      return !etapaBloqueada.value;
    });
    const cargarEtapaActual = async () => {
      cargandoEtapa.value = true;

      try {
        const respuesta: any = await obtenerEtapaActualLead(
          Number(props.idLead)
        );

        let etapaActualId: number | null = null;
        let realizada = false;

        if (Array.isArray(respuesta)) {
          const etapaActualEncontrada = respuesta.find(
            (etapa: any) => etapa.estado_actual === true
          );

          if (etapaActualEncontrada) {
            etapaActualId = Number(etapaActualEncontrada.id_etapa);
            realizada = Boolean(etapaActualEncontrada.realizada); // 👈 nuevo
          }
        } else if (respuesta?.id_etapa != null) {
          etapaActualId = Number(respuesta.id_etapa);
          realizada = Boolean(respuesta.realizada); // 👈 nuevo
        }

        etapaActual.value = etapaActualId;
        etapaActualRealizada.value = realizada; // 👈 nuevo

        console.log("Etapa REAL Atención:", etapaActual.value, "Realizada:", etapaActualRealizada.value);
      } catch (error) {
        console.error("Error cargando etapa actual:", error);
        etapaActual.value = null;
        etapaActualRealizada.value = false; // 👈 nuevo
      } finally {
        cargandoEtapa.value = false;
      }
    };
    // Composables de datos
    const reunion = useReunionData(props.idLead);
    const reprogramacion = useReprogramacion(props.idLead);
    const desistimiento = useDesistimiento(props.idLead);
    const finalizarActividadState = useFinalizarActividad(props.idLead);
    // ---------- Historial de mensajes (Atención) ----------
    const nuevoMensaje = ref("");
    const enviandoMensaje = ref(false);
    const historialMensajes = ref<IHistorialMensajeLeadEtapaReunionResponse[]>([]);
    const cargandoHistorialMensajes = ref(false);
    const paginaMensajes = ref(1);

    const mensajesOrdenados = computed(() =>
      [...historialMensajes.value].sort(
        (a, b) =>
          new Date(b.fecha_creacion).getTime() -
          new Date(a.fecha_creacion).getTime()
      )
    );

    const totalPaginasMensajes = computed(() =>
      Math.max(1, Math.ceil(mensajesOrdenados.value.length / MENSAJES_POR_PAGINA))
    );

    const mensajesPaginados = computed(() => {
      const inicio = (paginaMensajes.value - 1) * MENSAJES_POR_PAGINA;
      return mensajesOrdenados.value.slice(inicio, inicio + MENSAJES_POR_PAGINA);
    });

    watch(totalPaginasMensajes, (nuevoTotal) => {
      if (paginaMensajes.value > nuevoTotal) {
        paginaMensajes.value = nuevoTotal;
      }
    });

    function irPaginaMensajesAnterior() {
      if (paginaMensajes.value > 1) paginaMensajes.value -= 1;
    }

    function irPaginaMensajesSiguiente() {
      if (paginaMensajes.value < totalPaginasMensajes.value) paginaMensajes.value += 1;
    }

    async function cargarHistorialMensajes() {
      const idEstado = reunion.idEstadoReunion.value;
      if (!idEstado) return;

      cargandoHistorialMensajes.value = true;
      try {
        const data = await obtenerHistorialMensajesLeadEtapaReunion(idEstado);
        historialMensajes.value = data ?? [];
      } catch (error: any) {
        console.error("Error cargando historial de mensajes", error);
        toast.error(error.message ?? "No se pudo cargar el historial de mensajes");
      } finally {
        cargandoHistorialMensajes.value = false;
      }
    }

    async function enviarMensaje() {
      const idEstado = reunion.idEstadoReunion.value;
      if (!idEstado) return;

      if (!nuevoMensaje.value.trim()) {
        toast.error("El mensaje no puede estar vacío");
        return;
      }

      enviandoMensaje.value = true;
      try {
        await guardarMensajeLeadEtapaReunion(idEstado, nuevoMensaje.value);
        nuevoMensaje.value = "";
        toast.success("Mensaje guardado correctamente");
        paginaMensajes.value = 1;
        await cargarHistorialMensajes();
      } catch (error: any) {
        console.error("Error guardando mensaje", error);
        toast.error(error.message ?? "No se pudo guardar el mensaje");
      } finally {
        enviandoMensaje.value = false;
      }
    }

    // Carga el historial apenas se conozca el id de la etapa de reunión
    watch(reunion.idEstadoReunion, (nuevoId) => {
      if (nuevoId) cargarHistorialMensajes();
    });

    function formatFechaHoraCompleta(valor: string | null | undefined): string {
      if (!valor) return "-";

      const match = valor.match(
        /^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?/
      );

      if (match) {
        const [, anio, mes, dia, horas, minutos] = match;
        const fecha = new Date(Number(anio), Number(mes) - 1, Number(dia));

        const fechaFormateada = fecha.toLocaleDateString("es-PE", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "America/Lima",
        });

        const horaNumero = Number(horas);
        const hora12 = horaNumero % 12 || 12;
        const periodo = horaNumero >= 12 ? "p. m." : "a. m.";

        return `${fechaFormateada} · ${hora12}:${minutos} ${periodo}`;
      }

      return valor;
    }
    // ---------- Llamada (SIP + SSE) ----------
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

    const modalLlamadaAbierto = ref(false);



    const altavozSilenciado = ref(false);
    const remoteAudioRef = ref<HTMLAudioElement | null>(null);

    // 👇 ahora solo delega al mute real del composable (silencia lo que el agente envía)
    const toggleMicrophone = () => {
      toggleMic();
    };

    const toggleSpeaker = () => {
      try {
        if (remoteAudioRef.value) {
          remoteAudioRef.value.muted = !remoteAudioRef.value.muted;
          altavozSilenciado.value = !altavozSilenciado.value;
          toast.info(altavozSilenciado.value ? "🔇 Altavoz silenciado" : "🔊 Altavoz activado");
        }
      } catch (error) {
        console.error("Error al silenciar altavoz:", error);
      }
    };


    watch(estadoLlamada, (nuevoEstado, estadoAnterior) => {
      if (nuevoEstado === "idle" && estadoAnterior !== "idle") {
        modalLlamadaAbierto.value = false;
        recargarDespuesDeLlamada();
      }
    });

    async function recargarDespuesDeLlamada() {
      await Promise.all([
        reunion.cargarReunion(),
        reunion.cargarHistorialContacto(),
        reunion.cargarHistorialReuniones(),
      ]);
      setTimeout(() => {
        reunion.cargarHistorialContacto();
      }, 4000);
    }
    const puedeCrearReunion = computed(() => {
      const estado = Number((reunion.reunion.value as any)?.estado);
      return estado === 14;
    });
    async function abrirModalLlamada() {
      modalLlamadaAbierto.value = true;

      try {
        if (!reunion.telefonoLead.value) {
          throw new Error("El lead no tiene un teléfono registrado");
        }

        if (reunion.idEstadoReunion.value == null) {
          throw new Error("No se pudo obtener la etapa actual del lead");
        }

        if (reunion.idLeadEtapa.value == null) {
          throw new Error("No se pudo obtener la etapa del lead");
        }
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

        await realizarLlamadaSaliente(reunion.telefonoLead.value, {
          agentExtension: sipCredentials.value.agentExtension,
          idTrabajador: authStore.idEmploye,
          id_etapa_lead: reunion.idLeadEtapa.value,
        });
      } catch (error: any) {
        console.error("Error al iniciar la llamada", error);
        toast.error(error.message ?? "No se pudo iniciar la llamada");
        modalLlamadaAbierto.value = false;
      }
    }

    async function cerrarModalLlamada() {
      if (llamadaActiva.value || estadoLlamada.value !== "idle") {
        await hangup();
      }
      modalLlamadaAbierto.value = false;
    }

    // ---------- Estados locales resto ----------
    const modalWhatsappAbierto = ref(false);
    const modalEmailAbierto = ref(false);
    const modalReunionAbierto = ref(false);
    const pasandoNegociacion = ref(false);
    const errorPasarNegociacion = ref<string | null>(null);
    const paginaActualReuniones = ref(1);

    const totalPaginasReuniones = computed(() =>
      Math.max(1, Math.ceil(reunion.historialReuniones.value.length / ITEMS_POR_PAGINA))
    );

    const reunionesPaginadas = computed(() => {
      const inicio = (paginaActualReuniones.value - 1) * ITEMS_POR_PAGINA;
      return reunion.historialReuniones.value.slice(inicio, inicio + ITEMS_POR_PAGINA);
    });
    const puedeNegociar = computed(() => {
      const estadoReunion = Number(
        (reunion.reunion.value as any)?.estado
      );

      const tieneHistorialContacto =
        Array.isArray(reunion.historialContacto.value) &&
        reunion.historialContacto.value.length > 0;

      return (
        reunion.estado.value !== true &&
        estadoReunion === 14 &&
        tieneHistorialContacto
      );
    });
    const paginasVisiblesReuniones = computed(() => {
      const total = totalPaginasReuniones.value;
      const actual = paginaActualReuniones.value;
      const ventana = 5;

      let inicio = Math.max(1, actual - Math.floor(ventana / 2));
      let fin = Math.min(total, inicio + ventana - 1);
      inicio = Math.max(1, fin - ventana + 1);

      const paginas: number[] = [];
      for (let i = inicio; i <= fin; i++) paginas.push(i);
      return paginas;
    });

    function abrirModalWhatsapp() {
      modalWhatsappAbierto.value = true;
    }
    function cerrarModalWhatsapp() {
      modalWhatsappAbierto.value = false;
    }
    async function onGuardarWhatsapp() {
      await reunion.cargarHistorialContacto();
      cerrarModalWhatsapp();
    }

    function abrirModalEmail() {
      modalEmailAbierto.value = true;
    }
    function cerrarModalEmail() {
      modalEmailAbierto.value = false;
    }
    async function onGuardarEmail() {
      await reunion.cargarHistorialContacto();
      cerrarModalEmail();
    }

    function abrirReprogramar() {
      reprogramacion.abrir(reunion.reunion.value);
    }

    async function onConfirmarReprogramacion(fecha: string, hora: string) {
      reprogramacion.nuevaFecha.value = fecha;
      reprogramacion.nuevaHora.value = hora;

      await reprogramacion.confirmar(reunion.reunion.value, {
        onSuccess: async () => {
          await reunion.cargarReunion();
          await reunion.cargarHistorialContacto();
          await reunion.cargarHistorialReuniones();
        },
      });
    }

    async function onConfirmarDesistimiento(
      motivo: number,
      motivo_otro?: string
    ) {
      desistimiento.motivoSeleccionado.value = motivo;

      await desistimiento.confirmar({
        motivo_otro,
        onSuccess: async () => {
          await reunion.cargarInfoEstadoReunion();

          await Promise.all([
            reunion.cargarReunion(),
            reunion.cargarHistorialContacto(),
            reunion.cargarHistorialReuniones(),
          ]);

          emit("etapa-finalizada");
        },
      });
    }
    async function marcarComoRealizada() {
      await finalizarActividadState.confirmar(reunion.reunion.value, {
        onSuccess: async () => {
          await Promise.all([
            reunion.cargarReunion(),
            reunion.cargarHistorialContacto(),
            reunion.cargarHistorialReuniones(),
          ]);
        },
      });
    }

    function abrirModalReunion() {
      modalReunionAbierto.value = true;
    }
    function cerrarModalReunion() {
      modalReunionAbierto.value = false;
    }
    async function onReunionAgendada() {
      await Promise.all([
        reunion.cargarReunion(),
        reunion.cargarHistorialReuniones(),
      ]);
    }

    async function pasarANegociacion() {
      const idLead = Number(props.idLead);
      if (!idLead) {
        errorPasarNegociacion.value = "No se encontró el ID del lead.";
        return;
      }
      pasandoNegociacion.value = true;
      errorPasarNegociacion.value = null;
      try {
        await finalizarEtapaAtencion(idLead);
        emit("etapa-finalizada");
      } catch (e) {
        errorPasarNegociacion.value =
          e instanceof Error ? e.message : "Error al pasar a negociación.";
      } finally {
        pasandoNegociacion.value = false;
      }
    }

    function irPaginaAnterior() {
      if (paginaActualReuniones.value > 1) paginaActualReuniones.value--;
    }
    function irPaginaSiguiente() {
      if (paginaActualReuniones.value < totalPaginasReuniones.value) paginaActualReuniones.value++;
    }
    function irAPagina(pagina: number) {
      paginaActualReuniones.value = pagina;
    }

    onMounted(async () => {
      await cargarEtapaActual();
      await Promise.all([
        reunion.cargarInfoEstadoReunion(),
        reunion.cargarReunion(),
      ]);
      await Promise.all([
        reunion.cargarHistorialContacto(),
        reunion.cargarHistorialReuniones(),
      ]);
    });
    const puedeMarcarRealizada = computed(() => {
      const estado = Number((reunion.reunion.value as any)?.estado);
      return estado !== 14; // Se puede marcar como realizada si NO está en estado 14
    });

    // Datos para el modal de llamada (null si no hay información)
    const nombreClienteLlamada = computed(() => {
      const valor = reunion.actividadCliente.value;
      return valor && valor !== "Sin información" ? valor : null;
    });

    const nombreProyectoLlamada = computed(() => {
      const valor = reunion.proyecto.value;
      return valor && valor !== "Sin información" ? valor : null;
    });
    const puedeContactar = computed(() => authStore.isAgent);

    // ---------- Modal de evidencia (audio / imagen / pdf) ----------
    type TipoEvidencia = 'imagen' | 'pdf' | 'audio' | 'video' | null;

    const modalEvidenciaVisible = ref(false);
    const evidenciaUrlActual = ref('');
    const tipoEvidenciaActual = ref<TipoEvidencia>(null);

    function inferirTipoEvidencia(item: HistorialItem): TipoEvidencia {
      if (!item.evidenciaUrl) return null;

      // Las llamadas siempre son audio, sin importar la extensión.
      if (item.tipo === 'llamada') return 'audio';

      const ext = item.evidenciaUrl.split('?')[0].split('.').pop()?.toLowerCase();
      if (!ext) return null;

      if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return 'imagen';
      if (ext === 'pdf') return 'pdf';
      if (['mp3', 'wav', 'ogg', 'm4a'].includes(ext)) return 'audio';
      if (['mp4', 'webm', 'mov'].includes(ext)) return 'video';
      return null;
    }

    function abrirEvidencia(item: HistorialItem) {
      if (!item.evidenciaUrl) return;

      const tipo = inferirTipoEvidencia(item);
      if (!tipo) return;

      evidenciaUrlActual.value = item.evidenciaUrl;
      tipoEvidenciaActual.value = tipo;
      modalEvidenciaVisible.value = true;
    }

    function cerrarEvidencia() {
      modalEvidenciaVisible.value = false;
      if (audioRef.value) {
        audioRef.value.pause();
      }
      audioPlaying.value = false;
      audioCurrentTime.value = 0;
      audioDuration.value = 0;
      tipoEvidenciaActual.value = null;
      evidenciaUrlActual.value = '';
    }

    // ---------- Reproductor de audio (para llamadas) ----------
    const audioRef = ref<HTMLAudioElement | null>(null);
    const audioPlaying = ref(false);
    const audioDuration = ref(0);
    const audioCurrentTime = ref(0);
    const audioRate = ref(1);

    function onAudioLoaded() {
      audioDuration.value = audioRef.value?.duration ?? 0;
    }

    function onAudioTimeUpdate() {
      audioCurrentTime.value = audioRef.value?.currentTime ?? 0;
    }

    function onAudioEnded() {
      audioPlaying.value = false;
    }

    function toggleAudioPlay() {
      if (!audioRef.value) return;
      if (audioPlaying.value) {
        audioRef.value.pause();
      } else {
        audioRef.value.play();
      }
      audioPlaying.value = !audioPlaying.value;
    }

    function seekAudio() {
      if (audioRef.value) {
        audioRef.value.currentTime = audioCurrentTime.value;
      }
    }

    function setAudioRate(rate: number) {
      audioRate.value = rate;
      if (audioRef.value) audioRef.value.playbackRate = rate;
    }

    function formatAudioTime(seconds: number): string {
      if (!seconds || isNaN(seconds)) return '0:00';
      const m = Math.floor(seconds / 60);
      const s = Math.floor(seconds % 60);
      return `${m}:${s.toString().padStart(2, '0')}`;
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

    }

    onUnmounted(() => {
      if (eventSource.value) {
        eventSource.value.close();
        eventSource.value = null;
      }
    });

    return {
      ...reunion,

      reprogramacion,
      abrirReprogramar,
      onConfirmarReprogramacion,

      desistimiento,
      onConfirmarDesistimiento,

      finalizarActividadState,
      marcarComoRealizada,

      modalReunionAbierto,
      abrirModalReunion,
      cerrarModalReunion,
      onReunionAgendada,
      modalFechaFinAbierto,
      idActividadActual,
      abrirModalFechaFin,
      cerrarModalFechaFin,
      onFechaFinGuardada,
      abrirModalWhatsapp,
      cerrarModalWhatsapp,
      modalWhatsappAbierto,
      onGuardarWhatsapp,
      puedeContactar,
      puedeMarcarRealizada,
      abrirModalEmail,
      cerrarModalEmail,
      modalEmailAbierto,
      onGuardarEmail,
      puedeCrearReunion,
      // Llamada
      modalLlamadaAbierto,
      abrirModalLlamada,
      cerrarModalLlamada,
      estadoLlamada,
      puedeNegociar,
      llamadaActiva,
      numeroDestino,
      duracionSegundos,
      cargandoTelefono,
      nombreClienteLlamada,
      nombreProyectoLlamada,

      pasandoNegociacion,
      errorPasarNegociacion,
      pasarANegociacion,
      modalAgendarLlamadaAbierto,   // 👈 nuevo
      abrirModalAgendarLlamada,     // 👈 nuevo
      cerrarModalAgendarLlamada,    // 👈 nuevo
      onLlamadaAgendada,            // 👈 nuevo
      paginaActualReuniones,
      totalPaginasReuniones,
      reunionesPaginadas,
      paginasVisiblesReuniones,
      irPaginaAnterior,
      irPaginaSiguiente,
      irAPagina,
      puedeInteractuar,
      modalEvidenciaVisible,
      micSilenciado,
      altavozSilenciado,
      toggleMicrophone,
      toggleSpeaker,
      remoteAudioRef,
      evidenciaUrlActual,
      tipoEvidenciaActual,
      abrirEvidencia,
      cerrarEvidencia,

      // Historial de mensajes
      nuevoMensaje,
      enviandoMensaje,
      historialMensajes,
      cargandoHistorialMensajes,
      mensajesPaginados,
      paginaMensajes,
      totalPaginasMensajes,
      enviarMensaje,
      irPaginaMensajesAnterior,
      irPaginaMensajesSiguiente,
      formatFechaHoraCompleta,
      audioRef,
      audioPlaying,
      audioDuration,
      audioCurrentTime,
      audioRate,
      onAudioLoaded,
      onAudioTimeUpdate,
      onAudioEnded,
      toggleAudioPlay,
      seekAudio,
      setAudioRate,
      formatAudioTime,

      claseEstado: claseEstadoExport,

    };
  },
});