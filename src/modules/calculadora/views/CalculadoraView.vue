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

      <!-- Cronograma: ocupa el espacio restante -->
      <div class="mt-3 max-h-[28rem] min-h-0 flex-1 overflow-auto lg:max-h-none">
        <table class="min-w-full border-separate border-spacing-y-1 text-[13px]">
          <thead class="uppercase tracking-[0.08em] text-neutral-900">
            <tr>
              <th class="sticky top-0 z-10 bg-neutral-100 px-3 py-1.5 text-center text-[11px] font-semibold">N° Cuotas
              </th>
              <th class="sticky top-0 z-10 bg-neutral-100 px-3 py-1.5 text-center text-[11px] font-semibold">Mes</th>
              <th class="sticky top-0 z-10 bg-neutral-100 px-3 py-1.5 text-right text-[11px] font-semibold">Cuotas</th>
              <th v-if="calculo.conInteres"
                class="sticky top-0 z-10 bg-neutral-100 px-3 py-1.5 text-right text-[11px] font-semibold">Intereses</th>
              <th v-if="calculo.conInteres"
                class="sticky top-0 z-10 bg-neutral-100 px-3 py-1.5 text-right text-[11px] font-semibold">Amortización
              </th>
              <th class="sticky top-0 z-10 bg-neutral-100 px-3 py-1.5 text-right text-[11px] font-semibold">Saldo</th>
            </tr>
          </thead>

          <tbody class="text-neutral-700">
            <!-- Fila 0: monto a financiar -->
            <tr class="fila">
              <td class="rlv-mono px-3 py-1.5 text-center font-semibold text-neutral-500">0</td>
              <td></td>
              <td></td>
              <td v-if="calculo.conInteres"></td>
              <td v-if="calculo.conInteres"></td>
              <td class="rlv-mono whitespace-nowrap px-3 py-1.5 text-right font-semibold text-neutral-800">
                {{ money(calculo.financiar) }}
              </td>
            </tr>

            <!-- Cuotas -->
            <tr v-for="f in calculo.filas" :key="f.n" class="fila">
              <td class="rlv-mono px-3 py-1.5 text-center font-semibold text-neutral-500">{{ f.n }}</td>
              <td class="rlv-mono whitespace-nowrap px-3 py-1.5 text-center text-neutral-500">{{ fdate(f.mes) }}</td>
              <td class="rlv-mono whitespace-nowrap px-3 py-1.5 text-right font-semibold text-neutral-800">
                {{ money(f.cuota) }}
              </td>
              <td v-if="calculo.conInteres" class="rlv-mono whitespace-nowrap px-3 py-1.5 text-right text-neutral-500">
                {{ money(f.interes) }}
              </td>
              <td v-if="calculo.conInteres" class="rlv-mono whitespace-nowrap px-3 py-1.5 text-right text-neutral-500">
                {{ money(f.amort) }}
              </td>
              <td class="rlv-mono whitespace-nowrap px-3 py-1.5 text-right text-neutral-800">{{ money(f.saldo) }}</td>
            </tr>
          </tbody>

          <!-- Total -->
          <tfoot>
            <tr class="fila-total">
              <td colspan="2"
                class="px-3 py-2 text-center text-[13px] font-bold uppercase tracking-[0.08em] text-neutral-900">
                Total
              </td>
              <td class="rlv-mono whitespace-nowrap px-3 py-2 text-right font-bold text-neutral-900">
                {{ money(calculo.tCuota) }}
              </td>
              <td v-if="calculo.conInteres"
                class="rlv-mono whitespace-nowrap px-3 py-2 text-right font-bold text-neutral-900">
                {{ money(calculo.tInt) }}
              </td>
              <td v-if="calculo.conInteres"
                class="rlv-mono whitespace-nowrap px-3 py-2 text-right font-bold text-neutral-900">
                {{ money(calculo.tAm) }}
              </td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>

      <button type="button"
        class="mb-4 mt-6 shrink-0 self-start rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-black"
        @click="imprimir">
        Imprimir / guardar PDF
      </button>
    </div>

    <!-- =====================================================================
         DOCUMENTO PARA IMPRESIÓN / PDF
         Se mueve al <body> para que al imprimir solo salga esto.
         La tabla exterior (doc-page) da el margen arriba y abajo en cada hoja.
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
                <table class="doc-table">
                  <thead>
                    <tr>
                      <th class="c">N°</th>
                      <th class="c">Mes</th>
                      <th class="r">Cuota</th>
                      <th v-if="calculo.conInteres" class="r">Interés</th>
                      <th v-if="calculo.conInteres" class="r">Amortización</th>
                      <th class="r">Saldo</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td class="c">0</td>
                      <td class="c">—</td>
                      <td class="r">—</td>
                      <td v-if="calculo.conInteres" class="r">—</td>
                      <td v-if="calculo.conInteres" class="r">—</td>
                      <td class="r">{{ money(calculo.financiar) }}</td>
                    </tr>
                    <tr v-for="f in calculo.filas" :key="'p-' + f.n">
                      <td class="c">{{ f.n }}</td>
                      <td class="c">{{ fdate(f.mes) || '—' }}</td>
                      <td class="r strong">{{ money(f.cuota) }}</td>
                      <td v-if="calculo.conInteres" class="r">{{ money(f.interes) }}</td>
                      <td v-if="calculo.conInteres" class="r">{{ money(f.amort) }}</td>
                      <td class="r">{{ money(f.saldo) }}</td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr>
                      <td class="c" colspan="2">TOTAL</td>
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
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap');

.rlv-mono {
  font-family: 'JetBrains Mono', ui-monospace, monospace;
}

/* =========================================================
   PANTALLA: filas tipo tarjeta (compactas)
========================================================= */
.fila td {
  background: #ffffff;
  border-top: 1px solid #e5e5e5;
  border-bottom: 1px solid #e5e5e5;
  transition: background-color 0.15s, border-color 0.15s;
}

.fila td:first-child {
  position: relative;
  border-left: 1px solid #e5e5e5;
  border-radius: 10px 0 0 10px;
}

.fila td:last-child {
  border-right: 1px solid #e5e5e5;
  border-radius: 0 10px 10px 0;
}

.fila td:first-child::before {
  content: '';
  position: absolute;
  left: 10px;
  top: 6px;
  bottom: 6px;
  width: 3px;
  border-radius: 9999px;
  background: #a3a3a3;
}

.fila:nth-child(even) td {
  background: #f5f5f5;
}

.fila:hover td {
  background: #e5e5e5;
  border-color: #d4d4d4;
}

.fila-total td {
  position: sticky;
  bottom: 0;
  background: #e5e5e5;
  border-top: 1px solid #d4d4d4;
  border-bottom: 1px solid #d4d4d4;
}

.fila-total td:first-child {
  border-left: 1px solid #d4d4d4;
  border-radius: 10px 0 0 10px;
}

.fila-total td:last-child {
  border-right: 1px solid #d4d4d4;
  border-radius: 0 10px 10px 0;
}

/* =========================================================
   DOCUMENTO DE IMPRESIÓN / PDF
========================================================= */
.doc-print-root {
  display: none;
}

.doc {
  font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif;
  color: #171717;
  font-size: 11px;
  line-height: 1.4;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

/* Tabla contenedora: da margen arriba y abajo en cada hoja */
.doc-page {
  width: 100%;
  border-collapse: collapse;
}

.doc-page>thead {
  display: table-header-group;
}

.doc-page>tfoot {
  display: table-footer-group;
}

.doc-page>thead>tr>td,
.doc-page>tbody>tr>td,
.doc-page>tfoot>tr>td {
  padding: 0;
  border: 0;
}

.page-space {
  height: 14mm;
}

/* Cabecera */
.doc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 14px;
  border-bottom: 3px solid #262626;
}

.doc-logo {
  max-height: 52px;
  max-width: 200px;
  object-fit: contain;
}

.doc-header-right {
  text-align: right;
}

.doc-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.doc-subtitle {
  margin: 2px 0 0;
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #737373;
}

/* Datos del cliente */
.doc-meta {
  display: grid;
  grid-template-columns: 2fr 1.4fr 1fr;
  gap: 16px;
  margin: 16px 0;
  padding: 12px 16px;
  background: #f5f5f5;
  border: 1px solid #e5e5e5;
  border-radius: 8px;
}

.doc-meta-label {
  display: block;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #737373;
}

.doc-meta-value {
  display: block;
  margin-top: 2px;
  font-size: 13px;
  font-weight: 600;
}

/* Cuadros resumen */
.doc-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-bottom: 18px;
}

.doc-box {
  padding: 12px 14px;
  border: 1px solid #d4d4d4;
  border-radius: 8px;
  break-inside: avoid;
}

.doc-box-title {
  margin: 0 0 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid #e5e5e5;
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #404040;
}

.doc-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 3px 0;
  color: #525252;
}

.doc-row b {
  color: #171717;
  font-weight: 600;
  white-space: nowrap;
}

.doc-row-total {
  margin-top: 4px;
  padding-top: 6px;
  border-top: 1px solid #d4d4d4;
  font-weight: 700;
  color: #171717;
}

.doc-row-highlight {
  margin-top: 6px;
  padding: 6px 8px;
  background: #262626;
  border-radius: 6px;
  color: #ffffff;
  font-weight: 700;
}

.doc-row-highlight b {
  color: #ffffff;
}

/* Cronograma */
.doc-section-title {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #262626;
}

.doc-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 10.5px;
}

/* La cabecera negra se repite en cada página */
.doc-table thead {
  display: table-header-group;
}

/* El total se muestra una sola vez, al final de la tabla */
.doc-table tfoot {
  display: table-row-group;
}

.doc-table th {
  padding: 8px 10px;
  background: #262626;
  color: #ffffff;
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.doc-table td {
  padding: 7px 10px;
  border-bottom: 1px solid #e5e5e5;
}

.doc-table tbody tr {
  break-inside: avoid;
}

.doc-table tbody tr:nth-child(even) td {
  background: #f5f5f5;
}

.doc-table tfoot tr {
  break-inside: avoid;
}

.doc-table tfoot td {
  padding: 9px 10px;
  background: #e5e5e5;
  border-top: 2px solid #262626;
  border-bottom: none;
  font-weight: 700;
}

.doc-table .c {
  text-align: center;
}

.doc-table .r {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.doc-table .strong {
  font-weight: 700;
}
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

  /* Oculta toda la app (menú, header, botones, avisos) */
  body>*:not(.doc-print-root) {
    display: none !important;
  }

  /* Muestra solo el documento; el margen vertical lo da la tabla doc-page */
  .doc-print-root {
    display: block !important;
    box-sizing: border-box;
    padding: 0 12mm;
  }
}
</style>