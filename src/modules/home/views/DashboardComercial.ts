import {
  defineComponent,
  ref,
  watch,
  onMounted,
  onUnmounted,
  type PropType,
} from 'vue';

import {
  contarLeadsCierreDashboard,
  contarTotalLeadsDashboard,
  contarCierresPorProyectoDashboard,
  contarCierresPorFuenteDashboard,
  contarCierresPorAsesorDashboard,
  contarTotalLeadsPorFuenteDashboard,
  contarTasaCierreDashboard,
  contarLeadsCruzadasDashboard,
  listarProyectosCierrePorAsesorDashboard,
} from '../actions/dashboardComercial';

// ============================================================
// TIPOS DE UI
// ============================================================
interface Kpi {
  label: string;
  value: string;

  icon: string;
  color: string;
}

interface BarItem {
  name: string;
  value: number;
  percent: number;
}

interface Advisor {
  id: number;
  name: string;
  initials: string;
  cierres: number;
}

export default defineComponent({
  name: 'DashboardComercial',

  props: {
    // Fechas controladas por el componente padre (DashboardAllView)
    fechaInicio: {
      type: String,
      default: '',
    },
    fechaFin: {
      type: String,
      default: '',
    },
    // Asesor controlado por el componente padre (DashboardAllView)
    idAsesor: {
      type: [Number, null] as PropType<number | null>,
      default: null,
    },
  },

  setup(props) {
    // ------------------------------------------------------------
    // ESTADO
    // ------------------------------------------------------------
    const loading = ref(false);
    const error = ref<string | null>(null);

    const kpis = ref<Kpi[]>([]);
    const proyectos = ref<BarItem[]>([]);
    const leadsPorFuente = ref<BarItem[]>([]);
    const cierresPorFuente = ref<BarItem[]>([]);
    const advisors = ref<Advisor[]>([]);

    // ------------------------------------------------------------
    // HELPERS
    // ------------------------------------------------------------
    const pickString = (obj: any, keys: string[], fallback = 'N/D') => {
      for (const key of keys) {
        if (obj?.[key] !== undefined && obj[key] !== null) {
          return String(obj[key]);
        }
      }
      return fallback;
    };

    const pickNumber = (obj: any, keys: string[], fallback = 0) => {
      for (const key of keys) {
        if (obj?.[key] !== undefined && obj[key] !== null) {
          const num = Number(obj[key]);
          if (!Number.isNaN(num)) return num;
        }
      }
      return fallback;
    };

    const firstItem = (data: any) => {
      if (Array.isArray(data)) return data[0] ?? {};
      return data ?? {};
    };

    const getInitials = (name: string) => {
      return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
    };

    const toBarItems = (
      list: any[],
      nameKeys: string[],
      valueKeys: string[],
    ): BarItem[] => {
      const raw = (list ?? []).map((item) => ({
        name: pickString(item, nameKeys),
        value: pickNumber(item, valueKeys),
      }));

      const max = Math.max(1, ...raw.map((item) => item.value));

      return raw
        .map((item) => ({
          ...item,
          percent: Math.round((item.value / max) * 100),
        }))
        .sort((a, b) => b.value - a.value);
    };

    const cargarDashboard = async () => {
      loading.value = true;
      error.value = null;

      const filtro = {
        fechaInicio: props.fechaInicio || null,
        fechaFin: props.fechaFin || null,
        idAsesor: props.idAsesor ?? null,
      };

      try {
        const [
          leadsCierre,
          totalLeads,
          cierresProyecto,
          cierresFuente,
          cierresAsesor,
          totalLeadsFuente,
          tasaCierre,
          leadsCruzadas,
        ] = await Promise.all([
          contarLeadsCierreDashboard(filtro),
          contarTotalLeadsDashboard(filtro),
          contarCierresPorProyectoDashboard(filtro),
          contarCierresPorFuenteDashboard(filtro),
          contarCierresPorAsesorDashboard(filtro),
          contarTotalLeadsPorFuenteDashboard(filtro),
          contarTasaCierreDashboard(filtro),
          contarLeadsCruzadasDashboard(filtro),
        ]);

        proyectos.value = toBarItems(
          cierresProyecto,
          ['proyecto'],
          ['cantidad_leads_cierre'],
        );

        leadsPorFuente.value = toBarItems(
          totalLeadsFuente,
          ['fuente'],
          ['total_leads'],
        );

        // /dashboard/cierres-por-fuente -> [{ id_fuente, fuente, cantidad_leads_cierre }]
        cierresPorFuente.value = toBarItems(
          cierresFuente,
          ['fuente'],
          ['cantidad_leads_cierre'],
        );

        // /dashboard/cierres-por-asesor -> [{ id_asesor, asesor, cantidad_leads_cierre }]
        advisors.value = (cierresAsesor ?? [])
          .map((item: any) => {
            const name = pickString(item, ['asesor']);
            return {
              id: pickNumber(item, ['id_asesor']),
              name,
              initials: getInitials(name),
              cierres: pickNumber(item, ['cantidad_leads_cierre']),
            };
          })
          .sort((a: Advisor, b: Advisor) => b.cierres - a.cierres);

        // -- KPIs --
        // /dashboard/total-leads -> [{ "total_leads": "4" }]
        const totalLeadsValor = pickNumber(firstItem(totalLeads), [
          'cantidad',
        ]);

        // /dashboard/leads-cierre -> [{ "cantidad_leads_cierre": "1" }]
        const leadsCierreValor = pickNumber(firstItem(leadsCierre), [
          'cantidad_leads_cierre',
        ]);

        // /dashboard/tasa-cierre -> [{ "leads_cierre": "1", "total_leads": "4", "tasa_cierre_porcentaje": "25.00" }]
        const tasaCierreValor = pickNumber(firstItem(tasaCierre), [
          'tasa_cierre_porcentaje',
        ]);

        // /dashboard/leads-cruzadas -> { "cantidad": "150" }
        const ventasCruzadasValor = pickNumber(firstItem(leadsCruzadas), [
          'cantidad',
        ]);

        const asesoresConCierres = advisors.value.filter(
          (a) => a.cierres > 0,
        ).length;

        kpis.value = [
          {
            label: 'Total leads',
            value: totalLeadsValor.toLocaleString('es-PE'),

            icon: 'users',
            color: 'black',
          },
          {
            label: 'Leads en cierre',
            value: leadsCierreValor.toLocaleString('es-PE'),

            icon: 'target',
            color: 'green',
          },
          {
            label: 'Tasa de cierre',
            value: `${tasaCierreValor.toFixed(1)}%`,

            icon: 'chart',
            color: 'orange',
          },
          {
            label: 'Ventas cruzadas',
            value: ventasCruzadasValor.toLocaleString('es-PE'),

            icon: 'cross',
            color: 'purple',
          },
          {
            label: 'Asesores con cierres',
            value: String(asesoresConCierres),

            icon: 'calendar',
            color: 'blue',
          },
        ];
      } catch (err) {
        error.value =
          err instanceof Error
            ? err.message
            : 'Ocurrió un error al cargar el dashboard.';
      } finally {
        loading.value = false;
      }
    };

    // ------------------------------------------------------------
    // MODAL: PROYECTOS DE CIERRE POR ASESOR
    // ------------------------------------------------------------
    const modalAbierto = ref(false);
    const asesorSeleccionado = ref<Advisor | null>(null);
    const proyectosAsesor = ref<BarItem[]>([]);
    const cargandoModal = ref(false);
    const errorModal = ref<string | null>(null);
    let ultimaPeticionModal = 0; // evita que una respuesta vieja pise a una nueva

    const abrirDetalleAsesor = async (advisor: Advisor) => {
      const idPeticion = ++ultimaPeticionModal;

      asesorSeleccionado.value = advisor;
      proyectosAsesor.value = [];
      errorModal.value = null;
      cargandoModal.value = true;
      modalAbierto.value = true;

      try {
        const data = await listarProyectosCierrePorAsesorDashboard({
          idAsesor: advisor.id,
          fechaInicio: props.fechaInicio || undefined,
          fechaFin: props.fechaFin || undefined,
        });

        if (idPeticion !== ultimaPeticionModal) return;

        proyectosAsesor.value = toBarItems(
          data,
          ['proyecto'],
          ['cantidad_leads_cierre'],
        );
      } catch (err) {
        if (idPeticion !== ultimaPeticionModal) return;

        errorModal.value =
          err instanceof Error
            ? err.message
            : 'No se pudo cargar el detalle del asesor.';
      } finally {
        if (idPeticion === ultimaPeticionModal) cargandoModal.value = false;
      }
    };

    const cerrarModal = () => {
      ultimaPeticionModal++; // descarta cualquier respuesta pendiente
      modalAbierto.value = false;
      asesorSeleccionado.value = null;
    };

    const onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modalAbierto.value) cerrarModal();
    };

    // Recargar automáticamente cuando el padre cambie fechas o asesor
    watch(
      () => [props.fechaInicio, props.fechaFin, props.idAsesor],
      () => {
        if (modalAbierto.value) cerrarModal();
        cargarDashboard();
      },
    );

    onMounted(() => {
      window.addEventListener('keydown', onKeydown);
      cargarDashboard();
    });

    onUnmounted(() => {
      window.removeEventListener('keydown', onKeydown);
    });

    return {
      loading,
      error,
      kpis,
      proyectos,
      leadsPorFuente,
      cierresPorFuente,
      advisors,

      // modal de proyectos por asesor
      modalAbierto,
      asesorSeleccionado,
      proyectosAsesor,
      cargandoModal,
      errorModal,
      abrirDetalleAsesor,
      cerrarModal,
    };
  },
});