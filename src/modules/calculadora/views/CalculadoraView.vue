<template>
  <div>
    <!-- =====================================================================
         PANTALLA (se oculta al imprimir)
    ====================================================================== -->
    <div
      class="flex min-h-screen flex-col bg-neutral-100 p-4 text-sm text-black lg:h-screen lg:overflow-hidden print:hidden">

      <!-- Cliente -->
      <div class="mb-3 flex shrink-0 flex-wrap items-center gap-3">
        <label for="cliente" class="text-neutral-500">Nombre del cliente:</label>
        <input id="cliente" v-model.trim="form.cliente" type="text" placeholder="Nombre y apellidos"
          class="min-w-[220px] flex-1 rounded-md border border-neutral-300 bg-neutral-100 px-2 py-1 text-left text-black focus:outline-none focus:ring-2 focus:ring-neutral-800/30" />
      </div>

      <!-- Tabs -->
      <div class="mb-3 flex shrink-0 gap-1.5">
        <button v-for="(c, key) in CATALOGO" :key="key" type="button"
          class="rounded-lg border px-[18px] py-2 font-semibold uppercase" :class="linea === key
            ? 'border-neutral-800 bg-neutral-800 text-white'
            : 'border-neutral-200 bg-white text-neutral-500'" @click="cambiarLinea(key)">
          {{ c.nombre }}
        </button>
      </div>

      <!-- Tarjetas -->
      <div class="grid shrink-0 grid-cols-1 gap-3 md:grid-cols-3">
        <!-- Datos de la operación -->
        <div :class="cardCls">
          <h2 class="mb-2 text-xs font-semibold tracking-wider text-neutral-800">DATOS DE LA OPERACIÓN</h2>

          <div class="mb-1.5 flex items-center justify-between gap-2">
            <label for="valorInmueble" class="text-neutral-500">Valor del inmueble</label>
            <input id="valorInmueble" v-model.number="form.valorInmueble" type="number" min="0" step="any"
              placeholder="0.00" :class="inputCls" class="!w-[140px]" />
          </div>
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <label for="valorCochera" class="text-neutral-500">Valor de la cochera</label>
            <input id="valorCochera" v-model.number="form.valorCochera" type="number" min="0" step="any"
              placeholder="0.00" :class="inputCls" class="!w-[140px]" />
          </div>
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <label for="valorEstacionamiento" class="text-neutral-500">Valor del estacionamiento</label>
            <input id="valorEstacionamiento" v-model.number="form.valorEstacionamiento" type="number" min="0"
              step="any" placeholder="0.00" :class="inputCls" class="!w-[140px]" />
          </div>
          <div class="mt-1.5 flex justify-between border-t border-neutral-200 pt-1.5 font-bold">
            <span>Total</span><span>{{ money(calculo.total) }}</span>
          </div>
        </div>

        <!-- Cuota inicial -->
        <div :class="cardCls">
          <h2 class="mb-2 text-xs font-semibold tracking-wider text-neutral-800">CUOTA INICIAL</h2>
          <div v-for="(a, idx) in form.abonos" :key="idx" class="mb-1.5 grid grid-cols-[135px_1fr] gap-1.5">
            <input v-model="a.fecha" type="date" :aria-label="`Fecha del abono ${idx + 1}`" :class="inputCls" />
            <input v-model.number="a.monto" type="number" min="0" step="any" :placeholder="`Abono ${idx + 1}`"
              :aria-label="`Monto del abono ${idx + 1}`" :class="inputCls" />
          </div>
          <div class="mt-1.5 flex justify-between border-t border-neutral-200 pt-1.5 font-bold">
            <span>Total</span><span>{{ money(calculo.inicial) }}</span>
          </div>
          <div class="mt-1.5 flex justify-between">
            <span class="text-neutral-500">Inicial completa (%)</span>
            <span class="font-semibold">{{ calculo.pct.toFixed(1) }}%</span>
          </div>
        </div>

        <!-- Detalle del financiamiento -->
        <div :class="cardCls">
          <h2 class="mb-2 text-xs font-semibold tracking-wider text-neutral-800">DETALLE DEL FINANCIAMIENTO</h2>
          <div class="mb-1.5 flex justify-between">
            <span class="text-neutral-500">Monto a financiar</span>
            <span class="font-semibold">{{ money(calculo.financiar) }}</span>
          </div>
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <label for="plazo" class="text-neutral-500">Plazo de cuotas (máx. {{ config.plazoMax }})</label>
            <input id="plazo" v-model.number="form.plazo" type="number" min="1" :max="config.plazoMax" step="1"
              :class="inputCls" class="!w-[120px]" @change="validarPlazo" />
          </div>
          <template v-if="calculo.conInteres">
            <div class="mb-1.5 flex justify-between">
              <span class="text-neutral-500">Tasa de interés (%)</span>
              <span class="font-semibold">{{ config.tasa }}</span>
            </div>
            <div class="mb-1.5 flex justify-between">
              <span class="text-neutral-500">Tasa real (mensual)</span>
              <span class="font-semibold">{{ (calculo.r * 100).toFixed(4) }}%</span>
            </div>
          </template>
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <label for="inicio" class="text-neutral-500">1.ª cuota (mes)</label>
            <input id="inicio" v-model="form.inicio" type="date" :class="inputCls" class="!w-[135px]" />
          </div>
          <div class="mt-2 flex justify-between rounded-lg bg-neutral-200 px-2.5 py-2 font-bold text-neutral-900">
            <span>Cuota</span><span>{{ money(calculo.cuota) }}</span>
          </div>
        </div>
      </div>

      <!-- =================== CRONOGRAMA (pantalla) =================== -->
      <div class="crono mt-3 h-[36rem] shrink-0 overflow-auto lg:h-auto lg:min-h-0 lg:flex-1">
        <table :key="`crono-${calculo.n}`" class="crono-table">
          <thead>
            <tr>
              <th class="l">Cuota</th>
              <th class="r">Mes</th>
              <th class="r">Monto</th>
              <th v-if="calculo.conInteres" class="r">Interés</th>
              <th v-if="calculo.conInteres" class="r">Amortización</th>
              <th class="r">Saldo</th>
            </tr>
          </thead>

          <tbody>
            <tr class="row-start">
              <td class="l n">0</td>
              <td class="r muted">Monto a financiar</td>
              <td class="r"></td>
              <td v-if="calculo.conInteres"></td>
              <td v-if="calculo.conInteres"></td>
              <td class="r strong">{{ money(calculo.financiar) }}</td>
            </tr>

            <tr v-for="f in calculo.filas" :key="f.n">
              <td class="l n">{{ f.n }}</td>
              <td class="r muted">{{ fdate(f.mes) }}</td>
              <td class="r strong">{{ money(f.cuota) }}</td>
              <td v-if="calculo.conInteres" class="r muted">{{ money(f.interes) }}</td>
              <td v-if="calculo.conInteres" class="r">{{ money(f.amort) }}</td>
              <td class="r">{{ money(f.saldo) }}</td>
            </tr>
          </tbody>

          <tfoot>
            <tr>
              <td colspan="2" class="l">Total a pagar</td>
              <td class="r">{{ money(calculo.tCuota) }}</td>
              <td v-if="calculo.conInteres" class="r">{{ money(calculo.tInt) }}</td>
              <td v-if="calculo.conInteres" class="r">{{ money(calculo.tAm) }}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>

      <button type="button"
        class="mt-3 shrink-0 self-start rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-black"
        @click="imprimir">
        Imprimir / guardar PDF
      </button>
    </div>

    <!-- =====================================================================
         DOCUMENTO PARA IMPRESIÓN / PDF
    ====================================================================== -->
    <Teleport to="body">
      <div class="doc doc-print-root">
        <table class="doc-page">
          <thead>
            <tr>
              <td>
                <div class="page-space"></div>
              </td>
            </tr>
          </thead>

          <tbody>
            <tr>
              <td>
                <!-- Cabecera -->
                <header class="doc-header">
                  <img :src="LOGO_URL" alt="Logo" class="doc-logo" />
                  <div class="doc-header-right">
                    <p class="doc-title">Simulación de crédito</p>
                  </div>
                </header>

                <!-- Datos del cliente -->
                <section class="doc-meta">
                  <div>
                    <span class="doc-meta-label">Cliente</span>
                    <span class="doc-meta-value">{{ form.cliente || '—' }}</span>
                  </div>
                  <div>
                    <span class="doc-meta-label">Asesor</span>
                    <span class="doc-meta-value">{{ agente }}</span>
                  </div>
                  <div>
                    <span class="doc-meta-label">Fecha de emisión</span>
                    <span class="doc-meta-value">{{ hoy }}</span>
                  </div>
                </section>

                <!-- Resumen -->
                <section class="doc-grid">
                  <div class="doc-box">
                    <h3 class="doc-box-title">Datos de la operación</h3>
                    <div class="doc-row"><span>Valor del inmueble</span><b>{{ money(calculo.valorInm) }}</b></div>
                    <div v-if="calculo.valorCoc > 0" class="doc-row">
                      <span>Valor de la cochera</span><b>{{ money(calculo.valorCoc) }}</b>
                    </div>
                    <div v-if="calculo.valorEst > 0" class="doc-row">
                      <span>Valor del estacionamiento</span><b>{{ money(calculo.valorEst) }}</b>
                    </div>
                    <div class="doc-row doc-row-total"><span>Total</span><b>{{ money(calculo.total) }}</b></div>
                  </div>

                  <div class="doc-box">
                    <h3 class="doc-box-title">Cuota inicial</h3>
                    <div v-for="(a, idx) in abonosConMonto" :key="idx" class="doc-row">
                      <span>{{ a.fecha ? fdate(a.fecha) : 'Abono ' + (idx + 1) }}</span><b>{{ money(num(a.monto))
                      }}</b>
                    </div>
                    <div v-if="!abonosConMonto.length" class="doc-row"><span>Sin abonos registrados</span><b>—</b>
                    </div>
                    <div class="doc-row doc-row-total"><span>Total inicial</span><b>{{ money(calculo.inicial) }}</b>
                    </div>
                    <div class="doc-row"><span>Inicial completa</span><b>{{ calculo.pct.toFixed(1) }}%</b></div>
                  </div>

                  <div class="doc-box">
                    <h3 class="doc-box-title">Financiamiento</h3>
                    <div class="doc-row"><span>Monto a financiar</span><b>{{ money(calculo.financiar) }}</b></div>
                    <div class="doc-row"><span>Plazo</span><b>{{ calculo.n }} cuotas</b></div>
                    <div v-if="calculo.conInteres" class="doc-row"><span>Tasa de interés</span><b>{{ config.tasa
                    }}%</b></div>
                    <div class="doc-row"><span>1.ª cuota</span><b>{{ form.inicio ? fdate(form.inicio) : '—' }}</b>
                    </div>
                    <div class="doc-row doc-row-highlight"><span>Cuota mensual</span><b>{{ money(calculo.cuota)
                    }}</b></div>
                  </div>
                </section>

                <!-- Cronograma -->
                <h3 class="doc-section-title">Cronograma de pagos</h3>
                <table :key="`pdf-${calculo.n}`" class="doc-table">
                  <thead>
                    <tr>
                      <th class="l">Cuota</th>
                      <th class="r">Mes</th>
                      <th class="r">Monto</th>
                      <th v-if="calculo.conInteres" class="r">Interés</th>
                      <th v-if="calculo.conInteres" class="r">Amortización</th>
                      <th class="r">Saldo</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td class="l n">0</td>
                      <td class="r muted">Monto a financiar</td>
                      <td class="r"></td>
                      <td v-if="calculo.conInteres"></td>
                      <td v-if="calculo.conInteres"></td>
                      <td class="r strong">{{ money(calculo.financiar) }}</td>
                    </tr>
                    <tr v-for="f in calculo.filas" :key="'p-' + f.n">
                      <td class="l n">{{ f.n }}</td>
                      <td class="r muted">{{ fdate(f.mes) || '—' }}</td>
                      <td class="r strong">{{ money(f.cuota) }}</td>
                      <td v-if="calculo.conInteres" class="r muted">{{ money(f.interes) }}</td>
                      <td v-if="calculo.conInteres" class="r">{{ money(f.amort) }}</td>
                      <td class="r">{{ money(f.saldo) }}</td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr>
                      <td class="l" colspan="2">Total a pagar</td>
                      <td class="r">{{ money(calculo.tCuota) }}</td>
                      <td v-if="calculo.conInteres" class="r">{{ money(calculo.tInt) }}</td>
                      <td v-if="calculo.conInteres" class="r">{{ money(calculo.tAm) }}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </td>
            </tr>
          </tbody>

          <tfoot>
            <tr>
              <td>
                <div class="page-space"></div>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Teleport>
  </div>
</template>

<script src="./CalculadoraView.ts" lang="ts"></script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');

/* Paleta del cronograma */
.crono,
.doc {
  --ink: #2a2e35;
  --muted: #98a0aa;
  --line: #eef0f3;
  --tint: #f7f8fa;
}

/* =========================================================
   PANTALLA: cronograma
========================================================= */
.crono {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 18px;
  box-shadow: 0 8px 30px -12px rgba(42, 46, 53, 0.12);
}

.crono-table {
  width: 100%;
  min-width: 640px;
  table-layout: fixed;
  border-collapse: separate;
  border-spacing: 0;
  font-family: 'Manrope', system-ui, sans-serif;
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
}

.crono-table .l { text-align: left; }
.crono-table .c { text-align: center; }
.crono-table .r { text-align: right; }
.crono-table .muted { color: var(--muted); }
.crono-table .strong { font-weight: 700; }
.crono-table .n { width: 72px; color: var(--muted); font-weight: 600; }

.crono-table thead th:first-child { width: 90px; }
.crono-table thead th {
  position: sticky;
  top: 0;
  z-index: 10;
  padding: 16px 24px 12px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(6px);
  border-bottom: 1px solid var(--line);
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.crono-table tbody td {
  padding: 14px 24px;
  border-bottom: 1px solid var(--line);
  white-space: nowrap;
  transition: background-color 0.15s;
}
.crono-table tbody tr:last-child td { border-bottom: none; }
.crono-table tbody tr:hover td { background: var(--tint); }
.crono-table tbody tr.row-start td { background: var(--tint); }

.crono-table tfoot td {
  position: sticky;
  bottom: 0;
  padding: 18px 24px;
  background: #fff;
  border-top: 1.5px solid var(--ink);
  font-size: 14.5px;
  font-weight: 800;
}

/* =========================================================
   DOCUMENTO DE IMPRESIÓN / PDF
========================================================= */
.doc-print-root {
  display: none;
}

.doc {
  font-family: 'Manrope', 'Helvetica Neue', Arial, sans-serif;
  color: var(--ink);
  font-size: 11px;
  line-height: 1.4;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.doc-page { width: 100%; border-collapse: collapse; }
.doc-page>thead { display: table-header-group; }
.doc-page>tfoot { display: table-footer-group; }
.doc-page>thead>tr>td,
.doc-page>tbody>tr>td,
.doc-page>tfoot>tr>td { padding: 0; border: 0; }
.page-space { height: 14mm; }

/* Cabecera */
.doc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 14px;
  border-bottom: 3px solid var(--ink);
}
.doc-logo { max-height: 52px; max-width: 200px; object-fit: contain; }
.doc-header-right { text-align: right; }
.doc-title { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.04em; }

/* Datos del cliente */
.doc-meta {
  display: grid;
  grid-template-columns: 2fr 1.4fr 1fr;
  gap: 16px;
  margin: 16px 0;
  padding: 12px 16px;
  background: var(--soft);
  border: 1px solid var(--line);
  border-radius: 10px;
}
.doc-meta-label { display: block; font-size: 10px; font-weight: 500; color: var(--muted); }
.doc-meta-value { display: block; margin-top: 2px; font-size: 13px; font-weight: 700; }

/* Cuadros resumen */
.doc-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px; }
.doc-box { padding: 12px 14px; border: 1px solid var(--line); border-radius: 10px; break-inside: avoid; }
.doc-box-title {
  margin: 0 0 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--line);
  font-size: 11px;
  font-weight: 700;
}
.doc-row { display: flex; justify-content: space-between; gap: 8px; padding: 3px 0; color: #5b6168; }
.doc-row b { color: var(--ink); font-weight: 600; white-space: nowrap; }
.doc-row-total { margin-top: 4px; padding-top: 6px; border-top: 1px solid var(--line); font-weight: 700; color: var(--ink); }
.doc-row-highlight { margin-top: 6px; padding: 6px 8px; background: var(--ink); border-radius: 6px; color: #fff; font-weight: 700; }
.doc-row-highlight b { color: #fff; }

/* Cronograma */
.doc-section-title { margin: 0 0 8px; font-size: 13px; font-weight: 700; }

.doc-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
}
.doc-table thead { display: table-header-group; }
.doc-table th:first-child { width: 56px; }
.doc-table tfoot { display: table-row-group; }

.doc-table th {
  padding: 8px 10px;
  border-bottom: 1.5px solid var(--ink);
  color: var(--muted);
  font-size: 9.5px;
  font-weight: 600;
}
.doc-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--line);
}
.doc-table tbody tr { break-inside: avoid; }
.doc-table tbody tr:first-child td { background: var(--tint); }
.doc-table tfoot tr { break-inside: avoid; }
.doc-table tfoot td {
  padding: 11px 10px;
  border-top: 1.5px solid var(--ink);
  border-bottom: none;
  font-size: 11.5px;
  font-weight: 800;
}

.doc-table .l { text-align: left; }
.doc-table .c { text-align: center; }
.doc-table .r { text-align: right; }
.doc-table .strong { font-weight: 700; }
.doc-table .muted { color: var(--muted); }
.doc-table .n { width: 48px; color: var(--muted); font-weight: 600; }
</style>

<!-- Sin scoped: reglas globales solo para imprimir -->
<style>
@media print {
  @page {
    size: A4;
    margin: 0;
  }

  html,
  body {
    height: auto !important;
    overflow: visible !important;
    background: #ffffff !important;
  }

  body>*:not(.doc-print-root) {
    display: none !important;
  }

  .doc-print-root {
    display: block !important;
    box-sizing: border-box;
    padding: 0 12mm;
  }
}
</style>