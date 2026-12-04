import { defineComponent, ref, reactive, computed } from 'vue';
import { useToast } from 'vue-toastification';
import { useAuthStore } from '@/modules/auth/stores/auth.store';

type Linea = 'p' | 'c';

interface Abono {
  fecha: string;
  monto: number | null;
}

const LOGO_URL =
  'https://bgtmmnsfsnbjbqmvardw.supabase.co/storage/v1/object/public/leadevidencia/evidencias/Captura%20de%20pantalla%202026-12-03%20a%20la(s)%207.58.23%20p.%20m..png';

/**
 * Configuración por línea (tasa y plazo máximo).
 * Los valores del inmueble, cochera, estacionamiento, inicial y plazo
 * los escribe el asesor.
 */
const CATALOGO: Record<Linea, { nombre: string; tasa: number; plazoMax: number }> = {
  p: { nombre: 'Proyectos', tasa: 0, plazoMax: 48 },
  c: { nombre: 'Central', tasa: 6, plazoMax: 48 },
};

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const addMonths = (iso: string, k: number) => {
  const [y, m] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + k, 1)).toISOString().slice(0, 10);
};

const nuevosAbonos = (): Abono[] => [
  { fecha: '', monto: null },
  { fecha: '', monto: null },
  { fecha: '', monto: null },
];

export default defineComponent({
  setup() {
    const toast = useToast();
    const authStore = useAuthStore();

    // --- Lo que llena el ASESOR -------------------------------------------
    const linea = ref<Linea>('p');
    const form = reactive({
      cliente: '',
      valorInmueble: null as number | null,
      valorCochera: null as number | null,
      valorEstacionamiento: null as number | null,
      abonos: nuevosAbonos(),
      plazo: CATALOGO.p.plazoMax as number | null,
      inicio: '',
    });

    // --- Lo que es AUTOMÁTICO ---------------------------------------------
    const agente = computed(() => authStore.username || 'Agente');
    const config = computed(() => CATALOGO[linea.value]);
    const hoy = new Date().toLocaleDateString('es-PE');

    const cambiarLinea = (l: Linea) => {
      linea.value = l;
      form.plazo = CATALOGO[l].plazoMax;
    };

    const validarPlazo = () => {
      const max = config.value.plazoMax;
      const p = Math.round(num(form.plazo));
      if (p < 1 || p > max) {
        toast.warning(`El plazo debe estar entre 1 y ${max} cuotas`);
      }
      form.plazo = Math.min(Math.max(p, 1), max);
    };

    // Abonos que realmente tienen monto (para el PDF)
    const abonosConMonto = computed(() => form.abonos.filter((a) => num(a.monto) > 0));

    // --- Cálculo ----------------------------------------------------------
    const calculo = computed(() => {
      const valorInm = Math.max(num(form.valorInmueble), 0);
      const valorCoc = Math.max(num(form.valorCochera), 0);
      const valorEst = Math.max(num(form.valorEstacionamiento), 0);
      const total = valorInm + valorCoc + valorEst;

      const inicial = form.abonos.reduce((a, x) => a + num(x.monto), 0);
      const financiar = Math.max(total - inicial, 0);
      const n = Math.max(Math.round(num(form.plazo)), 1);
      const tasa = config.value.tasa;

      let r = 0;
      let cuota = financiar / n;
      if (tasa > 0) {
        // Misma fórmula del Excel original: (1+tasa)^(1/plazo)-1
        r = Math.pow(1 + tasa / 100, 1 / n) - 1;
        cuota = (financiar * r) / (1 - Math.pow(1 + r, -n));
      }

      const filas: { n: number; mes: string; cuota: number; interes: number; amort: number; saldo: number }[] = [];
      let saldo = financiar;
      let tInt = 0;
      let tAm = 0;
      let tCuota = 0;
      for (let k = 1; k <= n; k++) {
        const interes = saldo * r;
        let amort = cuota - interes;
        if (k === n) amort = saldo;
        saldo = Math.max(saldo - amort, 0);
        const c = amort + interes;
        filas.push({ n: k, mes: form.inicio ? addMonths(form.inicio, k - 1) : '', cuota: c, interes, amort, saldo });
        tInt += interes;
        tAm += amort;
        tCuota += c;
      }

      return {
        valorInm, valorCoc, valorEst, total, inicial, financiar,
        pct: total ? (inicial / total) * 100 : 0,
        n, r, cuota, filas, tInt, tAm, tCuota,
        conInteres: tasa > 0,
      };
    });

    // --- Formato ----------------------------------------------------------
    const money = (n: number) =>
      '$ ' + (n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const fdate = (s: string) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '');
    const imprimir = () => window.print();

    // Clases reutilizables (Tailwind)
    const inputCls =
      'w-full rounded-md border border-neutral-300 bg-neutral-100 px-2 py-1 text-right text-sm text-black ' +
      'focus:outline-none focus:ring-2 focus:ring-neutral-800/30';
    const cardCls = 'rounded-[10px] border border-neutral-200 bg-white p-3';

    return {
      toast, authStore,
      linea, form, config, calculo, agente, hoy, CATALOGO, LOGO_URL, abonosConMonto,
      cambiarLinea, validarPlazo, money, fdate, num, imprimir, inputCls, cardCls,
    };
  },
});