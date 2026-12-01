import { defineComponent, ref, onMounted } from 'vue';
import { useToast } from 'vue-toastification';
import { useAuthStore } from '@/modules/auth/stores/auth.store';

import { useRouter } from 'vue-router';
import type {
  ILeadPorEtapaActual,
} from '../interfaces/lead.interface';

import {
  obtenerLeadsPorEtapaActual,
  exportarCierres,
} from '../actions/lead.action';
import type { IListarAsesoresResponse } from '@/modules/clients/interfaces/clients.interface';
import { listarAsesores } from '@/modules/clients/actions/clients.action';

export default defineComponent({
  setup() {
    const toast = useToast();
    const authStore = useAuthStore();
    const router = useRouter();

    const leads = ref<ILeadPorEtapaActual[]>([]);
    const asesores = ref<IListarAsesoresResponse[]>([]);

    const cargandoLeads = ref(true);
    const cargandoAsesores = ref(false);

    const reabriendoId = ref<number | null>(null);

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

        const filas = cierres.map((c) => ({
          'Fecha ingreso': c.fecha_ingreso ?? '',
          'Nombre': c.nombre ?? '',
          'DNI': c.dni ?? '',
          'Celular': c.celular ?? '',
          'Proyecto': c.proyecto ?? '',
          'Asesor': c.asesor ?? '',
          'Forma de pago': c.forma_pago ?? '',
          'Fuente': c.fuente ?? '',
          'Fecha de cierre': c.fecha_cierre ?? '',
        }));

        const hoja = XLSX.utils.json_to_sheet(filas);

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
        ];

        // Alto de la fila del encabezado
        hoja['!rows'] = [{ hpt: 24 }];

        // Encabezado: fondo negro y letras blancas
        const totalColumnas = Object.keys(filas[0]).length;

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
    // CARGAR LEADS
    // =========================================================

    async function cargarLeads() {
      cargandoLeads.value = true;

      try {
        /**
         * AGENTE:
         * Siempre consulta únicamente sus propios leads.
         *
         * ADMIN / OTROS ROLES:
         * Usa el asesor seleccionado.
         * Si no hay asesor seleccionado, consulta todos.
         */
        const idAgente = authStore.isAgent
          ? authStore.idEmploye
          : idAsesorSeleccionado.value;

        leads.value = await obtenerLeadsPorEtapaActual(
          7,
          idAgente,
          fechaInicio.value || undefined,
          fechaFin.value || undefined
        );
      } catch (error: any) {
        console.error(
          'Error cargando leads por etapa actual',
          error
        );

        toast.error(
          error.message ?? 'No se pudieron cargar los leads'
        );
      } finally {
        cargandoLeads.value = false;
      }
    }

    // =========================================================
    // CAMBIAR ASESOR
    // =========================================================

    async function cambiarAsesor() {
      await cargarLeads();
    }

    // =========================================================
    // CAMBIAR FECHAS
    // =========================================================

    async function aplicarFiltros() {
      await cargarLeads();
    }

    // =========================================================
    // LIMPIAR FILTROS
    // =========================================================

    async function limpiarFiltros() {
      idAsesorSeleccionado.value = undefined;
      fechaInicio.value = '';
      fechaFin.value = '';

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

      leads,
      asesores,
      verLead,
      cargandoLeads,
      cargandoAsesores,
      reabriendoId,

      puedeFiltrarPorAsesor,

      idAsesorSeleccionado,
      fechaInicio,
      fechaFin,

      // Exportar
      mostrarModalExportar,
      exportando,
      exportIdAsesor,
      exportFechaInicio,
      exportFechaFin,
      abrirModalExportar,
      cerrarModalExportar,
      exportarExcel,

      obtenerIniciales,

      cargarLeads,
      cambiarAsesor,
      aplicarFiltros,
      limpiarFiltros,
    };
  },
});