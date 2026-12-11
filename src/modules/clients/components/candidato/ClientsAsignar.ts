import { computed, defineComponent, onMounted, reactive, ref } from "vue";
import Swal from "sweetalert2";

import {
  finalizarEtapaLeadAsignacion,
  obtenerDetalleLeadCliente,
  verificarLeadReasignado,
} from "../../actions/clientsAsignar.action";
import {
  actualizarLeadDniProyecto,
  cambiarProyectoPrincipal,
  listarProyectos,
  listarProyectosLead,
} from "../../actions/clients.action";
import type {
  IListarProyectoResponse,
  IProyectoLead,
} from "../../interfaces/clients.interface";

import { useAuthStore } from "@/modules/auth/stores/auth.store";
import type { IResumenBot } from "../../interfaces/clientsasignar.interface";

export default defineComponent({
  emits: ["etapa-finalizada", "lead-actualizado"],

  props: {
    idLead: {
      type: Number,
      required: true,
    },
  },

  setup(props, { emit }) {
    const lead = ref<any>(null);
    const loading = ref(false);
    const loadingContactar = ref(false);

    const authStore = useAuthStore();

    const puedeContactar = computed(() => authStore.isAgent);
    const estadoReasignacion = ref<{
      es_reasignado: boolean;
      id_asesor_anterior: number | null;
      nombre_asesor_anterior: string | null;
    } | null>(null);

    const loadingReasignacion = ref(false);

    const cargarEstadoReasignacion = async () => {
      try {
        loadingReasignacion.value = true;

        estadoReasignacion.value = await verificarLeadReasignado(
          props.idLead
        );
      } catch (error) {
        console.error("Error al verificar reasignación:", error);
        estadoReasignacion.value = null;
      } finally {
        loadingReasignacion.value = false;
      }
    };

    // =========================================================
    // PROYECTOS DEL LEAD (un lead puede tener varios)
    // =========================================================
    const proyectosLead = ref<IProyectoLead[]>([]);
    const cambiandoPrincipal = ref(false);

    const cargarProyectosLead = async () => {
      try {
        proyectosLead.value = await listarProyectosLead(props.idLead);
      } catch (error) {
        console.error("Error al listar proyectos del lead:", error);
        proyectosLead.value = [];
      }
    };


    // =========================================================
// RESUMEN DEL BOT
// =========================================================
const mostrarHistorial = ref(false);

const resumenes = computed<IResumenBot[]>(
  () => lead.value?.resumenes_bot ?? []
);

// El más reciente (si no hay lista, usa resumen_bot como respaldo)
const resumenActual = computed<IResumenBot | null>(() => {
  if (resumenes.value.length > 0) return resumenes.value[0];
  if (lead.value?.resumen_bot) {
    return { id: 0, resultado: null, resumen: lead.value.resumen_bot };
  }
  return null;
});

// Los anteriores, del más reciente al más antiguo
const historialResumenes = computed(() => resumenes.value.slice(1));

const estiloResultado = (resultado: string | null | undefined): string => {
  const r = (resultado ?? "").toLowerCase();

  if (r.includes("no interes") || r.includes("descart") || r.includes("rechaz"))
    return "bg-red-50 text-red-700 border-red-200";
  if (r.includes("interes") || r.includes("caliente") || r.includes("cita") || r.includes("exito"))
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (r.includes("tibio") || r.includes("seguimiento") || r.includes("pendiente"))
    return "bg-amber-50 text-amber-700 border-amber-200";

  return "bg-slate-50 text-slate-600 border-slate-200";
};
    // Texto del tooltip de cada proyecto: fuente y fecha en que preguntó
    const detalleProyecto = (p: IProyectoLead): string => {
      const partes: string[] = [];
      if (p.fuente) partes.push(`Fuente: ${p.fuente}`);
      if (p.fecha_creacion) partes.push(`Registrado: ${p.fecha_creacion}`);
      return partes.join(" · ");
    };

    const hacerPrincipal = async (proyecto: IProyectoLead) => {
      if (cambiandoPrincipal.value || proyecto.es_principal) return;

      if (!authStore.idEmploye) {
        Swal.fire({
          icon: "error",
          title: "Ocurrió un error",
          text: "No se encontró el usuario de sesión.",
          confirmButtonColor: "#dc2626",
        });
        return;
      }

      const result = await Swal.fire({
        title: "¿Cambiar proyecto principal?",
        text: `"${proyecto.proyecto}" pasará a ser el proyecto principal de este lead.`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Sí, cambiar",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#16a34a",
        cancelButtonColor: "#64748b",
        reverseButtons: true,
      });

      if (!result.isConfirmed) return;

      try {
        cambiandoPrincipal.value = true;

        const res = await cambiarProyectoPrincipal({
          id_lead: props.idLead,
          id_proyecto: proyecto.id_proyecto,
          usuario_modificacion: authStore.idEmploye,
        });

        await cargarInformacion();

        await Swal.fire({
          icon: "success",
          title: "Proyecto principal actualizado",
          text: res.mensaje,
          confirmButtonColor: "#16a34a",
          timer: 1800,
          timerProgressBar: true,
        });

        emit("lead-actualizado");
      } catch (error: any) {
        Swal.fire({
          icon: "error",
          title: "Ocurrió un error",
          text: error?.message ?? "No fue posible cambiar el proyecto principal.",
          confirmButtonColor: "#dc2626",
        });
      } finally {
        cambiandoPrincipal.value = false;
      }
    };

    // EDICIÓN DE DNI Y PROYECTO
    // =========================================================
    const editando = ref(false);
    const guardando = ref(false);
    const proyectos = ref<IListarProyectoResponse[]>([]);

    const form = reactive({
      dni: "",
      nombres: "",
      telefono: "",
      id_proyecto: "" as number | "",
    });
    // Ajusta aquí quién puede editar (ej: authStore.isAdmin || authStore.isDerivador)
    const puedeEditar = computed(() => !!authStore.idEmploye);

    const cargarProyectos = async () => {
      try {
        proyectos.value = await listarProyectos(1); // empresa fija = 1
      } catch (error) {
        console.error(error);
      }
    };
    const iniciarEdicion = () => {
      if (!lead.value) return;

      form.dni = lead.value.numero_documento ?? "";
      form.nombres = lead.value.nombres ?? "";
      form.telefono = lead.value.telefono ?? "";

      form.id_proyecto =
        lead.value.id_proyecto ??
        proyectos.value.find((p) => p.nombre === lead.value.proyecto)
          ?.id_proyecto ??
        "";

      editando.value = true;
    };

    const cancelarEdicion = () => {
      editando.value = false;
    };

    // Solo dígitos, máximo 10
    const onDniInput = (event: Event) => {
      const input = event.target as HTMLInputElement;
      form.dni = input.value.replace(/\D/g, "").slice(0, 10);
    };

    // =========================================================
    // FORMATO FECHA
    // Ejemplo: 13 de septiembre de 2026
    // =========================================================
    function formatFechaSimple(
      valor: string | null | undefined
    ): string {
      if (!valor) return "-";

      let anio: string | undefined;
      let mes: string | undefined;
      let dia: string | undefined;

      // Si viene como YYYY-MM-DD o YYYY-MM-DDTHH:mm:ss
      const matchISO = valor.match(
        /^(\d{4})-(\d{2})-(\d{2})/
      );

      if (matchISO) {
        [, anio, mes, dia] = matchISO;
      } else {
        // Si viene como DD/MM/YYYY
        const matchSlash = valor.match(
          /^(\d{1,2})\/(\d{1,2})\/(\d{4})/
        );

        if (matchSlash) {
          [, dia, mes, anio] = matchSlash;
        }
      }

      if (anio && mes && dia) {
        // Creamos la fecha sin permitir conversiones de zona horaria
        const fecha = new Date(
          Number(anio),
          Number(mes) - 1,
          Number(dia)
        );

        return fecha.toLocaleDateString("es-PE", {
          day: "numeric",
          month: "long",
          year: "numeric",
        });
      }

      return valor;
    }

    // =========================================================
    // FORMATO HORA
    // Ejemplo: 6:02 pm
    // =========================================================
    function formatHoraSimple(
      valor: string | null | undefined
    ): string {
      if (!valor) return "-";

      // HH:mm:ss o HH:mm
      const soloHoraMatch = valor.match(
        /^(\d{1,2}):(\d{2})(?::(\d{2}))?/
      );

      if (soloHoraMatch) {
        const horas = Number(soloHoraMatch[1]);
        const minutos = soloHoraMatch[2];

        const hora12 = horas % 12 || 12;
        const periodo = horas >= 12 ? "pm" : "am";

        return `${hora12}:${minutos} ${periodo}`;
      }

      // Si viene como timestamp completo
      const timestampMatch = valor.match(
        /[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?/
      );

      if (timestampMatch) {
        const horas = Number(timestampMatch[1]);
        const minutos = timestampMatch[2];

        const hora12 = horas % 12 || 12;
        const periodo = horas >= 12 ? "pm" : "am";

        return `${hora12}:${minutos} ${periodo}`;
      }

      return valor;
    }

    // =========================================================
    // FORMATO FECHA + HORA
    // Ejemplo:
    // 13 de septiembre de 2026 · 6:02 pm
    // =========================================================
    function formatFechaHoraCompleta(
      valor: string | null | undefined
    ): string {
      if (!valor) return "-";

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
        });

        const horaNumero = Number(horas);
        const hora12 = horaNumero % 12 || 12;
        const periodo = horaNumero >= 12 ? "pm" : "am";

        return `${fechaFormateada} · ${hora12}:${minutos} ${periodo}`;
      }

      return valor;
    }

    const cargarInformacion = async () => {
      try {
        loading.value = true;
        lead.value = await obtenerDetalleLeadCliente(props.idLead);

        await Promise.all([
          cargarEstadoReasignacion(),
          cargarProyectosLead(),
        ]);
      } catch (error) {
        console.error(error);
      } finally {
        loading.value = false;
      }
    };

    const guardarCambios = async () => {
      if (!lead.value || guardando.value) return;

      const dni = form.dni.trim();

      if (dni && !/^\d{8,10}$/.test(dni)) {
        Swal.fire({
          icon: "warning",
          title: "DNI inválido",
          text: "El DNI debe tener entre 8 y 10 dígitos.",
          confirmButtonColor: "#2d8c4a",
        });
        return;
      }

      if (!form.id_proyecto) {
        Swal.fire({
          icon: "warning",
          title: "Proyecto requerido",
          text: "Seleccione un proyecto.",
          confirmButtonColor: "#2d8c4a",
        });
        return;
      }

      try {
        guardando.value = true;

        await actualizarLeadDniProyecto({
          id_lead: props.idLead,
          dni_cliente: dni || null,
          nombres: form.nombres.trim() || null,
          telefono: form.telefono.trim() || null,
          id_proyecto: Number(form.id_proyecto),
          usuario_modificacion: authStore.idEmploye!,
        });

        await cargarInformacion();
        editando.value = false;

        await Swal.fire({
          icon: "success",
          title: "Datos actualizados",
          text: "Los cambios se guardaron correctamente.",
          confirmButtonColor: "#16a34a",
          timer: 1800,
          timerProgressBar: true,
        });

        emit("lead-actualizado");
      } catch (error: any) {
        Swal.fire({
          icon: "error",
          title: "Ocurrió un error",
          text: error?.message ?? "No fue posible actualizar los datos.",
          confirmButtonColor: "#dc2626",
        });
      } finally {
        guardando.value = false;
      }
    };

    const contactarLead = async () => {
      if (!lead.value) return;

      const result = await Swal.fire({
        title: "¿Contactar al cliente?",
        text: "Se marcará esta asignación como resuelta.",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Sí, resolver",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#16a34a",
        cancelButtonColor: "#64748b",
        reverseButtons: true,
      });

      if (!result.isConfirmed) return;

      try {
        loadingContactar.value = true;

        const response = await finalizarEtapaLeadAsignacion(
          lead.value.id_lead_etapa
        );

        if (response.finalizado) {
          await cargarInformacion();

          await Swal.fire({
            icon: "success",
            title: "¡Cliente contactado!",
            text: "La asignación fue actualizada correctamente.",
            confirmButtonColor: "#16a34a",
            timer: 2200,
            timerProgressBar: true,
          });

          emit("etapa-finalizada");
        }
      } catch (error: any) {
        Swal.fire({
          icon: "error",
          title: "Ocurrió un error",
          text:
            error?.message ??
            "No fue posible actualizar el estado del cliente.",
          confirmButtonColor: "#dc2626",
        });
      } finally {
        loadingContactar.value = false;
      }
    };

    onMounted(() => {
      cargarInformacion();
      cargarProyectos();
    });

    return {
      lead,
      loading,
      loadingContactar,
      contactarLead,
      puedeContactar,
      formatFechaSimple,
      formatHoraSimple,
      formatFechaHoraCompleta,

      estadoReasignacion,
      loadingReasignacion,
      cargarEstadoReasignacion,
      authStore,

      // proyectos del lead
      proyectosLead,
      cambiandoPrincipal,
      detalleProyecto,
      hacerPrincipal,
      // resumen bot
mostrarHistorial,
resumenActual,
historialResumenes,
estiloResultado,

      // edición
      editando,
      guardando,
      proyectos,
      form,
      puedeEditar,
      iniciarEdicion,
      cancelarEdicion,
      onDniInput,
      guardarCambios,
    };
  },
});