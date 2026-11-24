import {
  computed,
  defineComponent,
  onMounted,
  ref,
  watch,
} from 'vue';

import DashboardComercial from './DashboardComercial.vue';
import DashboardContactabilidad from './DashboardContactabilidad.vue';
import DashboardCierre from './DashboardCierre.vue';
// ✨ NUEVO
import DashboardAnalistaIA from './DashboardAnalistaIA.vue';

import {
  contarActividadesDashboard,
  contarDesistimientosDashboard,
  contarLeadsAtendidosDashboard,
  contarLeadsPorEtapa,
  contarLeadsPorFase,
  contarTotalLeads,

  contarTotalDesistimientos,
} from '../actions/home.actions';
import { obtenerLeadsContactadosAsesorDashboard } from '../actions/dashboardContabilidad.js';
import { useAuthStore } from '@/modules/auth/stores/auth.store.js';
import { obtenerLeadsPorProyectoDashboard, obtenerLeadsReasignadosDashboard } from '../actions/dashboardContabilidad';
import { contarLeadsCierreDashboard } from '../actions/dashboardComercial.js';


type DashboardTab =
  | 'general'
  | 'comercial'
  | 'contactabilidad'
  | 'cierres';

interface Kpi {
  label: string;
  value: string;
  trend: number;
  description: string;
  icon: 'users' | 'target' | 'calendar' | 'check' | 'x' | 'flag';
  colorClass: string;
}

interface LeadEtapa {
  id_etapa: number;
  etapa: string;
  cantidad: number;
}

interface ActividadDashboard {
  fecha: string;
  dia_semana: string;
  id_tipo_actividad: number;
  tipo_actividad: string;
  estado: number;
  estado_nombre: string;
  cantidad: number | string;
}

interface Desistimiento {
  id_etapa: number;
  etapa: string;
  motivo: number;
  motivo_nombre: string;
  cantidad: number;
}

interface LeadAtendido {
  tipo: number;
  estado: string;
  cantidad: number;
}

interface AsesorOpcion {
  id_asesor: number;
  asesor: string;
}

interface LeadProyecto {
  id_proyecto: number;
  proyecto: string;
  cantidad_leads: number | string;
}

// Fila que devuelve obtenerLeadsReasignadosDashboard (una por asesor)
interface LeadsReasignadosAsesor {
  id_asesor: number;
  asesor: string;
  total_reasignaciones_recibidas: number | string;
  total_reasignaciones_realizadas: number | string;
  total_general: number | string;
}

type ActividadGraficoKey =
  | 'visitas_pendientes'
  | 'videollamadas_pendientes'
  | 'visitas_realizadas'
  | 'videollamadas_realizadas';

export interface ActividadGrafico {
  key: ActividadGraficoKey;
  titulo: string;
  subtitulo: string;
  tipo: number;
  estado: number;
  color: string;
  colorIcono: string;
}

export interface DesistimientoPieItem {
  id: string;
  nombre: string;
  cantidad: number;
  porcentaje: number;
  color: string;
}

export default defineComponent({
  name: 'DashboardAllView',

  components: {
    DashboardComercial,
    DashboardContactabilidad,
    DashboardCierre,
    // ✨ NUEVO
    DashboardAnalistaIA,
  },

  setup() {
    // =========================================================
    // AUTH STORE
    // =========================================================
    const authStore = useAuthStore();
    const esAgent = computed(() => authStore.isAgent);
    const esDerivador = computed(() => authStore.isDerivador);
    const idEmpleadoDelAgent = computed(() => authStore.idEmploye);

    const activeTab = ref<DashboardTab>('general');

    // ✨ NUEVO: panel del analista IA (abierto/cerrado)
    const iaAbierta = ref(false);

    const todasLasTabs = [
      { id: 'general' as DashboardTab, label: 'General' },
      { id: 'comercial' as DashboardTab, label: 'Comercial' },
      { id: 'contactabilidad' as DashboardTab, label: 'Contactabilidad' },
      { id: 'cierres' as DashboardTab, label: 'Proyección de Cierre' },
    ];

    // Si es derivador, solo ve la pestaña General
    const tabs = computed(() =>
      esDerivador.value
        ? todasLasTabs.filter((tab) => tab.id === 'general')
        : todasLasTabs,
    );

    // Evita quedar en una pestaña oculta si el rol se resuelve después de montar
    watch(
      esDerivador,
      (valor) => {
        if (valor) activeTab.value = 'general';
      },
      { immediate: true },
    );

    const titulosPorTab: Record<DashboardTab, string> = {
      general: 'Resumen general',
      comercial: 'Dashboard Comercial',
      contactabilidad: 'Dashboard de Contactabilidad',
      cierres: 'Dashboard de Cierres',
    };

    const tituloActivo = computed(
      () => titulosPorTab[activeTab.value],
    );

    // =========================================================
    // FILTRO DE FECHAS
    // =========================================================

    const fechaInicio = ref<string>('');
    const fechaFin = ref<string>('');

    // =========================================================
    // FILTRO DE ASESOR
    // =========================================================

    // Se guarda como string porque así lo maneja el <select v-model>
    const idAsesor = ref<string>('');

    const asesores = ref<AsesorOpcion[]>([]);

    const cargandoAsesores = ref(false);

    // Valor numérico (o null) listo para pasar a las APIs / props
    const idAsesorNumerico = computed<number | null>(() => {
      if (!idAsesor.value) {
        return null;
      }

      const valor = Number(idAsesor.value);

      return Number.isInteger(valor) ? valor : null;
    });

    const cargarAsesores = async () => {
      try {
        cargandoAsesores.value = true;

        const response =
          await obtenerLeadsContactadosAsesorDashboard();

        const lista = Array.isArray(response)
          ? response
          : [];

        asesores.value = lista
          .filter(
            (x: any) =>
              x?.id_asesor !== undefined &&
              x?.id_asesor !== null,
          )
          .map((x: any) => ({
            id_asesor: Number(x.id_asesor),
            asesor: String(x.asesor ?? `Asesor ${x.id_asesor}`),
          }))
          .sort((a: AsesorOpcion, b: AsesorOpcion) =>
            a.asesor.localeCompare(b.asesor),
          );
      } catch (error) {
        console.error(
          'Error al cargar la lista de asesores:',
          error,
        );
      } finally {
        cargandoAsesores.value = false;
      }
    };

    // =========================================================
    // ESTADOS
    // =========================================================

    const cargando = ref(true);
    const totalLeads = ref(0);

    // ✅ NUEVOS: contadores que vienen de las 2 APIs nuevas
    const totalDesistidos = ref(0);
    const totalCierresApi = ref(0);

    // Soporta { cantidad }, [{ cantidad }] o cualquier fila con un valor numérico
    const extraerCantidad = (resp: any): number => {
      const fila = Array.isArray(resp) ? resp[0] : resp;
      if (!fila) return 0;
      if (fila.cantidad !== undefined) return Number(fila.cantidad) || 0;
      const primerValor = Object.values(fila)[0];
      return Number(primerValor) || 0;
    };

    const leadsPorEtapa = ref<LeadEtapa[]>([]);

    const actividades = ref<ActividadDashboard[]>([]);

    const leadsAtendidos = ref<LeadAtendido[]>([]);

    const desistimientos = ref<Desistimiento[]>([]);

    const leadsPorProyecto = ref<LeadProyecto[]>([]);

    // Ahora es una lista: una fila por asesor
    const leadsReasignados = ref<LeadsReasignadosAsesor[]>([]);

    // =========================================================
    // KPIs
    // =========================================================

    const totalCandidatos = computed(() => { return leadsPorEtapa.value.filter((x) => [1, 2, 4].includes(Number(x.id_etapa))).reduce((total, x) => total + Number(x.cantidad || 0), 0,); });

    const totalOportunidades = computed(() => { return leadsPorEtapa.value.filter((x) => [5, 6].includes(Number(x.id_etapa))).reduce((total, x) => total + Number(x.cantidad || 0), 0,); });

    const kpis = computed<Kpi[]>(() => [
      {
        label: 'Candidatos',
        value: totalCandidatos.value.toString(),
        trend: 0,
        description: 'Leads de primera fase',
        icon: 'users',
        colorClass: 'kpi-green',
      },
      {
        label: 'Oportunidades',
        value: totalOportunidades.value.toString(),
        trend: 0,
        description: 'Leads de segunda fase',
        icon: 'target',
        colorClass: 'kpi-black',
      },
      // ✅ NUEVO
      {
        label: 'Desistidos',
        value: totalDesistidos.value.toString(),
        trend: 0,
        description: 'Total de desistimientos',
        icon: 'x',
        colorClass: 'kpi-red',
      },
      // ✅ NUEVO
      {
        label: 'Cierres',
        value: totalCierresApi.value.toString(),
        trend: 0,
        description: 'Leads en cierre',
        icon: 'flag',
        colorClass: 'kpi-teal',
      },
      {
        label: 'Total leads',
        value: totalLeads.value.toString(),
        trend: 0,
        description: 'Total de leads registrados',
        icon: 'users',
        colorClass: 'kpi-orange',
      },
    ]);

    // =========================================================
    // LEADS POR ETAPA
    // =========================================================
    const nombresEtapas: Record<number, string> = {
      1: 'Asignación',
      2: 'Contacto',
      4: 'Agendar reunión',
      5: 'Atención',
      6: 'Negociación',
      7: 'Cierre',
    };

    const coloresEtapas: Record<number, string> = {
      1: '#2d8c4a',
      2: '#3f91c9',
      4: '#f4c542',
      5: '#f39c35',
      6: '#8e7cc3',
      7: '#42a5a5',
    };

    const etapasOrdenadas = computed(() => {
      // Orden visual por filas: izquierda, derecha
      const idsEtapas = [1, 5, 2, 6, 4, 7];

      return idsEtapas.map((id) => {
        const encontrada = leadsPorEtapa.value.find(
          (x) => Number(x.id_etapa) === id,
        );

        return {
          id_etapa: id,
          etapa: nombresEtapas[id],
          cantidad: Number(encontrada?.cantidad || 0),
        };
      });
    });

    const leadsPorEtapaVista = computed(() => {
      return etapasOrdenadas.value.map((etapa) => ({
        id: etapa.id_etapa,
        nombre: etapa.etapa,
        valor: etapa.cantidad,
        color:
          coloresEtapas[etapa.id_etapa],
      }));
    });

    const getPorcentajeEtapa = (
      valor: number,
    ) => {
      const maximo = Math.max(
        ...etapasOrdenadas.value.map(
          (etapa) => etapa.cantidad,
        ),
        0,
      );

      if (!maximo) return 0;

      return (valor / maximo) * 100;
    };

    // =========================================================
    // CANDIDATOS ATENDIDOS / SIN ATENDER
    // =========================================================

const candidatos = computed(() => {
  const buscar = (tipo: number) =>
    Number(
      leadsAtendidos.value.find((x) => Number(x.tipo) === tipo)?.cantidad || 0,
    );

  return {
    atendidos: buscar(2),
    sinAtender: buscar(1),
    desistioSinContacto: buscar(3), // ✅ NUEVO
  };
});

const candidatosMaximo = computed(() =>
  Math.max(
    candidatos.value.atendidos,
    candidatos.value.sinAtender,
    candidatos.value.desistioSinContacto, // ✅ NUEVO
    0,
  ),
);

    const getPorcentajeCandidatos = (
      valor: number,
    ) => {
      if (!candidatosMaximo.value) return 0;

      return Math.min(
        (valor /
          candidatosMaximo.value) *
        100,
        100,
      );
    };

    const candidatosEscala = computed(() => {
      const max = candidatosMaximo.value;

      if (!max) {
        return [0];
      }

      const step = Math.ceil(max / 5);

      const marcas: number[] = [];

      for (
        let v = 0;
        v < max;
        v += step
      ) {
        marcas.push(v);
      }

      if (!marcas.includes(max)) {
        marcas.push(max);
      }

      return marcas;
    });

    // =========================================================
    // ACTIVIDADES
    // =========================================================

    const actividadesGraficos = computed<ActividadGrafico[]>(() => [
      {
        key: 'visitas_pendientes',
        titulo: 'Visitas Agendadas',
        subtitulo: 'Semana Actual',
        tipo: 12,
        estado: 13,
        color: '#2876c7',
        colorIcono: '#2876c7',
      },
      {
        key: 'videollamadas_pendientes',
        titulo: 'Videollamadas Agendadas',
        subtitulo: 'Semana Actual',
        tipo: 11,
        estado: 13,
        color: '#2876c7',
        colorIcono: '#2876c7',
      },
      {
        key: 'visitas_realizadas',
        titulo: 'Visitas Realizadas',
        subtitulo: 'Semana Actual',
        tipo: 12,
        estado: 14,
        color: '#2d9b59',
        colorIcono: '#2d9b59',
      },
      {
        key: 'videollamadas_realizadas',
        titulo: 'Videollamadas Realizadas',
        subtitulo: 'Semana Actual',
        tipo: 11,
        estado: 14,
        color: '#2d9b59',
        colorIcono: '#2d9b59',
      },
    ]);

    const obtenerDatosActividad = (
      tipo: number,
      estado: number,
    ) => {
      const ordenDias: Record<string, number> = {
        Lunes: 1,
        Martes: 2,
        Miércoles: 3,
        Jueves: 4,
        Viernes: 5,
        Sábado: 6,
        Domingo: 7,
      };

      return actividades.value
        .filter(
          (x) =>
            Number(x.id_tipo_actividad) === tipo &&
            Number(x.estado) === estado,
        )
        .sort(
          (a, b) =>
            (ordenDias[a.dia_semana] || 99) -
            (ordenDias[b.dia_semana] || 99),
        );
    };

    const obtenerMaximoActividad = (
      tipo: number,
      estado: number,
    ) => {
      const datos = obtenerDatosActividad(tipo, estado);

      return Math.max(
        ...datos.map((x) => Number(x.cantidad || 0)),
        0,
      );
    };

    // =========================================================
    // CONFIG DEL GRÁFICO (debe coincidir con el viewBox del <svg>)
    // =========================================================
    const ANCHO_GRAFICO = 300;
    const ALTO_GRAFICO = 105;
    const PADDING_TOP = 22;    // espacio para el numerito arriba del punto
    const PADDING_BOTTOM = 10;
    const ALTO_UTIL = ALTO_GRAFICO - PADDING_TOP - PADDING_BOTTOM;

    const obtenerPuntosActividad = (tipo: number, estado: number) => {
      const datos = obtenerDatosActividad(tipo, estado);
      if (!datos.length) return '';

      const maximo = Math.max(...datos.map((x) => Number(x.cantidad || 0)), 0);
      const anchoColumna = ANCHO_GRAFICO / datos.length;

      return datos
        .map((dato, index) => {
          const cantidad = Number(dato.cantidad || 0);

          // ✅ centrado exacto en medio de la columna del día
          const x = (index + 0.5) * anchoColumna;

          const y =
            maximo === 0
              ? ALTO_GRAFICO - PADDING_BOTTOM
              : ALTO_GRAFICO - PADDING_BOTTOM - (cantidad / maximo) * ALTO_UTIL;

          return `${x},${y}`;
        })
        .join(' ');
    };

    const obtenerPuntosCirculosActividad = (tipo: number, estado: number) => {
      const datos = obtenerDatosActividad(tipo, estado);
      if (!datos.length) return [];

      const maximo = Math.max(...datos.map((x) => Number(x.cantidad || 0)), 0);
      const anchoColumna = ANCHO_GRAFICO / datos.length;

      return datos.map((dato, index) => {
        const cantidad = Number(dato.cantidad || 0);
        const x = (index + 0.5) * anchoColumna;

        const y =
          maximo === 0
            ? ALTO_GRAFICO - PADDING_BOTTOM
            : ALTO_GRAFICO - PADDING_BOTTOM - (cantidad / maximo) * ALTO_UTIL;

        return {
          x,
          y,
          cantidad,
          dia: dato.dia_semana,
          tipoActividad: dato.tipo_actividad,
          estadoNombre: dato.estado_nombre,
        };
      });
    };

    const obtenerEscalaActividad = (tipo: number, estado: number) => {
      const maximo = obtenerMaximoActividad(tipo, estado);
      if (maximo === 0) return [40, 30, 20, 10, 0];

      const step = Math.max(Math.ceil(maximo / 4 / 10) * 10, 1);
      const escala: number[] = [];

      for (let valor = 0; valor <= maximo + step; valor += step) {
        escala.push(valor);
      }

      return escala.reverse();
    };
    // =========================================================
    // DESISTIMIENTOS (GRÁFICO DE PASTEL)
    // =========================================================

    const desistimientoEtapa =
      ref<3 | 8>(3);

    const desistimientosFiltrados =
      computed(() => {
        return desistimientos.value
          .filter(
            (x) =>
              Number(x.id_etapa) ===
              desistimientoEtapa.value,
          )
          .sort(
            (a, b) =>
              Number(b.cantidad) -
              Number(a.cantidad),
          );
      });

    const totalDesistimientos =
      computed(() => {
        return desistimientosFiltrados.value.reduce(
          (total, motivo) =>
            total +
            Number(
              motivo.cantidad || 0,
            ),
          0,
        );
      });

    const getPorcentajeDesistimiento = (
      cantidad: number,
    ): number => {
      const total = totalDesistimientos.value;

      if (total <= 0) {
        return 0;
      }

      return (cantidad / total) * 100;
    };

    const paletaDesistimientos = [
      '#2d8c4a',
      '#f39c35',
      '#3f91c9',
      '#e76f8f',
      '#8e7cc3',
      '#64748b',
      '#f4c542',
      '#42a5a5',
    ];

    // =========================================================
    // LEADS POR PROYECTO
    // =========================================================

    const leadsPorProyectoVista = computed(() => {
      const filas = leadsPorProyecto.value
        .map((x) => ({
          id: x.id_proyecto,
          nombre: x.proyecto,
          cantidad: Number(x.cantidad_leads || 0),
        }))
        .sort((a, b) => b.cantidad - a.cantidad);

      const maximo = Math.max(1, ...filas.map((x) => x.cantidad));

      return filas.map((x) => ({
        ...x,
        percent: Number(((x.cantidad / maximo) * 100).toFixed(1)),
      }));
    });

    const totalLeadsProyectos = computed(() =>
      leadsPorProyecto.value.reduce(
        (total, x) => total + Number(x.cantidad_leads || 0),
        0,
      ),
    );

    // =========================================================
    // LEADS REASIGNADOS (POR ASESOR)
    // =========================================================

    // Total general: es global (no es por asesor), viene repetido en cada fila.
    const totalGeneralReasignados = computed(() => {
      if (!leadsReasignados.value.length) return 0;

      return Math.max(
        ...leadsReasignados.value.map((x) =>
          Number(x.total_general || 0),
        ),
        0,
      );
    });

    // Asesores con recibidas/realizadas normalizadas, ordenados por movimiento
    const reasignadosPorAsesor = computed(() =>
      leadsReasignados.value
        .map((x) => {
          const recibidas = Number(x.total_reasignaciones_recibidas || 0);
          const realizadas = Number(x.total_reasignaciones_realizadas || 0);

          return {
            id: x.id_asesor,
            nombre: x.asesor,
            recibidas,
            realizadas,
            movimientos: recibidas + realizadas,
          };
        })
        .sort(
          (a, b) =>
            b.movimientos - a.movimientos ||
            a.nombre.localeCompare(b.nombre),
        ),
    );

    const reasignadosMaximo = computed(() =>
      Math.max(
        1,
        ...reasignadosPorAsesor.value.flatMap((x) => [
          x.recibidas,
          x.realizadas,
        ]),
      ),
    );

    const getPorcentajeReasignado = (valor: number): number => {
      if (valor <= 0) return 0;

      // mínimo 3% para que una barra con valor siempre se vea
      return Math.max((valor / reasignadosMaximo.value) * 100, 3);
    };


    // =========================================================
    // VALIDAR FECHAS
    // =========================================================

    const validarRangoFechas = () => {
      if (
        !fechaInicio.value ||
        !fechaFin.value
      ) {
        return true;
      }

      if (
        fechaInicio.value >
        fechaFin.value
      ) {
        return false;
      }

      return true;
    };

    // =========================================================
    // CARGAR DASHBOARD
    // =========================================================

    const cargarDashboard = async () => {
      try {
        cargando.value = true;

        const inicio =
          fechaInicio.value || null;

        const fin =
          fechaFin.value || null;

        const asesor = idAsesorNumerico.value;

        const [
          etapasResponse,
          actividadesResponse,
          desistimientosResponse,
          atendidosResponse,
          proyectosResponse,
          reasignadosResponse,
          totalLeadsResponse,
          totalDesistidosResponse, // ✅ nuevo
          cierresResponse,         // ✅ nuevo
        ] = await Promise.all([
          // FECHA + ASESOR
          contarLeadsPorEtapa({
            fechaInicio: inicio,
            fechaFin: fin,
            idAsesor: asesor,
          }),

          // ACTIVIDADES + ASESOR
          contarActividadesDashboard({
            fechaInicio: inicio,
            fechaFin: fin,
            idAsesor: asesor,
          }),
          // FECHA + ASESOR
          contarDesistimientosDashboard(
            desistimientoEtapa.value,
            inicio,
            fin,
            asesor,
          ),

          // FECHA + ASESOR
          contarLeadsAtendidosDashboard({
            fechaInicio: inicio,
            fechaFin: fin,
            idAsesor: asesor,
          }),

          // POR PROYECTO
          obtenerLeadsPorProyectoDashboard({
            fechaInicio: inicio,
            fechaFin: fin,
            idAsesor: asesor,
          }),

          // REASIGNADOS
          obtenerLeadsReasignadosDashboard({
            fechaInicio: inicio,
            fechaFin: fin,
            idAsesor: asesor,
          }),

          contarTotalLeads({
            fechaInicio: inicio,
            fechaFin: fin,
            idAsesor: asesor,
          }),

          // ✅ NUEVO: total de desistimientos (sin idEtapa = candidatos + oportunidad)
          contarTotalDesistimientos({
            fechaInicio: inicio,
            fechaFin: fin,
            idAsesor: asesor,
          }),

          // ✅ NUEVO: leads en cierre
          contarLeadsCierreDashboard({
            fechaInicio: inicio,
            fechaFin: fin,
            idAsesor: asesor,
          }),
        ]);

        // =====================================================
        // ETAPAS
        // =====================================================

        leadsPorEtapa.value =
          Array.isArray(
            etapasResponse,
          )
            ? etapasResponse
            : [];

        // =====================================================
        // ACTIVIDADES
        // =====================================================

        actividades.value = Array.isArray(
          actividadesResponse,
        )
          ? actividadesResponse
          : [];

        // =====================================================
        // DESISTIMIENTOS
        // =====================================================

        desistimientos.value =
          Array.isArray(
            desistimientosResponse,
          )
            ? desistimientosResponse
            : [];

        // =====================================================
        // ATENDIDOS
        // =====================================================

        leadsAtendidos.value =
          Array.isArray(
            atendidosResponse,
          )
            ? atendidosResponse
            : [];

        // =====================================================
        // POR PROYECTO
        // =====================================================

        leadsPorProyecto.value = Array.isArray(proyectosResponse)
          ? proyectosResponse
          : [];

        totalLeads.value = Number(totalLeadsResponse?.cantidad ?? 0);

        // =====================================================
        // ✅ NUEVOS CONTADORES (KPIs)
        // =====================================================

        totalDesistidos.value = extraerCantidad(totalDesistidosResponse);
        totalCierresApi.value = extraerCantidad(cierresResponse);

        // =====================================================
        // REASIGNADOS (lista por asesor)
        // =====================================================

        leadsReasignados.value = Array.isArray(reasignadosResponse)
          ? reasignadosResponse
          : reasignadosResponse
            ? [reasignadosResponse]
            : [];
      } catch (error) {
        console.error(
          'Error al cargar dashboard:',
          error,
        );
      } finally {
        cargando.value = false;
      }
    };

    // =========================================================
    // APLICAR FILTRO DE FECHAS / ASESOR
    // =========================================================

    const aplicarFiltroFechas = async () => {
      if (!validarRangoFechas()) {
        console.error(
          'La fecha de inicio no puede ser mayor que la fecha de fin.',
        );

        return;
      }

      await cargarDashboard();
    };

    // =========================================================
    // LIMPIAR FILTRO
    // =========================================================

    const limpiarFiltroFechas = async () => {
      fechaInicio.value = '';
      fechaFin.value = '';

      // ✅ Si es agent, mantiene su ID. Si no, limpia.
      if (!esAgent.value) {
        idAsesor.value = '';
      }

      await cargarDashboard();
    };

    // =========================================================
    // CAMBIAR DESISTIMIENTO
    // =========================================================

    const cambiarEtapaDesistimiento =
      async (
        etapa: 3 | 8,
      ) => {
        desistimientoEtapa.value =
          etapa;

        try {
          const response =
            await contarDesistimientosDashboard(
              etapa,
              fechaInicio.value ||
              null,
              fechaFin.value ||
              null,
              idAsesorNumerico.value,
            );

          desistimientos.value =
            Array.isArray(response)
              ? response
              : [];
        } catch (error) {
          console.error(
            'Error al cargar desistimientos:',
            error,
          );
        }
      };

    // =========================================================
    // INICIALIZAR
    // =========================================================

    onMounted(() => {
      // ✅ SI ES AGENT: ASIGNA SU ID AUTOMÁTICAMENTE
      if (esAgent.value) {
        idAsesor.value = String(idEmpleadoDelAgent.value);
      } else {
        // ✅ SI NO ES AGENT: CARGA LA LISTA DE ASESORES
        cargarAsesores();
      }

      // ✅ CARGA EL DASHBOARD (con el ID del agent si aplica)
      cargarDashboard();
    });

    return {
      activeTab,
      tabs,
      tituloActivo,
      kpis,
      cargando,

      // ✨ NUEVO: panel IA
      iaAbierta,

      // ✅ RETORNA PARA SABER SI ES AGENT EN EL TEMPLATE
      esAgent,

      // Filtro fechas
      fechaInicio,
      fechaFin,
      aplicarFiltroFechas,
      limpiarFiltroFechas,
      esDerivador,
      // Filtro asesor
      idAsesor,
      idAsesorNumerico,
      asesores,
      cargandoAsesores,

      // Etapas
      leadsPorEtapa:
        leadsPorEtapaVista,
      getPorcentajeEtapa,

      // Candidatos
      candidatos,
      candidatosMaximo,
      candidatosEscala,
      getPorcentajeCandidatos,

      // Actividades
      actividades,
      actividadesGraficos,
      obtenerDatosActividad,
      obtenerPuntosActividad,
      obtenerPuntosCirculosActividad,
      obtenerEscalaActividad,
      obtenerMaximoActividad,


      desistimientoEtapa,
      desistimientosFiltrados,
      totalDesistimientos,
      getPorcentajeDesistimiento,
      cambiarEtapaDesistimiento,

      // Por proyecto
      leadsPorProyectoVista,
      totalLeadsProyectos,

      // Reasignados
      leadsReasignados,
      totalGeneralReasignados,
      reasignadosPorAsesor,
      getPorcentajeReasignado,
    };
  },
});