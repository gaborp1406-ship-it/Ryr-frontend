import { computed, defineComponent, onMounted, reactive, ref } from 'vue';
import { useToast } from 'vue-toastification';
import { useAuthStore } from '@/modules/auth/stores/auth.store';
import type { ILeadDiario, IListarOpcionesResponse, IListarProyectoResponse } from '../interfaces/lead.interface';
import { crearLead, listarLeadsDiarios, listarOpciones, listarProyectos } from '../actions/lead.action';
import ModalImportacion from '../components/modalimportacion.vue';
import FiltroSelect from '@/modules/common/components/FiltroSelect.vue';

export default defineComponent({
  components: { ModalImportacion, FiltroSelect },

  setup() {
    const toast = useToast();
    const authStore = useAuthStore();
    const nombreUsuarioActual = computed(() => authStore.username ?? 'Tú');
    const search = ref('');
    const opcionesFuente = ref<IListarOpcionesResponse[]>([]);
    const proyectos = ref<IListarProyectoResponse[]>([]);
    const totalHoy = ref(0);
    const asesorSeleccionado = ref<number | null>(null);
    const leads = ref<ILeadDiario[]>([]);
    const cargando = ref(true);
    const guardando = ref(false);
    const mostrarModalImportacion = ref(false);
    const itemsPorPagina = 7;
    const paginaActual = ref(1);

    const leadsFiltrados = computed(() => {
      const termino = search.value.trim().toLowerCase();

      if (!termino) {
        return leads.value;
      }

      return leads.value.filter((lead) => {
        return (
          lead.nombre_cliente?.toLowerCase().includes(termino) ||
          lead.dni_cliente?.toLowerCase().includes(termino) ||
          lead.telefono_cliente?.toLowerCase().includes(termino) ||
          lead.asesor?.toLowerCase().includes(termino) ||
          lead.proyecto?.toLowerCase().includes(termino) ||
          lead.fuente?.toLowerCase().includes(termino)
        );
      });
    });

    const totalPaginas = computed(() => {
      return Math.max(1, Math.ceil(leadsFiltrados.value.length / itemsPorPagina));
    });

    const leadsPaginados = computed(() => {
      const inicio = (paginaActual.value - 1) * itemsPorPagina;
      return leadsFiltrados.value.slice(inicio, inicio + itemsPorPagina);
    });

    // genera el arreglo de páginas a mostrar: 1 2 3 ... N (con elipsis)
    const paginasVisibles = computed(() => {
      const total = totalPaginas.value;
      const actual = paginaActual.value;
      const paginas: (number | string)[] = [];

      if (total <= 5) {
        for (let i = 1; i <= total; i++) paginas.push(i);
        return paginas;
      }

      paginas.push(1);

      if (actual > 3) {
        paginas.push('...');
      }

      const inicioRango = Math.max(2, actual - 1);
      const finRango = Math.min(total - 1, actual + 1);

      for (let i = inicioRango; i <= finRango; i++) {
        paginas.push(i);
      }

      if (actual < total - 2) {
        paginas.push('...');
      }

      paginas.push(total);

      return paginas;
    });

    const irAPagina = (pagina: number | string) => {
      if (typeof pagina !== 'number') return;
      paginaActual.value = pagina;
    };

    const irPaginaAnterior = () => {
      if (paginaActual.value > 1) {
        paginaActual.value--;
      }
    };

    const irPaginaSiguiente = () => {
      if (paginaActual.value < totalPaginas.value) {
        paginaActual.value++;
      }
    };
    // ================================================

    const cargarLeads = async () => {
      if (!authStore.idEmploye) {
        toast.error('No se encontró el trabajador de la sesión');
        return;
      }

      cargando.value = true;

      try {
        leads.value = await listarLeadsDiarios(authStore.idEmploye);
        totalHoy.value = leads.value.length;
        paginaActual.value = 1;
      } catch (error: any) {
        toast.error(error.message);
      } finally {
        cargando.value = false;
      }
    };

    // Se ejecuta cuando el modal termina de importar leads
    const onImportado = async () => {
      await cargarLeads();
    };

    const abrirImportacion = () => {
      mostrarModalImportacion.value = true;
    };

    const nuevoLead = reactive<{
      proyecto: number | '' | undefined;
      nombre: string;
      dni: string;
      telefono: string;
      fuente: number | '' | undefined;
    }>({
      proyecto: '',
      nombre: '',
      dni: '',
      telefono: '',
      fuente: '',
    });
    // Filtra el nombre: solo letras y espacios (nada de números)
    const onNombreInput = (event: Event) => {
      const input = event.target as HTMLInputElement;
      const valorLimpio = input.value.replace(/[0-9]/g, '');
      nuevoLead.nombre = valorLimpio;
    };
const opcionesProyecto = computed(() =>
  proyectos.value.map((p) => ({ value: p.id_proyecto, label: p.nombre }))
);

const opcionesFuenteSelect = computed(() =>
  opcionesFuente.value.map((o) => ({ value: o.id, label: o.nombre }))
);
    // Filtra el DNI: solo dígitos, máximo 10
    const onDniInput = (event: Event) => {
      const input = event.target as HTMLInputElement;
      const valorLimpio = input.value.replace(/\D/g, '').slice(0, 10);
      nuevoLead.dni = valorLimpio;
    };

    // Filtra el teléfono: solo dígitos, máximo 9, sin espacios
// Teléfono: peruano (empieza con 9 → 9 dígitos) o extranjero (con "+" o cualquier otro inicio → 7 a 15 dígitos)
const onTelefonoInput = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const raw = input.value;
  const esInternacional = raw.startsWith('+');
  const digitos = raw.replace(/\D/g, '');

  let valor: string;
  if (esInternacional) {
    valor = '+' + digitos.slice(0, 15);
  } else if (digitos.startsWith('9')) {
    valor = digitos.slice(0, 9);
  } else {
    valor = digitos.slice(0, 15);
  }

  nuevoLead.telefono = valor;
  input.value = valor; // mantiene el input sincronizado con lo filtrado
};

const telefonoValido = (tel: string): boolean => {
  if (tel.startsWith('+')) return /^\+\d{7,15}$/.test(tel); // internacional
  if (tel.startsWith('9')) return /^9\d{8}$/.test(tel);     // Perú
  return /^\d{7,15}$/.test(tel);                            // otros países
};
    // Validación final antes de guardar
    const validarFormulario = (): boolean => {
      const nombreRegex = /^[A-Za-zÁÉÍÓÚÑáéíóúñ\s]+$/;
      const dniRegex = /^\d{8,10}$/;
      

      if (!nombreRegex.test(nuevoLead.nombre.trim())) {
        toast.warning('El nombre no debe contener números');
        return false;
      }

      // DNI opcional: solo se valida el formato si se ingresó
      if (nuevoLead.dni && !dniRegex.test(nuevoLead.dni)) {
        toast.warning('El DNI debe tener entre 8 y 10 dígitos, sin letras ni espacios');
        return false;
      }

    if (!telefonoValido(nuevoLead.telefono)) {
  toast.warning(
    nuevoLead.telefono.startsWith('9')
      ? 'Los números peruanos (que empiezan con 9) deben tener exactamente 9 dígitos'
      : 'Teléfono inválido. Si es extranjero use +código de país (7 a 15 dígitos)'
  );
  return false;
}

      return true;
    };
    const fechaHoy = computed(() => {
      return new Date().toLocaleDateString('es-PE');
    });

    const fechaActual = computed(() => {
      return new Date().toLocaleDateString('es-PE', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      });
    });

    onMounted(async () => {
      try {
        const [opciones, proyectosData] = await Promise.all([
          listarOpciones(1),
          listarProyectos(1),
        ]);

        opcionesFuente.value = opciones;
        proyectos.value = proyectosData;

        await cargarLeads();
      } catch (error: any) {
        toast.error(error.message);
      }
    });

    const limpiarFormulario = () => {
      nuevoLead.proyecto = '';
      nuevoLead.nombre = '';
      nuevoLead.dni = '';
      nuevoLead.telefono = '';
      nuevoLead.fuente = '';
    };

    const guardarLead = async () => {
      if (guardando.value) return;

      if (!authStore.idEmploye) {
        toast.error('No se encontró el usuario de sesión');
        return;
      }

      if (!nuevoLead.proyecto) {
        toast.warning('Seleccione un proyecto');
        return;
      }

      if (!nuevoLead.nombre) {
        toast.warning('Ingrese nombre del cliente');
        return;
      }

      if (!nuevoLead.fuente) {
        toast.warning('Seleccione una fuente');
        return;
      }
      if (!nuevoLead.telefono) {
        toast.warning('Ingrese teléfono');
        return;
      }

      if (!validarFormulario()) return;

      guardando.value = true;

      try {
        const payload = {
          id_asesor: authStore.idEmploye,
          id_proyecto: Number(nuevoLead.proyecto),
          nombre_cliente: nuevoLead.nombre,
          dni_cliente: nuevoLead.dni || null,
          telefono_cliente: nuevoLead.telefono,
          id_fuente: Number(nuevoLead.fuente),
          usuario_creacion: authStore.idEmploye,
        };

        const result = await crearLead(payload);

        switch (result.accion) {
          // 1. MISMO PROYECTO - YA EXISTE LEAD ACTIVO
          case 'ALERTA':
            toast.warning(
              result.mensaje ||
              'Este cliente ya tiene un lead activo para este proyecto.'
            );
            limpiarFormulario();
            break;

          // 2. OTRO PROYECTO - SE CREÓ EL NUEVO LEAD
          case 'CREADO_NUEVO_PROYECTO':
            toast.info(
              result.mensaje ||
              'Lead creado. El cliente ya tenía otra oportunidad activa.'
            );
            limpiarFormulario();
            await cargarLeads();
            break;

          // 3. ASESOR ANTERIOR NO ACTIVO - NO SE CREÓ, QUEDA NOTIFICACIÓN PARA DERIVAR
          case 'PENDIENTE_ASESOR_NO_ACTIVO':
            toast.warning(
              result.mensaje ||
              'El asesor que atiende actualmente al cliente no se encuentra activo. El lead queda pendiente de registro.'
            );
            // Los datos quedaron en la notificación "Derivar lead": se limpia el formulario
            limpiarFormulario();
            break;

          // 4. NO HAY ASESORES ACTIVOS - QUEDA NOTIFICACIÓN PARA DERIVAR
          case 'SIN_ASESOR_ACTIVO':
            toast.warning(
              result.mensaje ||
              'No hay asesores activos en este momento.'
            );
            // Los datos quedaron en la notificación "Derivar lead": se limpia el formulario
            limpiarFormulario();
            break;

          // 4. NUEVO LEAD NORMAL
          case 'CREADO':
            toast.success(
              result.mensaje || 'Lead creado correctamente'
            );
            limpiarFormulario();
            await cargarLeads();
            break;

          default:
            toast.warning(
              result.mensaje || 'No se pudo determinar el resultado del registro.'
            );
            break;
        }
      } catch (error: any) {
        console.error('Error al guardar lead:', error);

        toast.error(
          error?.message || 'Error al procesar el lead'
        );
      } finally {
        guardando.value = false;
      }
    };

    return {
      toast,
      authStore,
      asesorSeleccionado,
      search,
      totalHoy,
opcionesProyecto,
opcionesFuenteSelect,
      onNombreInput,
      onDniInput,
      onTelefonoInput,
      leads,
      cargando,
      guardando,
      nuevoLead,
      opcionesFuente,
      proyectos,
      fechaHoy,
      fechaActual,
      guardarLead,

      leadsPaginados,
      paginaActual,
      totalPaginas,
      paginasVisibles,
      irAPagina,
      nombreUsuarioActual,
      irPaginaAnterior,
      irPaginaSiguiente,

      // importación masiva
      mostrarModalImportacion,
      abrirImportacion,
      onImportado,
    };
  },
});