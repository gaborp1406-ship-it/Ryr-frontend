import { computed, defineComponent, onMounted, onUnmounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useToast } from 'vue-toastification';
import type {
  IClientePotencial,
  IListarAsesoresResponse,
  IListarAsesoresActivosResponse,
  IListarEtapasResponse,
  IListarOpcionesResponse,
  IListarProyectoResponse,
} from '../interfaces/clients.interface';
import {
  exportarClientesPotenciales,
  listarAsesores,
  listarAsesoresActivos,
  listarClientesPotenciales,
  listarEtapas,
  listarOpciones,
  listarProyectos,
  reasignarLead,
} from '../actions/clients.action';
import { useAuthStore } from '@/modules/auth/stores/auth.store';
import { eventBus } from '@/modules/common/utils/eventBus';
import FiltroSelect from '@/modules/common/components/FiltroSelect.vue';

export default defineComponent({
  components: { FiltroSelect },

  setup() {
    const toast = useToast();
    const router = useRouter();
    const route = useRoute();
    const authStore = useAuthStore();
    const cargando = ref(true);
    const clientes = ref<IClientePotencial[]>([]);
    const search = ref('');
    const asesores = ref<IListarAsesoresResponse[]>([]);
    const proyectos = ref<IListarProyectoResponse[]>([]);
    const opcionesFuente = ref<IListarOpcionesResponse[]>([]);
    const etapas = ref<IListarEtapasResponse[]>([]);

    // Filtros: ahora guardan solo el id (undefined = todos)
    const filtroAsesor = ref<number | undefined>(undefined);
    const filtroProyecto = ref<number | undefined>(undefined);
    const filtroFuente = ref<number | undefined>(undefined);
    const filtroEtapa = ref<number | undefined>(undefined);
    const filtroFechaInicio = ref('');
    const filtroFechaFin = ref('');

    // La fase ya NO es un filtro "opcional": siempre hay una activa (1 o 2).
    // Arranca en Fase 1 al entrar a la vista.
    const filtroFase = ref<number>(1);

    // Ids de filas que se están "yendo" (para animar antes de quitarlas)
    const idsSaliendo = ref<Set<number>>(new Set());

    const onCambioFecha = () => {
      if (
        filtroFechaInicio.value &&
        filtroFechaFin.value &&
        filtroFechaInicio.value > filtroFechaFin.value
      ) {
        toast.warning('La fecha inicio no puede ser mayor a la fecha fin.');
        return;
      }
      cargarClientes();
    };

    // Carga las etapas de la fase activa
    const cargarEtapas = async () => {
      try {
        etapas.value = await listarEtapas(filtroFase.value);
      } catch (error: any) {
        toast.error(error.message);
      }
    };

    // Al cambiar de fase, la etapa elegida ya no aplica: se limpia y se recargan las etapas.
    const seleccionarFase = async (fase: number) => {
      if (filtroFase.value === fase) return;
      filtroFase.value = fase;

      filtroEtapa.value = undefined;
      await cargarEtapas();

      cargarClientes();
    };

    // =========================================================
    // OPCIONES PARA <FiltroSelect>
    // =========================================================
    const opcionesAsesorCombo = computed(() =>
      asesores.value.map((a) => ({ value: a.id_asesor, label: a.nombre }))
    );

    const opcionesProyectoCombo = computed(() =>
      proyectos.value.map((p) => ({ value: p.id_proyecto, label: p.nombre }))
    );

    const opcionesFuenteCombo = computed(() =>
      opcionesFuente.value.map((f) => ({ value: f.id, label: f.nombre }))
    );

    const opcionesEtapaCombo = computed(() =>
      etapas.value.map((e) => ({ value: e.id, label: e.nombre }))
    );

    // Se llama cuando cualquier <FiltroSelect> cambia (ignora el valor recibido)
    const onCambioFiltro = () => {
      cargarClientes();
    };

    // El template todavía puede llamarlo en los @click del contenedor: ya no hace falta
    const abiertoFecha = ref(false);
    const cerrarCombos = () => {
      abiertoFecha.value = false;
    };

    // =========================================================
    // PAGINACIÓN (del lado del servidor)
    // =========================================================
    const itemsPorPagina = 10;
    const paginaActual = ref(1);
    const totalRegistros = ref(0);

    const totalPaginas = computed(() =>
      Math.max(1, Math.ceil(totalRegistros.value / itemsPorPagina))
    );

    // Ya viene paginado desde el backend; se deja el alias para no tocar el template
    const clientesPaginados = computed(() => clientes.value);

    // Para el texto "Mostrando X–Y de N"
    const rangoDesde = computed(() =>
      totalRegistros.value === 0 ? 0 : (paginaActual.value - 1) * itemsPorPagina + 1
    );
    const rangoHasta = computed(() =>
      Math.min(paginaActual.value * itemsPorPagina, totalRegistros.value)
    );

    const verEmbudo = (idLead: number) =>
      router.push({ name: 'client-funnel', params: { id: idLead } });

    const paginasVisibles = computed(() => {
      const total = totalPaginas.value;
      const actual = paginaActual.value;
      const paginas: (number | string)[] = [];

      if (total <= 5) {
        for (let i = 1; i <= total; i++) paginas.push(i);
        return paginas;
      }

      paginas.push(1);
      if (actual > 3) paginas.push('...');

      const inicioRango = Math.max(2, actual - 1);
      const finRango = Math.min(total - 1, actual + 1);

      for (let i = inicioRango; i <= finRango; i++) paginas.push(i);

      if (actual < total - 2) paginas.push('...');
      paginas.push(total);

      return paginas;
    });

    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    let ultimaPeticion = 0; // evita que una respuesta vieja pise a una más nueva

    // silencioso  : sin skeleton ni toasts de error
    // resetPagina : vuelve a la página 1 (filtros). En cambio de página y refresco silencioso es false.
    const cargarClientes = async (
      silencioso = false,
      resetPagina = !silencioso
    ): Promise<void> => {
      const idPeticion = ++ultimaPeticion;

      if (resetPagina) paginaActual.value = 1;
      if (!silencioso) cargando.value = true;

      try {
        const { items, paginacion } = await listarClientesPotenciales({
          busqueda: search.value.trim() || undefined,
          fecha_inicio: filtroFechaInicio.value || undefined,
          fecha_fin: filtroFechaFin.value || undefined,
          id_asesor: filtroAsesor.value ?? null,
          id_proyecto: filtroProyecto.value ?? null,
          id_fuente: filtroFuente.value ?? null,
          id_fase: filtroFase.value,
          id_etapa: filtroEtapa.value ?? null,
          limit: itemsPorPagina,
          offset: (paginaActual.value - 1) * itemsPorPagina,
        });

        if (idPeticion !== ultimaPeticion) return; // llegó una petición más nueva

        // Si la página quedó vacía (ej: se reasignó el último lead de la última página),
        // retrocede una página y vuelve a consultar.
        if (items.length === 0 && paginacion.total > 0 && paginaActual.value > 1) {
          paginaActual.value--;
          return cargarClientes(silencioso, false);
        }

        clientes.value = items;
        totalRegistros.value = paginacion.total;
      } catch (error: any) {
        if (!silencioso) toast.error(error.message);
      } finally {
        if (!silencioso && idPeticion === ultimaPeticion) cargando.value = false;
      }
    };

    const irAPagina = (pagina: number | string) => {
      if (typeof pagina !== 'number' || pagina === paginaActual.value) return;
      paginaActual.value = pagina;
      cargarClientes(false, false);
    };

    const irPaginaAnterior = () => {
      if (paginaActual.value > 1) {
        paginaActual.value--;
        cargarClientes(false, false);
      }
    };

    const irPaginaSiguiente = () => {
      if (paginaActual.value < totalPaginas.value) {
        paginaActual.value++;
        cargarClientes(false, false);
      }
    };

    const onBuscarTexto = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        cargarClientes();
      }, 350);
    };

    const limpiarFiltros = () => {
      search.value = '';

      if (!authStore.isAgent) {
        filtroAsesor.value = undefined;
      }

      filtroProyecto.value = undefined;
      filtroFuente.value = undefined;
      filtroEtapa.value = undefined;
      // OJO: filtroFase se deja intacto a propósito, "Limpiar filtros"
      // no debe quitar la fase activa (Fase 1 / Fase 2).

      filtroFechaInicio.value = '';
      filtroFechaFin.value = '';

      cargarClientes();
    };

    const hayFiltrosActivos = computed(
      () =>
        !!search.value ||
        (!authStore.isAgent && !!filtroAsesor.value) ||
        !!filtroProyecto.value ||
        !!filtroFuente.value ||
        !!filtroEtapa.value ||
        !!filtroFechaInicio.value ||
        !!filtroFechaFin.value
      // filtroFase NO cuenta como "filtro activo": siempre hay uno seleccionado.
    );

    const verLead = (idLead: number) => {
      router.push({
        name: 'client-details',
        params: { id: idLead },
      });
    };

    // =========================================================
    // EXPORTAR EXCEL
    // =========================================================
    const mostrarModalExportar = ref(false);
    const exportando = ref(false);

    // Etapas de ambas fases (Candidato y Oportunidad) para el modal de exportar
    const etapasExportar = ref<IListarEtapasResponse[]>([]);
    const cargandoEtapasExportar = ref(false);

    const formExportar = reactive({
      id_asesor: undefined as number | undefined,
      fecha_inicio: '',
      fecha_fin: '',
      etapas: [] as number[], // vacío = todas
    });
    const cargarEtapasExportar = async () => {
      if (etapasExportar.value.length) return; // ya cargadas
      cargandoEtapasExportar.value = true;
      try {
        const [fase1, fase2] = await Promise.all([listarEtapas(1), listarEtapas(2)]);
        const mapa = new Map<number, IListarEtapasResponse>();
        [...fase1, ...fase2].forEach((e) => mapa.set(e.id, e));
        etapasExportar.value = [...mapa.values()].sort((a, b) => a.id - b.id);
      } catch (error: any) {
        toast.error(error.message);
      } finally {
        cargandoEtapasExportar.value = false;
      }
    };

    const toggleEtapaExportar = (id: number) => {
      const i = formExportar.etapas.indexOf(id);
      if (i >= 0) formExportar.etapas.splice(i, 1);
      else formExportar.etapas.push(id);
    };

    const seleccionarTodasEtapas = () => {
      formExportar.etapas = etapasExportar.value.map((e) => e.id);
    };

    const limpiarEtapasExportar = () => {
      formExportar.etapas = [];
    };
    const abrirExportar = () => {
      formExportar.id_asesor = undefined;
      formExportar.fecha_inicio = '';
      formExportar.fecha_fin = '';
      formExportar.etapas = [];
      mostrarModalExportar.value = true;
      cargarEtapasExportar();
    };

    const cerrarExportar = () => {
      if (exportando.value) return;
      mostrarModalExportar.value = false;
    };

    const confirmarExportar = async () => {
      if (exportando.value) return;

      if (
        formExportar.fecha_inicio &&
        formExportar.fecha_fin &&
        formExportar.fecha_inicio > formExportar.fecha_fin
      ) {
        toast.warning('La fecha inicio no puede ser mayor a la fecha fin.');
        return;
      }

      // Si es asesor, siempre se exporta SOLO lo suyo
      let idAsesor: number | undefined;
      if (authStore.isAgent) {
        if (!authStore.idEmploye) {
          toast.error('No se encontró el usuario de sesión');
          return;
        }
        idAsesor = authStore.idEmploye;
      } else {
        idAsesor = formExportar.id_asesor ? Number(formExportar.id_asesor) : undefined;
      }

      exportando.value = true;

      try {
        await exportarClientesPotenciales({
          fechaInicio: formExportar.fecha_inicio || undefined,
          fechaFin: formExportar.fecha_fin || undefined,
          idAsesor,
          etapas: formExportar.etapas.length ? [...formExportar.etapas] : undefined,
        });

        toast.success('Excel generado correctamente.');
        mostrarModalExportar.value = false;
      } catch (error: any) {
        toast.error(error.message);
      } finally {
        exportando.value = false;
      }
    };

    // =========================================================
    // ÚLTIMA INTERACCIÓN
    // =========================================================
    const formatUltimaInteraccion = (valor: string | null | undefined): string => {
      if (!valor) return 'Sin contacto';
      const m = valor.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})/);
      return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : valor;
    };

    const etiquetaDias = (dias: number | null | undefined): string => {
      if (dias == null) return 'Aún no hay interacciones';
      if (dias <= 0) return 'Hoy';
      return dias === 1 ? 'Hace 1 día' : `Hace ${dias} días`;
    };

    // Hoy = verde · 1 a 4 días = amarillo · 5 o más = rojo
    const claseDot = (dias: number | null | undefined): string => {
      if (dias == null) return 'bg-slate-300';
      if (dias <= 0) return 'bg-emerald-500';
      if (dias <= 4) return 'bg-amber-400';
      return 'bg-red-500';
    };

    // Tipo de la última interacción: whatsapp / correo / llamada
    const etiquetaTipo = (tipo: string | null | undefined): string => {
      switch (tipo) {
        case 'whatsapp':
          return 'WhatsApp';
        case 'correo':
          return 'Correo';
        case 'llamada':
          return 'Llamada';
        default:
          return '';
      }
    };

    const claseTipo = (tipo: string | null | undefined): string => {
      switch (tipo) {
        case 'whatsapp':
          return 'bg-emerald-50 text-emerald-700 border-emerald-100';
        case 'correo':
          return 'bg-indigo-50 text-indigo-700 border-indigo-100';
        case 'llamada':
          return 'bg-amber-50 text-amber-700 border-amber-100';
        default:
          return 'bg-slate-50 text-slate-500 border-slate-100';
      }
    };

    // =========================================================
    // REASIGNACIÓN (solo leads en etapa 1 = Asignación)
    // =========================================================
    const ETAPA_ASIGNACION = 1;

    const mostrarModalReasignar = ref(false);
    const reasignando = ref(false);
    const leadSeleccionado = ref<IClientePotencial | null>(null);

    // Asesores activos (solo para el modal de reasignación)
    const asesoresActivos = ref<IListarAsesoresActivosResponse[]>([]);
    const cargandoActivos = ref(false);

    const motivos = [
      { value: 'SIN_RESPUESTA', label: 'El asesor no respondió' },
      { value: 'CARGA_TRABAJO', label: 'Carga de trabajo' },
      { value: 'MANUAL', label: 'Otro motivo' },
    ];

    const formReasignar = reactive({
      id_asesor: undefined as number | undefined,
      motivo: 'SIN_RESPUESTA',
      observacion: '',
    });

    // Solo admin / derivador / jefe de ventas pueden reasignar
    const puedeReasignar = computed(
      () => authStore.isAdmin || authStore.isDerivador || authStore.isJefeVentas
    );

    const mostrarBotonReasignar = (cliente: IClientePotencial) =>
      puedeReasignar.value && cliente.id_etapa === ETAPA_ASIGNACION;

    // Solo asesores ACTIVOS, sin el asesor actual del lead
    const asesoresDisponibles = computed(() =>
      asesoresActivos.value.filter(
        (a) => a.id_trabajador !== leadSeleccionado.value?.id_asesor
      )
    );

    // Opciones para el <FiltroSelect> del modal de reasignación
    const opcionesAsesorReasignar = computed(() =>
      asesoresDisponibles.value.map((a) => ({
        value: a.id_trabajador,
        label: a.nombre,
      }))
    );

    // Se consulta cada vez que se abre el modal, porque el estado de los asesores cambia
    const cargarAsesoresActivos = async () => {
      cargandoActivos.value = true;
      try {
        asesoresActivos.value = await listarAsesoresActivos();
      } catch (error: any) {
        asesoresActivos.value = [];
        toast.error(error.message);
      } finally {
        cargandoActivos.value = false;
      }
    };

    const abrirReasignar = (cliente: IClientePotencial) => {
      leadSeleccionado.value = cliente;
      formReasignar.id_asesor = undefined;
      formReasignar.motivo = 'SIN_RESPUESTA';
      formReasignar.observacion = '';
      mostrarModalReasignar.value = true;
      cargarAsesoresActivos();
    };

    const cerrarReasignar = () => {
      if (reasignando.value) return;
      mostrarModalReasignar.value = false;
      leadSeleccionado.value = null;
    };

    const confirmarReasignacion = async () => {
      if (reasignando.value || !leadSeleccionado.value) return;

      if (!formReasignar.id_asesor) {
        toast.warning('Seleccione el nuevo asesor.');
        return;
      }

      if (!authStore.idEmploye) {
        toast.error('No se encontró el usuario de sesión');
        return;
      }

      reasignando.value = true;

      try {
        const res = await reasignarLead({
          id_lead: leadSeleccionado.value.id_lead,
          id_asesor_nuevo: Number(formReasignar.id_asesor),
          usuario_modificacion: authStore.idEmploye,
          motivo: formReasignar.motivo,
          observacion: formReasignar.observacion.trim() || undefined,
        });

        toast.success(res.mensaje || 'Lead reasignado correctamente.');
        mostrarModalReasignar.value = false;
        leadSeleccionado.value = null;
        await cargarClientes(true);
      } catch (error: any) {
        toast.error(error.message);
      } finally {
        reasignando.value = false;
      }
    };

    // =========================================================
    // TIEMPO REAL
    // =========================================================

    // Quita la fila con animación y luego refresca en silencio
    // para rellenar la página y recalcular el total desde el servidor
    const quitarLeadConEfecto = (idLead: number) => {
      idsSaliendo.value = new Set(idsSaliendo.value).add(idLead);

      setTimeout(() => {
        clientes.value = clientes.value.filter((c) => c.id_lead !== idLead);

        const nuevo = new Set(idsSaliendo.value);
        nuevo.delete(idLead);
        idsSaliendo.value = nuevo;

        cargarClientes(true);
      }, 400);
    };

    // Le quitaron un lead a este asesor
    const onLeadPerdido = (payload: { id_lead: number }) => {
      const existe = clientes.value.some((c) => c.id_lead === payload.id_lead);
      if (!existe) return;

      // Silencioso: sin toast ni sonido, la fila solo se desliza y desaparece
      quitarLeadConEfecto(payload.id_lead);
    };

    const refrescarPorNotificacion = () => {
      cargarClientes(true);
    };

    onMounted(async () => {
      eventBus.on('refrescar-leads', refrescarPorNotificacion);
      eventBus.on('lead-lost', onLeadPerdido);

      const faseQuery = Number(route.query.fase);
      if (faseQuery === 1 || faseQuery === 2) {
        filtroFase.value = faseQuery;
      }

      try {
        const [opciones, proyectosData, asesoresData] = await Promise.all([
          listarOpciones(1),
          listarProyectos(1),
          listarAsesores(),
        ]);

        opcionesFuente.value = opciones;
        proyectos.value = proyectosData;
        asesores.value = asesoresData;

        if (authStore.isAgent) {
          const idPropio = authStore.idEmploye ?? null;
          const propio = asesores.value.find((a) => a.id_asesor === idPropio);
          filtroAsesor.value = propio?.id_asesor;
        }

        await cargarEtapas();

        // filtroFase ya arranca en 1 por defecto (ver ref arriba).
        await cargarClientes();
      } catch (error: any) {
        toast.error(error.message);
      }
    });

    onUnmounted(() => {
      eventBus.off('refrescar-leads', refrescarPorNotificacion);
      eventBus.off('lead-lost', onLeadPerdido);
      if (debounceTimer) clearTimeout(debounceTimer);
    });

    return {
      authStore,
      cargando,
      clientes,
      search,
      onBuscarTexto,
      filtroFechaInicio,
      filtroFechaFin,
      onCambioFecha,
      abiertoFecha,
      cerrarCombos,

      // filtros
      filtroAsesor,
      filtroProyecto,
      filtroFuente,
      filtroEtapa,
      opcionesAsesorCombo,
      opcionesProyectoCombo,
      opcionesFuenteCombo,
      opcionesEtapaCombo,
      onCambioFiltro,
      limpiarFiltros,
      hayFiltrosActivos,
      verLead,
      filtroFase,
      seleccionarFase,

      // paginación
      clientesPaginados,
      paginaActual,
      totalPaginas,
      totalRegistros,
      rangoDesde,
      rangoHasta,
      paginasVisibles,
      irAPagina,
      irPaginaAnterior,
      irPaginaSiguiente,
etapasExportar,
cargandoEtapasExportar,
toggleEtapaExportar,
seleccionarTodasEtapas,
limpiarEtapasExportar,
      // exportar excel
      mostrarModalExportar,
      exportando,
      verEmbudo,
      formExportar,
      abrirExportar,
      cerrarExportar,
      confirmarExportar,

      // última interacción
      formatUltimaInteraccion,
      etiquetaDias,
      claseDot,
      etiquetaTipo,
      claseTipo,

      // tiempo real
      idsSaliendo,

      // reasignación
      mostrarModalReasignar,
      reasignando,
      leadSeleccionado,
      motivos,
      formReasignar,
      asesoresDisponibles,
      opcionesAsesorReasignar,
      cargandoActivos,
      mostrarBotonReasignar,
      abrirReasignar,
      cerrarReasignar,
      confirmarReasignacion,
    };
  },
});