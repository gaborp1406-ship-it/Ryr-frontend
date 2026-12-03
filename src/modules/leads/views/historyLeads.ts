import { defineComponent, ref, computed, onMounted } from 'vue';
import { useToast } from 'vue-toastification';
import { useAuthStore } from '@/modules/auth/stores/auth.store';

import { useRouter } from 'vue-router';


import {
  obtenerReporteCierres,
  exportarCierres,
  type IReporteCierresResponse,
  type IResumenMoneda,
  type ICierreFila,
  type TMoneda,
  type TTipoVenta,
} from '../actions/lead.action';
import type { IListarAsesoresResponse } from '@/modules/clients/interfaces/clients.interface';
import { listarAsesores } from '@/modules/clients/actions/clients.action';
import FiltroSelect from '@/modules/common/components/FiltroSelect.vue';

export default defineComponent({
  components: { FiltroSelect },
  setup() {
    const toast = useToast();
    const authStore = useAuthStore();
    const router = useRouter();

    const reporte = ref<IReporteCierresResponse | null>(null);
    const asesores = ref<IListarAsesoresResponse[]>([]);

    // Carga completa (métricas + tabla)
    const cargandoLeads = ref(true);
    // Carga solo de la tabla (cambio de página)
    const cargandoPagina = ref(false);
    const cargandoAsesores = ref(false);

    // =========================================================
    // PAGINACIÓN
    // =========================================================

    const LIMIT = 8;
    const pagina = ref(0); // base 0

    // Evita que una respuesta lenta pise a una más reciente
    let ultimaPeticion = 0;

    // =========================================================
    // DATOS DERIVADOS DEL REPORTE
    // =========================================================

    const vacioMoneda: IResumenMoneda = {
      cierres: 0,
      total: 0,
      ticket_promedio: 0,
      por_asesor: [],
      por_proyecto: [],
    };

    const filas = computed<ICierreFila[]>(() => reporte.value?.detalle ?? []);
    const resumen = computed(() => reporte.value?.resumen ?? null);

    // Subtotales separados por moneda (nunca se suman entre sí)
    const usd = computed(() => reporte.value?.por_moneda?.USD ?? vacioMoneda);
    const pen = computed(() => reporte.value?.por_moneda?.PEN ?? vacioMoneda);

    // Moneda que se muestra en las barras por asesor / proyecto
    const monedaBarras = ref<TMoneda>('USD');
    const barras = computed(
      () => reporte.value?.por_moneda?.[monedaBarras.value] ?? vacioMoneda
    );

    const maxAsesor = computed(
      () => Math.max(1, ...barras.value.por_asesor.map((a) => a.monto))
    );
    const maxProyecto = computed(
      () => Math.max(1, ...barras.value.por_proyecto.map((p) => p.monto))
    );

    // Datos de paginación
    const totalRegistros = computed(
      () => reporte.value?.paginacion?.total ?? filas.value.length
    );

    const totalPaginas = computed(() =>
      Math.max(1, Math.ceil(totalRegistros.value / LIMIT))
    );

    const desde = computed(() =>
      totalRegistros.value === 0 ? 0 : pagina.value * LIMIT + 1
    );

    const hasta = computed(() =>
      Math.min(pagina.value * LIMIT + filas.value.length, totalRegistros.value)
    );

    const hayAnterior = computed(() => pagina.value > 0);
    const haySiguiente = computed(
      () => reporte.value?.paginacion?.tiene_mas ?? false
    );

    // =========================================================
    // FORMATO
    // =========================================================
    const verEmbudo = (idLead: number) =>
      router.push({ name: 'client-funnel', params: { id: idLead } });
    function formatearMonto(valor: number | null | undefined): string {
      return Number(valor ?? 0).toLocaleString('en-US', {
        maximumFractionDigits: 2,
      });
    }

    // USD = dólares (US$), PEN = soles (S/)
    function simboloMoneda(moneda: TMoneda | null | undefined): string {
      return moneda === 'PEN' ? 'S/' : 'US$';
    }

    function formatearMoneda(
      valor: number | null | undefined,
      moneda: TMoneda | null | undefined
    ): string {
      return `${simboloMoneda(moneda)} ${formatearMonto(valor)}`;
    }

    // "2026-11-04" -> "04/11" (sin pasar por Date para evitar desfases de zona horaria)
    function formatearDiaMes(fecha: string | null | undefined): string {
      if (!fecha) return '-';
      const [, mes, dia] = fecha.slice(0, 10).split('-');
      return `${dia}/${mes}`;
    }

    function porcentaje(valor: number, maximo: number): number {
      return Math.max(3, Math.round((valor / maximo) * 100));
    }

    // =========================================================
    // NAVEGACIÓN
    // =========================================================

    const verLead = (idLead: number) => {
      router.push({
        name: 'client-details',
        params: { id: idLead },
      });
    };

    // =========================================================
    // FILTROS
    // =========================================================

    const idAsesorSeleccionado = ref<number | undefined>(undefined);

    // '' = todas las ventas
    // venta_normal  = todos los proyectos menos 8 y 9
    // venta_cruzada = solo proyectos 8 y 9
    const tipoVenta = ref<TTipoVenta | '' | undefined>('');
    const fechaInicio = ref<string>('');
    const fechaFin = ref<string>('');

    // =========================================================
    // PERMISOS
    // =========================================================

    // Solo los agentes quedan limitados a sus propios leads.
    // Admin y cualquier otro rol pueden seleccionar asesor.
    const puedeFiltrarPorAsesor = !authStore.isAgent;

    // =========================================================
    // EXPORTAR EXCEL (MODAL)
    // =========================================================

    const mostrarModalExportar = ref(false);
    const exportando = ref(false);

    const exportIdAsesor = ref<number | undefined>(undefined);
    const exportFechaInicio = ref<string>('');
    const exportFechaFin = ref<string>('');

    function abrirModalExportar() {
      // Se precargan los filtros actuales de la pantalla
      exportIdAsesor.value = idAsesorSeleccionado.value;
      exportFechaInicio.value = fechaInicio.value;
      exportFechaFin.value = fechaFin.value;

      mostrarModalExportar.value = true;
    }

    function cerrarModalExportar() {
      if (exportando.value) return;

      mostrarModalExportar.value = false;
    }

    function formatearNombreArchivo(): string {
      const hoy = new Date();

      const yyyy = hoy.getFullYear();
      const mm = String(hoy.getMonth() + 1).padStart(2, '0');
      const dd = String(hoy.getDate()).padStart(2, '0');

      return `cierres_${yyyy}-${mm}-${dd}.xlsx`;
    }

    async function exportarExcel() {
      if (
        exportFechaInicio.value &&
        exportFechaFin.value &&
        exportFechaInicio.value > exportFechaFin.value
      ) {
        toast.warning(
          'La fecha de inicio no puede ser mayor a la fecha fin'
        );
        return;
      }

      exportando.value = true;

      try {
        const idAsesor = authStore.isAgent
          ? authStore.idEmploye
          : exportIdAsesor.value;

        const cierres = await exportarCierres(
          exportFechaInicio.value || undefined,
          exportFechaFin.value || undefined,
          idAsesor
        );

        if (!cierres || cierres.length === 0) {
          toast.info('No hay cierres para los filtros seleccionados');
          return;
        }

        // Import dinámico: solo se descarga cuando se exporta
        const modulo: any = await import('xlsx-js-style');
        const XLSX = modulo.default ?? modulo;

        const filasExcel = cierres.map((c) => ({
          'Fecha ingreso': c.fecha_ingreso ?? '',
          'Nombre': c.nombre ?? '',
          'DNI': c.dni ?? '',
          'Celular': c.celular ?? '',
          'Proyecto': c.proyecto ?? '',
          'Asesor': c.asesor ?? '',
          'Forma de pago': c.forma_pago ?? '',
          'Fuente': c.fuente ?? '',
          'Fecha de cierre': c.fecha_cierre ?? '',
          'N° departamento': c.numero_departamento ?? '',
          'Monto departamento': c.monto_departamento ?? '',
          'Separación (inicial)': c.separacion ?? '',
          'Observaciones': c.observaciones ?? '',
          'Incluye estacionamiento': c.incluye_estacionamiento ?? '',
          'N° estacionamiento': c.numero_estacionamiento ?? '',
          'Monto estacionamiento': c.monto_estacionamiento ?? '',
          'Moneda': c.moneda ?? '',
        }));

        const hoja = XLSX.utils.json_to_sheet(filasExcel);

        // Ancho de columnas
        hoja['!cols'] = [
          { wch: 16 }, // Fecha ingreso
          { wch: 32 }, // Nombre
          { wch: 14 }, // DNI
          { wch: 14 }, // Celular
          { wch: 26 }, // Proyecto
          { wch: 26 }, // Asesor
          { wch: 18 }, // Forma de pago
          { wch: 18 }, // Fuente
          { wch: 16 }, // Fecha de cierre
          { wch: 16 }, // N° departamento
          { wch: 20 }, // Monto departamento
          { wch: 20 }, // Separación
          { wch: 36 }, // Observaciones
          { wch: 24 }, // Incluye estacionamiento
          { wch: 20 }, // N° estacionamiento
          { wch: 22 }, // Monto estacionamiento
          { wch: 10 }, // Moneda
        ];

        // Formato numérico para las columnas de monto (índices 10, 11 y 15)
        const colsMonto = [10, 11, 15];
        for (let r = 1; r <= filasExcel.length; r++) {
          for (const c of colsMonto) {
            const celda = hoja[XLSX.utils.encode_cell({ r, c })];
            if (celda && typeof celda.v === 'number') celda.z = '#,##0.00';
          }
        }
        // Alto de la fila del encabezado
        hoja['!rows'] = [{ hpt: 24 }];

        // Encabezado: fondo negro y letras blancas
        const totalColumnas = Object.keys(filasExcel[0]).length;

        for (let col = 0; col < totalColumnas; col++) {
          const direccion = XLSX.utils.encode_cell({ r: 0, c: col });

          if (!hoja[direccion]) continue;

          hoja[direccion].s = {
            fill: { patternType: 'solid', fgColor: { rgb: '000000' } },
            font: { bold: true, color: { rgb: 'FFFFFF' } },
            alignment: { horizontal: 'center', vertical: 'center' },
          };
        }

        const libro = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(libro, hoja, 'Cierres');

        XLSX.writeFile(libro, formatearNombreArchivo());

        toast.success('Excel exportado correctamente');

        mostrarModalExportar.value = false;
      } catch (error: any) {
        console.error('Error exportando cierres', error);

        toast.error(
          error.message ?? 'No se pudo exportar el Excel'
        );
      } finally {
        exportando.value = false;
      }
    }
    const opcionesTipoVenta: { value: TTipoVenta; label: string }[] = [
      { value: 'venta_normal', label: 'Venta normal' },
      { value: 'venta_cruzada', label: 'Venta cruzada' },
    ];

    const opcionesAsesor = computed(() =>
      asesores.value.map((a) => ({
        value: a.id_asesor,
        label: a.nombre_abrev || a.nombre,
      }))
    );
    // =========================================================
    // INICIALES
    // =========================================================

    function obtenerIniciales(
      nombre: string | null | undefined
    ): string {
      if (!nombre) return '-';

      const partes = nombre
        .trim()
        .split(/\s+/)
        .filter(Boolean);

      if (partes.length === 0) return '-';

      if (partes.length === 1) {
        return partes[0].slice(0, 2).toUpperCase();
      }

      return (partes[0][0] + partes[1][0]).toUpperCase();
    }

    // =========================================================
    // LISTAR ASESORES
    // =========================================================

    async function cargarAsesores() {
      if (!puedeFiltrarPorAsesor) return;

      cargandoAsesores.value = true;

      try {
        asesores.value = await listarAsesores();
      } catch (error: any) {
        console.error('Error cargando asesores', error);

        toast.error(
          error.message ?? 'No se pudieron cargar los asesores'
        );
      } finally {
        cargandoAsesores.value = false;
      }
    }

    // =========================================================
    // CARGAR REPORTE DE CIERRES
    // =========================================================

    /**
     * @param soloTabla true cuando solo cambia la página: muestra el
     * skeleton únicamente en la tabla y no toca las métricas.
     */
    async function cargarLeads(soloTabla = false) {
      const idPeticion = ++ultimaPeticion;

      if (soloTabla) {
        cargandoPagina.value = true;
      } else {
        cargandoLeads.value = true;
      }

      try {
        /**
         * AGENTE:
         * Siempre consulta únicamente sus propios cierres.
         *
         * ADMIN / OTROS ROLES:
         * Usa el asesor seleccionado.
         * Si no hay asesor seleccionado, consulta todos.
         */
        const idAgente = authStore.isAgent
          ? authStore.idEmploye
          : idAsesorSeleccionado.value;

        const respuesta = await obtenerReporteCierres({
          fecha_inicio: fechaInicio.value || null,
          fecha_fin: fechaFin.value || null,
          id_agente: idAgente ?? null,
          tipo_venta: tipoVenta.value || null,
          limit: LIMIT,
          offset: pagina.value * LIMIT,
        });

        // Llegó una respuesta más nueva mientras esperábamos: se descarta esta
        if (idPeticion !== ultimaPeticion) return;

        reporte.value = respuesta;

        // Si no hay ventas en dólares pero sí en soles, muestra soles
        if (!soloTabla) {
          const porMoneda = respuesta.por_moneda;
          if (porMoneda && porMoneda.USD.cierres === 0 && porMoneda.PEN.cierres > 0) {
            monedaBarras.value = 'PEN';
          }
        }
      } catch (error: any) {
        if (idPeticion !== ultimaPeticion) return;

        console.error('Error cargando reporte de cierres', error);

        toast.error(
          error.message ?? 'No se pudo cargar el reporte de cierres'
        );
      } finally {
        if (idPeticion === ultimaPeticion) {
          cargandoLeads.value = false;
          cargandoPagina.value = false;
        }
      }
    }

    // =========================================================
    // PAGINACIÓN: ACCIONES
    // =========================================================

    async function irAPagina(nueva: number) {
      if (cargandoLeads.value || cargandoPagina.value) return;
      if (nueva < 0 || nueva >= totalPaginas.value) return;
      if (nueva === pagina.value) return;

      pagina.value = nueva;
      await cargarLeads(true);
    }

    const paginaAnterior = () => irAPagina(pagina.value - 1);
    const paginaSiguiente = () => irAPagina(pagina.value + 1);

    // =========================================================
    // CAMBIAR ASESOR / TIPO VENTA / APLICAR / LIMPIAR
    // (cualquier cambio de filtro vuelve a la página 1)
    // =========================================================

    async function cambiarAsesor() {
      pagina.value = 0;
      await cargarLeads();
    }

    async function cambiarTipoVenta() {
      pagina.value = 0;
      await cargarLeads();
    }

    async function aplicarFiltros() {
      pagina.value = 0;
      await cargarLeads();
    }

    async function limpiarFiltros() {
      idAsesorSeleccionado.value = undefined;
      tipoVenta.value = '';
      fechaInicio.value = '';
      fechaFin.value = '';
      pagina.value = 0;

      await cargarLeads();
    }

    // =========================================================
    // INIT
    // =========================================================

    onMounted(async () => {
      if (puedeFiltrarPorAsesor) {
        await cargarAsesores();
      }

      await cargarLeads();
    });

    return {
      toast,
      authStore,

      reporte,
      filas,
      resumen,
      usd,
      pen,
      monedaBarras,
      barras,
      maxAsesor,
      maxProyecto,

      asesores,
      verLead,
      cargandoLeads,
      cargandoPagina,
      cargandoAsesores,

      puedeFiltrarPorAsesor,

      idAsesorSeleccionado,
      tipoVenta,
      fechaInicio,
      fechaFin,

      // Paginación
      pagina,
      totalRegistros,
      totalPaginas,
      desde,
      hasta,
      hayAnterior,
      haySiguiente,
      paginaAnterior,
      paginaSiguiente,
      verEmbudo,
      // Exportar
      mostrarModalExportar,
      exportando,
      exportIdAsesor,
      exportFechaInicio,
      exportFechaFin,
      abrirModalExportar,
      cerrarModalExportar,
      exportarExcel,

      formatearMonto,
      formatearMoneda,
      simboloMoneda,
      formatearDiaMes,
      porcentaje,
      obtenerIniciales,
      opcionesTipoVenta,
      opcionesAsesor,
      cargarLeads,
      cambiarAsesor,
      cambiarTipoVenta,
      aplicarFiltros,
      limpiarFiltros,
    };
  },
});