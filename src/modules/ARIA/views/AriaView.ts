import { defineComponent, ref, computed, onMounted, watch } from 'vue';
import { useToast } from 'vue-toastification';
import {
  atenderReclamo,
  derivarReservaciones,
  listarReclamos,
  listarReservaciones,
  reabrirReservacion,
} from '../actions/aria.action';
import type {
  EstadoReclamo,
  EstadoReservacion,
  IInformeDerivacion,
  IReclamo,
  IReservacion,
} from '../interfaces/aria.interface';

type Tab = 'reclamos' | 'reservaciones';

export default defineComponent({
  setup() {
    const toast = useToast();
    const tab = ref<Tab>('reclamos');

    // ───────────── helpers ─────────────
    /** "2026-12-11T15:45:00" -> "11/12/2026 · 3:45 p. m." (sin convertir zonas: ya viene en hora de Lima) */
    const formatearFecha = (v?: string | null) => {
      const m = v?.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
      if (!m) return '—';
      const h = Number(m[4]);
      return `${m[3]}/${m[2]}/${m[1]} · ${h % 12 || 12}:${m[5]} ${h >= 12 ? 'p. m.' : 'a. m.'}`;
    };

    const nombreCompleto = (r: IReservacion) =>
      [r.nombres, r.apellidos].filter(Boolean).join(' ') || 'Sin nombre';

    // ───────────── RECLAMOS ─────────────
    const reclamos = ref<IReclamo[]>([]);
    const cargandoReclamos = ref(false);
    const atendiendoId = ref<string | number | null>(null);
    const reclamoAbierto = ref<string | number | null>(null);
    const filtroReclamos = ref({
      estado: 'PENDIENTE' as EstadoReclamo,
      desde: '',
      hasta: '',
    });

    const cargarReclamos = async () => {
      cargandoReclamos.value = true;
      try {
        reclamos.value = await listarReclamos({ ...filtroReclamos.value, limite: 200 });
      } catch (e: any) {
        toast.error(e.message);
      } finally {
        cargandoReclamos.value = false;
      }
    };

    const marcarAtendido = async (r: IReclamo) => {
      if (atendiendoId.value !== null) return;
      atendiendoId.value = r.id;
      try {
        await atenderReclamo(r.id);
        toast.success('Reclamo marcado como atendido');
        await cargarReclamos();
      } catch (e: any) {
        toast.error(e.message);
      } finally {
        atendiendoId.value = null;
      }
    };

    const alternarReclamo = (id: string | number) => {
      reclamoAbierto.value = reclamoAbierto.value === id ? null : id;
    };

    // ───────────── RESERVACIONES ─────────────
    const reservaciones = ref<IReservacion[]>([]);
    const cargandoReservas = ref(false);
    const seleccion = ref<(string | number)[]>([]);
    const reservaAbierta = ref<string | number | null>(null);
    const derivando = ref<'todos' | 'seleccion' | string | number | null>(null);
    const informe = ref<IInformeDerivacion | null>(null);
    const filtroReservas = ref({
      estado: 'PENDIENTE' as EstadoReservacion,
      desde: '',
      hasta: '',
    });

    const pendientes = computed(() => reservaciones.value.filter((r) => r.estado === 'PENDIENTE'));
    const todosMarcados = computed(
      () => pendientes.value.length > 0 && pendientes.value.every((r) => seleccion.value.includes(r.id)),
    );

    const cargarReservaciones = async () => {
      cargandoReservas.value = true;
      try {
        reservaciones.value = await listarReservaciones({ ...filtroReservas.value, limite: 500 });
        // deja marcadas solo las que siguen visibles y pendientes
        const ids = new Set(pendientes.value.map((r) => r.id));
        seleccion.value = seleccion.value.filter((id) => ids.has(id));
      } catch (e: any) {
        toast.error(e.message);
      } finally {
        cargandoReservas.value = false;
      }
    };

    const alternarTodos = () => {
      seleccion.value = todosMarcados.value ? [] : pendientes.value.map((r) => r.id);
    };

    const alternarReserva = (id: string | number) => {
      reservaAbierta.value = reservaAbierta.value === id ? null : id;
    };

    /** Lanza la derivación y muestra el informe */
    const ejecutarDerivacion = async (
      clave: 'todos' | 'seleccion' | string | number,
      payload: { ids?: number[]; limite?: number },
    ) => {
      if (derivando.value !== null) return;
      derivando.value = clave;
      informe.value = null;
      try {
        const r = await derivarReservaciones(payload);
        informe.value = r;

        if (r.sinAsesores) toast.warning('No hay asesores activos: el resto sigue pendiente.');
        else if (r.derivadas > 0) toast.success(`${r.derivadas} reservación(es) derivada(s)`);
        else toast.info('No se derivó ninguna reservación.');

        seleccion.value = [];
        await cargarReservaciones();
      } catch (e: any) {
        toast.error(e.message);
      } finally {
        derivando.value = null;
      }
    };

    const derivarTodos = () => {
      if (!pendientes.value.length) return toast.info('No hay reservaciones pendientes.');
      if (!window.confirm(`¿Derivar TODAS las reservaciones pendientes al CRM?`)) return;
      // sin ids: el backend toma todas las PENDIENTES (hasta 1000)
      ejecutarDerivacion('todos', { limite: 1000 });
    };

    const derivarSeleccionados = () => {
      if (!seleccion.value.length) return toast.info('Marca al menos una reservación.');
      if (!window.confirm(`¿Derivar ${seleccion.value.length} reservación(es) seleccionada(s)?`)) return;
      ejecutarDerivacion('seleccion', { ids: seleccion.value.map(Number) });
    };

    const derivarUno = (r: IReservacion) => ejecutarDerivacion(r.id, { ids: [Number(r.id)] });

    const reabrir = async (r: IReservacion) => {
      try {
        await reabrirReservacion(r.id);
        toast.success('Reservación devuelta a pendiente');
        await cargarReservaciones();
      } catch (e: any) {
        toast.error(e.message);
      }
    };

    // ───────────── ciclo de vida ─────────────
    const cargarTabActual = () =>
      tab.value === 'reclamos' ? cargarReclamos() : cargarReservaciones();

    watch(tab, cargarTabActual);
    onMounted(cargarReclamos);

    const tabs = computed(() => [
      { id: 'reclamos' as Tab, label: 'Reclamos', n: reclamos.value.length },
      { id: 'reservaciones' as Tab, label: 'Reservaciones', n: reservaciones.value.length },
    ]);

    const cambiarTab = (t: Tab) => {
      tab.value = t;
    };

    return {
      tab,
      tabs,
      cambiarTab,
      formatearFecha,
      nombreCompleto,
      // reclamos
      reclamos, cargandoReclamos, atendiendoId, reclamoAbierto, filtroReclamos,
      cargarReclamos, marcarAtendido, alternarReclamo,
      // reservaciones
      reservaciones, cargandoReservas, seleccion, reservaAbierta, derivando, informe,
      filtroReservas, pendientes, todosMarcados,
      cargarReservaciones, alternarTodos, alternarReserva,
      derivarTodos, derivarSeleccionados, derivarUno, reabrir,
    };
  },
});