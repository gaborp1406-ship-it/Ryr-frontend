import {
  computed,
  defineComponent,
  nextTick,
  onMounted,
  ref,
  watch,
} from 'vue';
import { useRouter } from 'vue-router';
// 📸 NUEVO
import { toCanvas } from 'html-to-image';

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
import { contarLeadsCierreGeneralDashboard, listarProyectosCierrePorAsesorDashboard, type IProyectoCierreAsesor } from '../actions/dashboardComercial.js';
import ModalExportarLeads from './ModalExportarLeads.vue';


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
  fase?: 1 | 2; // 👈 agrega esta línea
  ruta?: 'closing' | 'desisted'; // 👈 nuevo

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

// =============================================================
// 📸 CONFIG + HELPERS PARA DESCARGAR EL DASHBOARD COMO IMAGEN
// =============================================================

// Medida pedida: 50,8 × 28,58 cm (16:9)
const IMG_CM_ANCHO = 50.8;
const IMG_CM_ALTO = 28.58;

// Resolución de salida. 200 DPI => 4000 × 2250 px.
// Súbelo a 300 para más calidad (6000 × 3375 px, archivo más pesado).
const IMG_DPI = 200;

const IMG_PX_ANCHO = Math.round((IMG_CM_ANCHO / 2.54) * IMG_DPI);
const IMG_PX_ALTO = Math.round((IMG_CM_ALTO / 2.54) * IMG_DPI);

// ---------- Lámina de la pestaña GENERAL (diseño propio) ----------
// La lámina arranca con este ancho (1920 = textos pequeños y aireados) y se AJUSTA SOLA a proporción 16:9:
// si el contenido queda más alto que 16:9, se ensancha hasta que calce
// exacto con 50,8 × 28,58 cm (sin franjas vacías a los lados).
// Un ancho base menor hace que los textos se vean más grandes en la imagen.
const SLIDE_ANCHO_BASE = 1920;
const SLIDE_RATIO = IMG_CM_ANCHO / IMG_CM_ALTO; // 16:9 aprox.
const SLIDE_FONDO = '#f8faf9';

// true  => las imágenes se descargan SIN fondo (PNG transparente)
// false => las imágenes llevan el fondo gris claro de siempre
const FONDO_TRANSPARENTE = true;

// Logo opcional arriba a la derecha de la lámina (mismo origen, ej: '/logo.png').
// Déjalo vacío '' para no mostrar logo.
const LOGO_SLIDE = '';

// ---------- Captura genérica (pestañas Comercial / Contactabilidad / Cierres) ----------
// La captura genérica también se AUTOAJUSTA a 16:9: parte de este ancho y lo
// va corrigiendo hasta que el contenido llene exacto 50,8 × 28,58 cm.
const CAPTURA_ANCHO_BASE = 1800;
const CAPTURA_ANCHO_MIN = 1300;
const CAPTURA_ANCHO_MAX = 3200;
// Factor de agrandado de textos SOLO durante la captura genérica.
const CAPTURA_BOOST_TEXTO = 1.25;
const CAPTURA_FONDO = '#f8faf9';

// Una "fila" de lista (barra + dato) mide menos que esto (px). Sirve para no
// confundir una tarjeta KPI en 0 con una fila de lista en 0.
const CAPTURA_ALTO_MAX_FILA = 95;

const esperar = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

// Agranda todos los textos del contenedor y devuelve una función para restaurarlos.
// Se leen TODOS los tamaños primero y luego se escriben, para que no se multipliquen entre sí.
const agrandarTextos = (raiz: HTMLElement, factor: number): (() => void) => {
  const nodos: HTMLElement[] = [
    raiz,
    ...Array.from(raiz.querySelectorAll<HTMLElement>('*')),
  ].filter((n) => !(n instanceof SVGElement));

  const lecturas = nodos.map((n) => ({
    nodo: n,
    original: n.style.fontSize,
    px: parseFloat(getComputedStyle(n).fontSize) || 0,
  }));

  lecturas.forEach(({ nodo, px }) => {
    if (px > 0) nodo.style.fontSize = `${(px * factor).toFixed(2)}px`;
  });

  return () => {
    lecturas.forEach(({ nodo, original }) => {
      nodo.style.fontSize = original;
    });
  };
};

// ---------------------------------------------------------------------------
// 🧹 Quita los scrolls internos / alturas fijas que recortan el contenido.
// Detecta cualquier contenedor cuyo contenido es más alto que él mismo
// (aunque use CSS propio y no clases de Tailwind) y lo deja crecer libre.
// ---------------------------------------------------------------------------
const liberarScrolls = (raiz: HTMLElement): (() => void) => {
  const cambios: {
    nodo: HTMLElement;
    overflow: string;
    overflowY: string;
    maxHeight: string;
    height: string;
  }[] = [];

  Array.from(raiz.querySelectorAll<HTMLElement>('*'))
    .filter((n) => !(n instanceof SVGElement))
    .forEach((n) => {
      const oy = getComputedStyle(n).overflowY;
      if (oy === 'visible' || oy === 'clip') return;

      if (n.scrollHeight > n.clientHeight + 2) {
        cambios.push({
          nodo: n,
          overflow: n.style.overflow,
          overflowY: n.style.overflowY,
          maxHeight: n.style.maxHeight,
          height: n.style.height,
        });
      }
    });

  cambios.forEach(({ nodo }) => {
    nodo.style.overflow = 'visible';
    nodo.style.maxHeight = 'none';
    nodo.style.height = 'auto';
  });

  return () => {
    cambios.forEach(({ nodo, overflow, overflowY, maxHeight, height }) => {
      nodo.style.overflow = overflow;
      nodo.style.overflowY = overflowY;
      nodo.style.maxHeight = maxHeight;
      nodo.style.height = height;
    });
  };
};

// ---------------------------------------------------------------------------
// 🧹 Oculta buscadores / selects (no aportan nada en una imagen).
// Sube por el árbol para ocultar también el "contenedor vacío" del input
// (el recuadro redondeado con la lupa, por ejemplo).
// ---------------------------------------------------------------------------
const ocultarControles = (raiz: HTMLElement): (() => void) => {
  const ocultos: { nodo: HTMLElement; display: string }[] = [];

  raiz.querySelectorAll<HTMLElement>('input, select, textarea').forEach((c) => {
    let nodo: HTMLElement = c;

    while (
      nodo.parentElement &&
      nodo.parentElement !== raiz &&
      (nodo.parentElement.textContent || '').trim() === ''
    ) {
      nodo = nodo.parentElement;
    }

    ocultos.push({ nodo, display: nodo.style.display });
  });

  ocultos.forEach(({ nodo }) =>
    nodo.style.setProperty('display', 'none', 'important'),
  );

  return () => {
    ocultos.forEach(({ nodo, display }) => {
      nodo.style.removeProperty('display');
      if (display) nodo.style.display = display;
    });
  };
};

// ---------------------------------------------------------------------------
// 🫥 Quita el FONDO GRIS de página que traen los dashboards hijos por dentro
// (el que se ve "entre" las tarjetas). Solo toca fondos grises que NO estén
// dentro de una tarjeta blanca, así las cajitas internas (ej: "Total") se quedan.
// ---------------------------------------------------------------------------
const FONDOS_GRISES_PAGINA = [
  'rgb(248, 250, 249)', // #f8faf9
  'rgb(248, 250, 252)', // slate-50
  'rgb(249, 250, 251)', // gray-50
];

const quitarFondosGrises = (raiz: HTMLElement): (() => void) => {
  const cambios: { nodo: HTMLElement; background: string; backgroundColor: string }[] = [];

  const estaDentroDeTarjetaBlanca = (nodo: HTMLElement): boolean => {
    let p = nodo.parentElement;

    while (p && p !== raiz) {
      const bg = getComputedStyle(p).backgroundColor;
      if (bg === 'rgb(255, 255, 255)') return true;
      p = p.parentElement;
    }

    return false;
  };

  raiz.querySelectorAll<HTMLElement>('*').forEach((n) => {
    if (n instanceof SVGElement) return;

    const bg = getComputedStyle(n).backgroundColor;
    if (!FONDOS_GRISES_PAGINA.includes(bg)) return;
    if (estaDentroDeTarjetaBlanca(n)) return;

    cambios.push({
      nodo: n,
      background: n.style.background,
      backgroundColor: n.style.backgroundColor,
    });
  });

  cambios.forEach(({ nodo }) => {
    nodo.style.setProperty('background-color', 'transparent', 'important');
  });

  return () => {
    cambios.forEach(({ nodo, background, backgroundColor }) => {
      nodo.style.removeProperty('background-color');
      if (background) nodo.style.background = background;
      if (backgroundColor) nodo.style.backgroundColor = backgroundColor;
    });
  };
};

// ---------------------------------------------------------------------------
// 🧹 Oculta las FILAS DE LISTA cuyo dato es 0 (ej: fuentes con 0 leads).
// Funciona leyendo el DOM, así sirve para los 3 dashboards hijos sin tocarlos.
// Una fila se oculta solo si: tiene una etiqueta de texto, tiene al menos un
// número y TODOS sus números son 0. Las tarjetas KPI (más altas) no se tocan.
// ---------------------------------------------------------------------------
const RE_NUM = /^[\d.,]+%?$/;
const RE_CERO = /^0+(?:[.,]0+)?%?$/;
const RE_ORDINAL = /^(?:0\d|\d+\.)$/; // "01", "08", "1." (numeración de ranking)

const tokensDe = (nodo: HTMLElement): string[] => {
  const salida: string[] = [];
  const walker = document.createTreeWalker(nodo, NodeFilter.SHOW_TEXT);
  let t = walker.nextNode();

  while (t) {
    const s = (t.textContent || '').replace(/\s+/g, ' ').trim();
    if (s) salida.push(s);
    t = walker.nextNode();
  }

  return salida;
};

const esFilaEnCero = (fila: HTMLElement): boolean => {
  const tokens = tokensDe(fila);

  const hayEtiqueta = tokens.some((t) => !RE_NUM.test(t));
  if (!hayEtiqueta) return false;

  const numeros = tokens.filter((t) => RE_NUM.test(t) && !RE_ORDINAL.test(t));
  if (!numeros.length) return false;

  // textos tipo "0% del proyecto líder"
  const porcentajes = tokens
    .filter((t) => /^\d[\d.,]*%\s/.test(t))
    .map((t) => t.split(/\s/)[0]);

  return (
    numeros.every((t) => RE_CERO.test(t)) &&
    porcentajes.every((t) => RE_CERO.test(t))
  );
};

// Normaliza un texto (minúsculas, sin tildes) para comparar nombres
const normalizarTexto = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

// Una fila es "de asesor" si alguno de sus textos coincide con el nombre de un asesor.
// Esas filas NUNCA se ocultan, aunque estén en 0.
const esFilaDeAsesor = (fila: HTMLElement, nombres: string[]): boolean => {
  if (!nombres.length) return false;

  return tokensDe(fila).some((tk) => {
    if (RE_NUM.test(tk)) return false;

    const t = normalizarTexto(tk);
    if (t.length < 5) return false;

    return nombres.some((n) => n.length >= 5 && (n.includes(t) || t.includes(n)));
  });
};

const ocultarFilasEnCero = (
  raiz: HTMLElement,
  nombresAsesores: string[] = [],
): (() => void) => {
  const protegidos = nombresAsesores.map(normalizarTexto).filter(Boolean);
  const hojas: HTMLElement[] = [];
  const walker = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  let t = walker.nextNode();

  while (t) {
    const s = (t.textContent || '').replace(/\s+/g, ' ').trim();
    if (s && RE_CERO.test(s) && t.parentElement) hojas.push(t.parentElement);
    t = walker.nextNode();
  }

  const filas = new Set<HTMLElement>();

  hojas.forEach((hoja) => {
    let a: HTMLElement | null = hoja;

    while (a && a !== raiz) {
      const padre: HTMLElement | null = a.parentElement;
      if (!padre || padre === raiz) break;

      if (a.getBoundingClientRect().height > CAPTURA_ALTO_MAX_FILA) break;

      const claseA = a.getAttribute('class');
      const actual: HTMLElement = a;

      const hayHermanos = Array.from(padre.children).some(
        (h) =>
          h !== actual &&
          h.tagName === actual.tagName &&
          h.getAttribute('class') === claseA,
      );

      const tieneEtiqueta = tokensDe(actual).some((tk) => !RE_NUM.test(tk));

      if (hayHermanos && tieneEtiqueta) {
        if (esFilaEnCero(actual) && !esFilaDeAsesor(actual, protegidos)) {
          filas.add(actual);
        }
        break;
      }

      a = padre;
    }
  });

  const lista = Array.from(filas).map((nodo) => ({
    nodo,
    display: nodo.style.display,
  }));

  lista.forEach(({ nodo }) =>
    nodo.style.setProperty('display', 'none', 'important'),
  );

  return () => {
    lista.forEach(({ nodo, display }) => {
      nodo.style.removeProperty('display');
      if (display) nodo.style.display = display;
    });
  };
};

const textoFechaGeneracion = (): string => {
  const ahora = new Date();
  const fecha = ahora.toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const hora = ahora.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return `Generado el ${fecha} · ${hora}`;
};

// ---- CRC32 (necesario para insertar el chunk pHYs en el PNG) ----
const TABLA_CRC = (() => {
  const tabla = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tabla[n] = c >>> 0;
  }
  return tabla;
})();

const crc32 = (datos: Uint8Array): number => {
  let c = 0xffffffff;
  for (let i = 0; i < datos.length; i++) {
    c = TABLA_CRC[(c ^ datos[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
};

// Inserta los DPI en el PNG para que al abrirlo/imprimirlo mida 50,8 × 28,58 cm
const agregarDpiAPng = async (blob: Blob, dpi: number): Promise<Blob> => {
  const original = new Uint8Array(await blob.arrayBuffer());
  const pxPorMetro = Math.round(dpi / 0.0254);

  // chunk pHYs: longitud(4) + tipo(4) + datos(9) + crc(4) = 21 bytes
  const chunk = new Uint8Array(21);
  const vista = new DataView(chunk.buffer);
  vista.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  vista.setUint32(8, pxPorMetro);
  vista.setUint32(12, pxPorMetro);
  chunk[16] = 1; // unidad: metros
  vista.setUint32(17, crc32(chunk.subarray(4, 17)));

  // 8 bytes de firma PNG + 25 bytes del chunk IHDR = 33
  const salida = new Uint8Array(original.length + chunk.length);
  salida.set(original.subarray(0, 33), 0);
  salida.set(chunk, 33);
  salida.set(original.subarray(33), 33 + chunk.length);

  return new Blob([salida.buffer as ArrayBuffer], { type: 'image/png' });
};

// Crea el lienzo final con la medida exacta (50,8 × 28,58 cm)
const crearLienzoSalida = (fondo: string | null) => {
  const salida = document.createElement('canvas');
  salida.width = IMG_PX_ANCHO;
  salida.height = IMG_PX_ALTO;

  const ctx = salida.getContext('2d');
  if (!ctx) throw new Error('No se pudo crear el lienzo de la imagen.');

  // fondo = null => PNG transparente (no se pinta nada)
  if (fondo) {
    ctx.fillStyle = fondo;
    ctx.fillRect(0, 0, salida.width, salida.height);
  }

  return { salida, ctx };
};

// Convierte el lienzo a PNG con DPI y dispara la descarga
const descargarLienzoPng = async (lienzo: HTMLCanvasElement, nombre: string) => {
  const blobBase = await new Promise<Blob | null>((resolve) =>
    lienzo.toBlob(resolve, 'image/png'),
  );
  if (!blobBase) throw new Error('No se pudo generar el PNG.');

  const blobFinal = await agregarDpiAPng(blobBase, IMG_DPI);

  const url = URL.createObjectURL(blobFinal);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};

const formatearFecha = (f: string): string => {
  const [y, m, d] = f.split('-');
  return `${d}/${m}/${y}`;
};
// Devuelve YYYY-MM-DD usando la hora LOCAL (toISOString usaría UTC y
// podría correr el día en Perú por la zona horaria)
const aISOFecha = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dia}`;
};

// Primer y último día del mes actual.
// new Date(año, mes + 1, 0) devuelve el último día real del mes,
// así que respeta meses de 28, 29 (bisiesto), 30 y 31 días.
const rangoMesActual = (): { inicio: string; fin: string } => {
  const hoy = new Date();
  const primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  const ultimoDia = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);

  return { inicio: aISOFecha(primerDia), fin: aISOFecha(ultimoDia) };
};

export default defineComponent({
  name: 'DashboardAllView',

  components: {
    DashboardComercial,
    DashboardContactabilidad,
    DashboardCierre,
    // ✨ NUEVO
    DashboardAnalistaIA,
    ModalExportarLeads
  },

  setup() {
    // =========================================================
    // AUTH STORE
    // =========================================================
    const authStore = useAuthStore();

    const router = useRouter();

    const irAClientesPorFase = (fase: 1 | 2) => {
      router.push({ name: 'clients', query: { fase: String(fase) } });
    };
    const esAgent = computed(() => authStore.isAgent);
    const esDerivador = computed(() => authStore.isDerivador);
    const idEmpleadoDelAgent = computed(() => authStore.idEmploye);

    const activeTab = ref<DashboardTab>('general');
    const exportarAbierto = ref(false);

    // ✨ NUEVO: panel del analista IA (abierto/cerrado)
    const iaAbierta = ref(false);

    // 📸 estado de la captura de imagen
    const capturaRef = ref<HTMLElement | null>(null);
    const slideRef = ref<HTMLElement | null>(null);
    const renderSlide = ref(false); // dibuja la lámina fuera de pantalla solo al capturar
    const descargandoImagen = ref(false);
    const capturando = ref(false);
    const anchoCaptura = ref<number | null>(null);
    const fechaGeneracion = ref('');

    // 📸 tamaño de la lámina (se ajusta solo para llenar 16:9)
    const slideAncho = ref(SLIDE_ANCHO_BASE);
    const slideEstilo = computed(() => ({
      width: `${slideAncho.value}px`,
      minHeight: `${Math.round(slideAncho.value / SLIDE_RATIO)}px`,
    }));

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
      cierres: 'Dashboard de Proyección de Cierre',
    };

    const tituloActivo = computed(
      () => titulosPorTab[activeTab.value],
    );

    // =========================================================
    // FILTRO DE FECHAS
    // =========================================================
    const mesActual = rangoMesActual();

    const fechaInicio = ref<string>(mesActual.inicio);
    const fechaFin = ref<string>(mesActual.fin);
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

    // 📸 textos de periodo y asesor (salen en el título de la imagen)
    const periodoTexto = computed(() => {
      if (fechaInicio.value && fechaFin.value) {
        return `Del ${formatearFecha(fechaInicio.value)} al ${formatearFecha(fechaFin.value)}`;
      }
      if (fechaInicio.value) return `Desde ${formatearFecha(fechaInicio.value)}`;
      if (fechaFin.value) return `Hasta ${formatearFecha(fechaFin.value)}`;
      return 'Todo el periodo';
    });

    const asesorTexto = computed(() => {
      if (esAgent.value) return 'Mis datos';

      if (idAsesor.value) {
        return (
          asesores.value.find((a) => String(a.id_asesor) === idAsesor.value)
            ?.asesor ?? `Asesor ${idAsesor.value}`
        );
      }

      return 'Todos los asesores';
    });

    const resumenFiltros = computed(
      () => `${periodoTexto.value} · ${asesorTexto.value}`,
    );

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

    // ✅ contadores que vienen de las 2 APIs nuevas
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

    // 📸 Desistimientos de AMBAS etapas (para la lámina), independientes del mini-tab de pantalla
    const desistCandidatos = ref<Desistimiento[]>([]); // etapa 3
    const desistOportunidad = ref<Desistimiento[]>([]); // etapa 8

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
        fase: 1, // 👈
      },
      {
        label: 'Oportunidades',
        value: totalOportunidades.value.toString(),
        trend: 0,
        description: 'Leads de segunda fase',
        icon: 'target',
        colorClass: 'kpi-black',
        fase: 2, // 👈
      },
      // ✅ NUEVO
      {
        label: 'Desistidos',
        value: totalDesistidos.value.toString(),
        trend: 0,
        description: 'Total de desistimientos',
        icon: 'x',
        colorClass: 'kpi-red',
        ruta: 'desisted', // 👈
      },
      // ✅ NUEVO
      {
        label: 'Cierres',
        value: totalCierresApi.value.toString(),
        trend: 0,
        description: 'Leads en cierre',
        icon: 'flag',
        colorClass: 'kpi-teal',
        ruta: 'closing', // 👈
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
    const irAKpi = (card: Kpi) => {
      if (card.fase) return irAClientesPorFase(card.fase);
      if (card.ruta) router.push({ name: card.ruta });
    };
    const leadsPorEtapaVista = computed(() => {
      return etapasOrdenadas.value.map((etapa) => ({
        id: etapa.id_etapa,
        nombre: etapa.etapa,
        valor: etapa.cantidad,
        color:
          coloresEtapas[etapa.id_etapa],
      }));
    });

    // 📸 En la lámina NO se muestran las etapas con 0
    const slideEtapas = computed(() =>
      leadsPorEtapaVista.value.filter((e) => e.valor > 0),
    );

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

    // =========================================================
    // 🏁 DETALLE DE CIERRES (hover en el KPI "Cierres")
    // =========================================================
    const cierresDetalle = ref<IProyectoCierreAsesor[]>([]);
    const cargandoCierres = ref(false);
    const errorCierres = ref('');

    // Filtros con los que se cargó el dashboard por última vez
    let filtrosAplicados = { inicio: '', fin: '', asesor: null as number | null };
    let claveCierresCargada = '';

    const cargarCierresDetalle = async () => {
      const { inicio, fin, asesor } = filtrosAplicados;
      const ids = asesor !== null ? [asesor] : asesores.value.map((a) => a.id_asesor);

      // Si aún no cargan los asesores, no cachea; reintenta en el próximo hover
      if (!ids.length) return;

      const clave = `${inicio}|${fin}|${ids.join(',')}`;
      if (clave === claveCierresCargada || cargandoCierres.value) return;

      try {
        cargandoCierres.value = true;
        errorCierres.value = '';

        const resultados = await Promise.allSettled(
          ids.map((id) =>
            listarProyectosCierrePorAsesorDashboard({
              idAsesor: id,
              fechaInicio: inicio || undefined,
              fechaFin: fin || undefined,
            }),
          ),
        );

        cierresDetalle.value = resultados.flatMap((r) =>
          r.status === 'fulfilled' && Array.isArray(r.value) ? r.value : [],
        );

        if (resultados.every((r) => r.status === 'rejected')) {
          errorCierres.value = 'No se pudo cargar el detalle de cierres.';
        } else {
          claveCierresCargada = clave;
        }
      } finally {
        cargandoCierres.value = false;
      }
    };

    // Agrupado por ASESOR, con el desglose por proyecto
    const cierresPorAsesor = computed(() => {
      const mapa = new Map<
        string,
        { id: string; nombre: string; total: number; proyectos: { nombre: string; cantidad: number }[] }
      >();

      cierresDetalle.value.forEach((x) => {
        const cantidad = Number(x.cantidad_leads_cierre || 0);
        if (cantidad <= 0) return;

        const clave = String(x.asesor);

        const item =
          mapa.get(clave) ??
          { id: clave, nombre: x.asesor, total: 0, proyectos: [] };

        item.total += cantidad;
        item.proyectos.push({ nombre: x.proyecto, cantidad });
        mapa.set(clave, item);
      });

      const lista = [...mapa.values()].sort((a, b) => b.total - a.total);
      const maximo = Math.max(1, ...lista.map((x) => x.total));

      return lista.map((x) => ({
        ...x,
        percent: Math.max((x.total / maximo) * 100, 6),
        proyectos: x.proyectos.sort((a, b) => b.cantidad - a.cantidad),
      }));
    });

    const totalCierresDetalle = computed(() =>
      cierresPorAsesor.value.reduce((t, x) => t + x.total, 0),
    );
    // Suma todos los días del rango para un tipo y estado
    const totalActividad = (tipo: number, estado: number): number =>
      actividades.value
        .filter(
          (x) =>
            Number(x.id_tipo_actividad) === tipo &&
            Number(x.estado) === estado,
        )
        .reduce((total, x) => total + Number(x.cantidad || 0), 0);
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
        subtitulo: 'Total',
        tipo: 12,
        estado: 13,
        color: '#0a0a0a',
        colorIcono: '#0a0a0a',
      },
      {
        key: 'videollamadas_pendientes',
        titulo: 'Videollamadas Agendadas',
        subtitulo: 'Total',
        tipo: 11,
        estado: 13,
        color: '#0a0a0a',
        colorIcono: '#0a0a0a',
      },
      {
        key: 'visitas_realizadas',
        titulo: 'Visitas Realizadas',
        subtitulo: 'Total',
        tipo: 12,
        estado: 14,
        color: '#2d8c4a',
        colorIcono: '#2d8c4a',
      },
      {
        key: 'videollamadas_realizadas',
        titulo: 'Videollamadas Realizadas',
        subtitulo: 'Total',
        tipo: 11,
        estado: 14,
        color: '#2d8c4a',
        colorIcono: '#2d8c4a',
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
    // DESISTIMIENTOS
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

    // 📸 Bloque de desistimientos por etapa para la lámina
    // (todos los motivos CON datos: los que tienen 0 no se muestran)
    const armarBloqueDesistimiento = (
      key: string,
      titulo: string,
      etapa: number,
      lista: Desistimiento[],
    ) => {
      const filas = lista
        .filter((x) => Number(x.id_etapa) === etapa)
        .filter((x) => Number(x.cantidad || 0) > 0)
        .sort((a, b) => Number(b.cantidad) - Number(a.cantidad));

      const total = filas.reduce((t, x) => t + Number(x.cantidad || 0), 0);

      return {
        key,
        titulo,
        total,
        filas: filas.map((x) => ({
          ...x,
          cantidad: Number(x.cantidad || 0),
          pct: total > 0 ? (Number(x.cantidad || 0) / total) * 100 : 0,
        })),
      };
    };

    const slideDesistimientos = computed(() => [
      armarBloqueDesistimiento('cand', 'Candidatos', 3, desistCandidatos.value),
      armarBloqueDesistimiento('opor', 'Oportunidad', 8, desistOportunidad.value),
    ]);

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

    // 📸 En la lámina NO se muestran los proyectos con 0
    const slideProyectos = computed(() =>
      leadsPorProyectoVista.value.filter((x) => x.cantidad > 0),
    );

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

    // 📸 En la lámina salen TODOS los asesores (aunque tengan 0), de mayor a menor (realizadas)
    const slideReasignados = computed(() =>
      [...reasignadosPorAsesor.value]
        .sort(
          (a, b) =>
            b.realizadas - a.realizadas || a.nombre.localeCompare(b.nombre),
        ),
    );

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
        filtrosAplicados = { inicio: inicio ?? '', fin: fin ?? '', asesor };
        claveCierresCargada = ''; // fuerza recarga del detalle en el próximo hover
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
          desistCandResponse,      // 📸 nuevo (etapa 3, para la lámina)
          desistOporResponse,      // 📸 nuevo (etapa 8, para la lámina)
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

          // ✅ total de desistimientos (sin idEtapa = candidatos + oportunidad)
          contarTotalDesistimientos({
            fechaInicio: inicio,
            fechaFin: fin,
            idAsesor: asesor,
          }),

          // ✅ leads en cierre
          contarLeadsCierreGeneralDashboard({
            fechaInicio: inicio,
            fechaFin: fin,
            idAsesor: asesor,
          }),

          // 📸 desistimientos de CANDIDATOS (etapa 3)
          contarDesistimientosDashboard(3, inicio, fin, asesor),

          // 📸 desistimientos de OPORTUNIDAD (etapa 8)
          contarDesistimientosDashboard(8, inicio, fin, asesor),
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

        desistCandidatos.value = Array.isArray(desistCandResponse)
          ? desistCandResponse
          : [];

        desistOportunidad.value = Array.isArray(desistOporResponse)
          ? desistOporResponse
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
      const { inicio, fin } = rangoMesActual();
      fechaInicio.value = inicio;
      fechaFin.value = fin;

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
    const subtituloActividad = computed(() =>
      fechaInicio.value || fechaFin.value ? 'Rango seleccionado' : 'Total general',
    );

    // =========================================================
    // 📸 DESCARGAR DASHBOARD COMO IMAGEN (50,8 × 28,58 cm)
    //
    // - Pestaña GENERAL  -> lámina de diseño propio (ancho y alto autoajustados a 16:9,
    //                       con los datos que tienen valor) ajustada y centrada en 50,8 × 28,58 cm
    // - Resto de pestañas -> captura genérica del contenido con textos agrandados,
    //                       sin filas en 0, sin scrolls internos y SIN recortes
    // =========================================================

    const descargarImagen = async () => {
      if (descargandoImagen.value) return;

      descargandoImagen.value = true;

      const hoy = new Date().toISOString().slice(0, 10);
      const nombre = `dashboard-${activeTab.value}-${hoy}.png`;

      fechaGeneracion.value = textoFechaGeneracion();

      // Todo lo que se modifica en pantalla durante la captura se deshace al final
      const restauradores: Array<() => void> = [];

      try {
        // -----------------------------------------------------
        // A) PESTAÑA GENERAL: LÁMINA DE DISEÑO PROPIO
        // -----------------------------------------------------
        if (activeTab.value === 'general') {
          slideAncho.value = SLIDE_ANCHO_BASE;
          renderSlide.value = true;
          await nextTick();
          await esperar(600); // deja pintar la lámina (fuentes, barras)
          await (document as any).fonts?.ready; // espera a que carguen las fuentes

          const slide = slideRef.value;
          if (!slide) throw new Error('No se pudo preparar la lámina.');

          if (FONDO_TRANSPARENTE) {
            const fondoPrevio = slide.style.background;
            slide.style.background = 'transparent';
            restauradores.push(() => {
              slide.style.background = fondoPrevio;
            });
          }

          // Ajuste a 16:9: si el contenido es más alto que 16:9, se ensancha
          // la lámina hasta que calce exacto (máx. 4 intentos).
          let anchoSlide = SLIDE_ANCHO_BASE;
          let altoSlide = slide.offsetHeight;

          for (let i = 0; i < 4; i++) {
            const anchoNecesario = Math.ceil(altoSlide * SLIDE_RATIO);
            if (anchoNecesario <= anchoSlide + 2) break;

            anchoSlide = anchoNecesario;
            slideAncho.value = anchoSlide;
            await nextTick();
            await esperar(300);
            altoSlide = slide.offsetHeight;
          }

          // Escala para que TODO entre en 50,8 × 28,58 cm
          const escala = Math.min(
            IMG_PX_ANCHO / anchoSlide,
            IMG_PX_ALTO / altoSlide,
          );

          const contenido = await toCanvas(slide, {
            pixelRatio: escala,
            backgroundColor: FONDO_TRANSPARENTE ? undefined : SLIDE_FONDO,
            cacheBust: true,
            width: anchoSlide,
            height: altoSlide,
          });

          // Lienzo final con la medida exacta, lámina centrada
          const { salida, ctx } = crearLienzoSalida(FONDO_TRANSPARENTE ? null : SLIDE_FONDO);
          const dx = Math.round((IMG_PX_ANCHO - contenido.width) / 2);
          const dy = Math.round((IMG_PX_ALTO - contenido.height) / 2);
          ctx.drawImage(contenido, dx, dy);

          await descargarLienzoPng(salida, nombre);
          return;
        }

        // -----------------------------------------------------
        // B) OTRAS PESTAÑAS: CAPTURA GENÉRICA
        // -----------------------------------------------------
        const el = capturaRef.value;
        if (!el) throw new Error('No se encontró el dashboard a capturar.');

        if (FONDO_TRANSPARENTE) {
          const fondoPrevio = el.style.background;
          el.style.background = 'transparent';
          restauradores.push(() => {
            el.style.background = fondoPrevio;
          });
          // fondo gris de página que traen por dentro los dashboards hijos
          restauradores.push(quitarFondosGrises(el));
        }

        // 1) Modo captura: sin scrolls internos ni animaciones + ancho fijo
        capturando.value = true;
        anchoCaptura.value = CAPTURA_ANCHO_BASE;
        await nextTick();
        await esperar(900);
        await (document as any).fonts?.ready;

        // 2) Limpieza del contenido (ANTES de agrandar los textos, para que la
        //    altura de las filas se mida en su tamaño normal)
        restauradores.push(ocultarControles(el)); //     buscadores / selects
        // (las filas de ASESORES nunca se ocultan, aunque estén en 0)
        const nombresAsesores = Array.from(
          new Set([
            ...asesores.value.map((a) => a.asesor),
            ...leadsReasignados.value.map((x) => x.asesor),
          ]),
        ).filter(Boolean) as string[];
        restauradores.push(ocultarFilasEnCero(el, nombresAsesores)); // filas con dato 0
        restauradores.push(liberarScrolls(el)); //       sin scrolls internos
        await esperar(300);

        // 3) Agranda letras y números (se restauran al final)
        restauradores.push(agrandarTextos(el, CAPTURA_BOOST_TEXTO));
        await esperar(700); // deja que los gráficos hijos se redimensionen

        // Con las letras más grandes algún contenedor puede volver a recortar:
        restauradores.push(liberarScrolls(el));
        await esperar(300);

        // Alto REAL del contenido: el mayor entre el scrollHeight del contenedor
        // y el punto más bajo de cualquier elemento visible (+ padding inferior).
        const medirAlto = () => {
          const top = el.getBoundingClientRect().top;
          let max = 0;

          el.querySelectorAll('*').forEach((n) => {
            const r = (n as HTMLElement).getBoundingClientRect();
            if (r.width > 0 && r.height > 0) max = Math.max(max, r.bottom - top);
          });

          const padAbajo = parseFloat(getComputedStyle(el).paddingBottom) || 0;

          return Math.ceil(Math.max(el.scrollHeight, max + padAbajo)) + 4;
        };

        // 4) Autoajuste a 16:9: se ensancha o se angosta el contenido hasta que
        //    su proporción sea la de la imagen (sin franjas vacías).
        let anchoFinal = CAPTURA_ANCHO_BASE;
        let altoFinal = medirAlto();

        for (let i = 0; i < 8; i++) {
          const anchoIdeal = altoFinal * SLIDE_RATIO;
          if (Math.abs(anchoIdeal - anchoFinal) < 12) break;

          anchoFinal = Math.round(
            Math.min(
              Math.max((anchoFinal + anchoIdeal) / 2, CAPTURA_ANCHO_MIN),
              CAPTURA_ANCHO_MAX,
            ),
          );
          anchoCaptura.value = anchoFinal;
          await nextTick();
          await esperar(500); // deja que los gráficos se redimensionen
          altoFinal = medirAlto();
        }

        // Medición final, ya con todo asentado (esto evita los cortes)
        restauradores.push(liberarScrolls(el));
        await esperar(500);
        altoFinal = medirAlto();

        // Escala para que TODO entre en 50,8 × 28,58 cm
        const escala = Math.min(
          IMG_PX_ANCHO / anchoFinal,
          IMG_PX_ALTO / altoFinal,
        );

        // 5) Captura (sin botones, filtros ni tabs)
        const contenido = await toCanvas(el, {
          pixelRatio: escala,
          backgroundColor: FONDO_TRANSPARENTE ? undefined : CAPTURA_FONDO,
          cacheBust: true,
          width: anchoFinal,
          height: altoFinal,
          filter: (node: HTMLElement) =>
            !node?.hasAttribute?.('data-no-captura'),
        });

        // 6) Lienzo final con la medida exacta, contenido centrado
        const { salida, ctx } = crearLienzoSalida(FONDO_TRANSPARENTE ? null : CAPTURA_FONDO);
        const dx = Math.round((IMG_PX_ANCHO - contenido.width) / 2);
        const dy = Math.round((IMG_PX_ALTO - contenido.height) / 2);
        ctx.drawImage(contenido, dx, dy);

        await descargarLienzoPng(salida, nombre);
      } catch (error) {
        console.error('Error al descargar la imagen del dashboard:', error);
      } finally {
        // se deshace en orden inverso
        [...restauradores].reverse().forEach((restaurar) => {
          try {
            restaurar();
          } catch {
            /* ignorar */
          }
        });

        renderSlide.value = false;
        anchoCaptura.value = null;
        capturando.value = false;
        descargandoImagen.value = false;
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

      // ✨ panel IA
      iaAbierta,

      // 📸 descarga de imagen
      capturaRef,
      slideRef,
      slideEstilo,
      renderSlide,
      capturando,
      anchoCaptura,
      descargandoImagen,
      descargarImagen,
      resumenFiltros,
      periodoTexto,
      asesorTexto,
      fechaGeneracion,
      logoSlide: LOGO_SLIDE,

      // 📸 datos de la lámina
      slideEtapas,
      slideProyectos,
      slideDesistimientos,
      slideReasignados,

      // ✅ RETORNA PARA SABER SI ES AGENT EN EL TEMPLATE
      esAgent,
      exportarAbierto,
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
      subtituloActividad,
      // Candidatos
      candidatos,
      candidatosMaximo,
      candidatosEscala,
      getPorcentajeCandidatos,
      totalActividad,
      // Actividades
      actividades,
      actividadesGraficos,
      obtenerDatosActividad,
      obtenerPuntosActividad,
      obtenerPuntosCirculosActividad,
      obtenerEscalaActividad,
      obtenerMaximoActividad,
      irAKpi,
      cierresPorAsesor,
      totalCierresDetalle,
      cargandoCierres,
      errorCierres,
      cargarCierresDetalle,

      desistimientoEtapa,
      desistimientosFiltrados,
      totalDesistimientos,
      getPorcentajeDesistimiento,
      cambiarEtapaDesistimiento,

      // Por proyecto
      leadsPorProyectoVista,
      totalLeadsProyectos,
      irAClientesPorFase,
      // Reasignados
      leadsReasignados,
      totalGeneralReasignados,
      reasignadosPorAsesor,
      getPorcentajeReasignado,
    };
  },
});