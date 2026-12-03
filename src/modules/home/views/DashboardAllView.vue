<template>
  <!-- ✨ transición + margen cuando el panel IA está abierto -->
  <div
    class="min-h-full bg-[#f8faf9] p-6 font-sans text-[#0a0a0a] transition-[margin] duration-300 max-[650px]:p-[15px]"
    :class="iaAbierta ? 'min-[901px]:mr-[400px]' : ''">

    <!-- 📸 overlay mientras se genera la imagen -->
    <div v-if="descargandoImagen"
      class="fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-[12px] bg-white/85 backdrop-blur-sm">
      <div class="h-[38px] w-[38px] animate-spin rounded-full border-[3px] border-slate-200 border-t-[#2d8c4a]"></div>
      <span class="text-[13px] font-semibold text-slate-600">Generando imagen del dashboard...</span>
    </div>

    <!-- ================================================================= -->
    <!-- 📸 LÁMINA (ancho y alto se ajustan solos a 16:9) SOLO PESTAÑA GENERAL -->
    <!-- Se dibuja fuera de pantalla únicamente mientras se captura           -->
    <!-- Los datos en 0 NO se muestran en la lámina                           -->
    <!-- ================================================================= -->
    <div v-if="renderSlide" class="slide-fuera" aria-hidden="true">
      <div ref="slideRef" class="slide-lienzo" :style="slideEstilo">

        <!-- ENCABEZADO -->
        <div class="sl-header">
          <h1 class="sl-h1">
            {{ tituloActivo }}
            <span class="sl-h1-sub">· {{ periodoTexto }}</span>
          </h1>
          <div class="sl-header-der">
            <span class="sl-asesor">{{ asesorTexto }}</span>
            <img v-if="logoSlide" :src="logoSlide" class="sl-logo" alt="" />
          </div>
        </div>

        <!-- KPIs -->
        <div class="sl-kpis">
          <div v-for="card in kpis" :key="card.label" class="sl-kpi">
            <span class="sl-kpi-ic" :class="`sl-ic-${card.colorClass}`"><i></i></span>
            <div class="sl-kpi-txt">
              <span class="sl-kpi-label">{{ card.label }}</span>
              <strong class="sl-kpi-valor">{{ card.value }}</strong>
            </div>
          </div>
        </div>

        <!-- CUERPO: 3 COLUMNAS -->
        <div class="sl-cuerpo">

          <!-- ============ COLUMNA 1 ============ -->
          <div class="sl-col">
            <!-- LEADS POR ETAPA (sin etapas en 0) -->
            <section class="sl-card" :style="{ flexGrow: Math.max(slideEtapas.length, 3) }">
              <div class="sl-head">
                <div>
                  <span class="sl-eyebrow">ETAPAS</span>
                  <h2 class="sl-h2">Leads por etapa</h2>
                </div>
              </div>
              <div v-if="slideEtapas.length" class="sl-lista">
                <div v-for="etapa in slideEtapas" :key="etapa.id" class="sl-fila">
                  <span class="sl-label">{{ etapa.nombre }}</span>
                  <div class="sl-track">
                    <div class="sl-fill"
                      :style="{ width: `${getPorcentajeEtapa(etapa.valor)}%`, backgroundColor: etapa.color }"></div>
                  </div>
                  <span class="sl-valor">{{ etapa.valor }}</span>
                </div>
              </div>
              <div v-else class="sl-vacio">No hay leads en etapas</div>
            </section>

            <!-- LEADS (atendidos / sin atender / desistidos) -->
            <section class="sl-card sl-card-oscura" style="flex-grow: 3">
              <div class="sl-barra-negra">
                <span class="sl-circulo-verde"></span>
                <span>Leads</span>
              </div>
              <div class="sl-lista sl-pad">
                <div class="sl-fila">
                  <span class="sl-label">Atendidos</span>
                  <div class="sl-track">
                    <div class="sl-fill"
                      :style="{ width: `${getPorcentajeCandidatos(candidatos.atendidos)}%`, backgroundColor: '#2d8c4a' }">
                    </div>
                  </div>
                  <span class="sl-valor">{{ candidatos.atendidos }}</span>
                </div>
                <div class="sl-fila">
                  <span class="sl-label">Sin atender</span>
                  <div class="sl-track">
                    <div class="sl-fill"
                      :style="{ width: `${getPorcentajeCandidatos(candidatos.sinAtender)}%`, backgroundColor: 'rgba(45,140,74,0.25)' }">
                    </div>
                  </div>
                  <span class="sl-valor">{{ candidatos.sinAtender }}</span>
                </div>
                <div class="sl-fila">
                  <span class="sl-label">Desistidos sin atender</span>
                  <div class="sl-track">
                    <div class="sl-fill"
                      :style="{ width: `${getPorcentajeCandidatos(candidatos.desistioSinContacto)}%`, backgroundColor: '#e5484d' }">
                    </div>
                  </div>
                  <span class="sl-valor">{{ candidatos.desistioSinContacto }}</span>
                </div>
              </div>
            </section>

            <!-- ACTIVIDADES -->
            <div class="sl-act-grid" style="flex-grow: 3">
              <section v-for="grafico in actividadesGraficos" :key="grafico.key" class="sl-card sl-act">
                <div class="sl-act-txt">
                  <h3 class="sl-act-titulo">{{ grafico.titulo }}</h3>
                  <span class="sl-act-sub">{{ subtituloActividad }}</span>
                </div>
                <strong class="sl-act-valor" :style="{ color: grafico.color }">
                  {{ totalActividad(grafico.tipo, grafico.estado) }}
                </strong>
              </section>
            </div>
          </div>

          <!-- ============ COLUMNA 2: DESISTIMIENTOS (CANDIDATOS + OPORTUNIDAD) ============ -->
          <div class="sl-col">
            <section v-for="bloque in slideDesistimientos" :key="bloque.key" class="sl-card"
              :style="{ flexGrow: Math.max(bloque.filas.length, 2) }">
              <div class="sl-head">
                <div>
                  <span class="sl-eyebrow">DESISTIDOS</span>
                  <h2 class="sl-h2">Motivos · {{ bloque.titulo }}</h2>
                </div>
                <div class="sl-total">
                  <span>Total</span>
                  <strong>{{ bloque.total }}</strong>
                </div>
              </div>

              <div v-if="bloque.filas.length" class="sl-lista">
                <div v-for="motivo in bloque.filas"
                  :key="`${bloque.key}-${motivo.id_etapa}-${motivo.motivo}-${motivo.motivo_nombre}`" class="sl-fila">
                  <span class="sl-label">{{ motivo.motivo_nombre }}</span>
                  <div class="sl-track">
                    <div class="sl-fill" :style="{ width: `${motivo.pct}%`, backgroundColor: '#2d8c4a' }"></div>
                  </div>
                  <span class="sl-pct">{{ motivo.pct.toFixed(1) }}%</span>
                  <span class="sl-valor">{{ motivo.cantidad }}</span>
                </div>
              </div>
              <div v-else class="sl-vacio">No hay desistimientos registrados</div>
            </section>
          </div>

          <!-- ============ COLUMNA 3 ============ -->
          <div class="sl-col">
            <!-- LEADS POR PROYECTO (sin proyectos en 0) -->
            <section class="sl-card" :style="{ flexGrow: Math.max(slideProyectos.length, 3) }">
              <div class="sl-head">
                <div>
                  <span class="sl-eyebrow">PROYECTOS</span>
                  <h2 class="sl-h2">Leads por proyecto</h2>
                </div>
                <div class="sl-total">
                  <span>Total</span>
                  <strong>{{ totalLeadsProyectos }}</strong>
                </div>
              </div>

              <div v-if="slideProyectos.length" class="sl-lista">
                <div v-for="proyecto in slideProyectos" :key="proyecto.id" class="sl-fila">
                  <span class="sl-label">{{ proyecto.nombre }}</span>
                  <div class="sl-track">
                    <div class="sl-fill"
                      :style="{ width: `${proyecto.cantidad > 0 ? Math.max(proyecto.percent, 3) : 0}%`, backgroundColor: '#2d8c4a' }">
                    </div>
                  </div>
                  <span class="sl-valor">{{ proyecto.cantidad }}</span>
                </div>
              </div>
              <div v-else class="sl-vacio">No hay leads por proyecto</div>
            </section>

            <!-- REASIGNADOS (TODOS los asesores, aunque tengan 0) -->
            <section class="sl-card" :style="{ flexGrow: Math.max(Math.ceil(slideReasignados.length / 2), 3) }">
              <div class="sl-head">
                <div>
                  <span class="sl-eyebrow">REASIGNACIONES</span>
                  <h2 class="sl-h2">Leads reasignados</h2>
                </div>
                <div class="sl-total sl-total-caja">
                  <span>Total general</span>
                  <strong>{{ totalGeneralReasignados }}</strong>
                </div>
              </div>

              <div class="sl-leyenda">
                <span><i style="background:#f39c35"></i> Realizadas</span>
              </div>

              <div v-if="slideReasignados.length" class="sl-lista sl-lista-2col">
                <div v-for="asesor in slideReasignados" :key="asesor.id" class="sl-celda">
                  <div class="sl-celda-top">
                    <span class="sl-celda-nombre">{{ asesor.nombre }}</span>
                    <span class="sl-valor">{{ asesor.realizadas }}</span>
                  </div>
                  <div class="sl-track">
                    <div class="sl-fill"
                      :style="{ width: `${getPorcentajeReasignado(asesor.realizadas)}%`, backgroundColor: '#f39c35' }">
                    </div>
                  </div>
                </div>
              </div>
              <div v-else class="sl-vacio">No hay reasignaciones registradas</div>
            </section>
          </div>
        </div>

      </div>
    </div>
    <!-- 📸 FIN DE LA LÁMINA -->

    <!-- 📸 Zona capturada con el método genérico (Comercial / Contactabilidad / Cierres) -->
    <div ref="capturaRef" class="bg-[#f8faf9]" :class="{ 'captura-activa': capturando }"
      :style="anchoCaptura ? { width: anchoCaptura + 'px', maxWidth: 'none' } : {}">

      <!-- HEADER -->
      <div class="cap-header mb-5 flex items-end justify-between gap-5 max-[650px]:flex-col max-[650px]:items-start">
        <div class="cap-titulo">
          <h1 class="m-0 text-[27px] font-bold leading-none tracking-[-0.04em] text-[#0a0a0a]">
            {{ tituloActivo }}
          </h1>
          <!-- 📸 resumen de filtros (sale en la imagen) -->
          <p class="m-0 mt-[6px] text-[12px] font-medium text-slate-500">
            {{ resumenFiltros }}
          </p>
        </div>

        <!-- 📸 botones (no salen en la imagen) -->
        <div class="flex items-center gap-[8px]" data-no-captura>
          <button type="button" :disabled="descargandoImagen || cargando"
            class="flex h-[40px] items-center gap-[7px] rounded-[9px] border border-slate-200 bg-white px-[15px] text-[12px] font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            @click="descargarImagen">
            <svg viewBox="0 0 24 24" fill="none" class="h-[14px] w-[14px]">
              <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="currentColor"
                stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            {{ descargandoImagen ? 'Generando...' : 'Descargar imagen' }}
          </button>

          <!-- botón para abrir el chat (oculto si es agente) -->
          <button v-if="!esAgent" type="button"
            class="flex h-[40px] items-center gap-[7px] rounded-[9px] bg-[#0a0a0a] px-[15px] text-[12px] font-bold text-white transition hover:bg-slate-800"
            :aria-expanded="iaAbierta" @click="iaAbierta = !iaAbierta">
            ✦ Analizar con IA
          </button>
        </div>
      </div>

      <!-- ================================================= -->
      <!-- FILTRO DE FECHAS + ASESOR (no sale en la imagen) -->
      <!-- ================================================= -->
      <div data-no-captura
        class="mb-[18px] flex flex-wrap items-end gap-[10px] rounded-[16px] border border-slate-200 bg-white p-[14px] shadow-[0_2px_10px_rgba(15,23,42,0.035)]">
        <!-- FECHA INICIO -->
        <div class="flex min-w-[170px] flex-col gap-[5px]">
          <label class="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
            Fecha inicio
          </label>

          <input v-model="fechaInicio" type="date"
            class="h-[40px] rounded-[9px] border border-slate-200 bg-slate-50 px-[10px] text-[13px] font-medium text-slate-700 outline-none transition focus:border-[#2d8c4a] focus:bg-white focus:ring-1 focus:ring-[#2d8c4a]/20" />
        </div>

        <!-- FECHA FIN -->
        <div class="flex min-w-[170px] flex-col gap-[5px]">
          <label class="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
            Fecha fin
          </label>

          <input v-model="fechaFin" type="date"
            class="h-[36px] rounded-[9px] border border-slate-200 bg-slate-50 px-[10px] text-[11px] font-medium text-slate-700 outline-none transition focus:border-[#2d8c4a] focus:bg-white focus:ring-1 focus:ring-[#2d8c4a]/20" />
        </div>

        <!-- ASESOR -->
        <div v-if="!esAgent" class="flex min-w-[190px] flex-col gap-[5px]">
          <label class="text-[9px] font-bold uppercase tracking-[0.08em] text-slate-500">
            Asesor
          </label>

          <select v-model="idAsesor" :disabled="cargandoAsesores"
            class="h-[40px] rounded-[9px] border border-slate-200 bg-slate-50 px-[10px] text-[13px] font-medium text-slate-700 outline-none transition focus:border-[#2d8c4a] focus:bg-white focus:ring-1 focus:ring-[#2d8c4a]/20 disabled:cursor-not-allowed disabled:opacity-60"
            @change="aplicarFiltroFechas">
            <option value="">
              {{ cargandoAsesores ? 'Cargando asesores...' : 'Todos los asesores' }}
            </option>

            <option v-for="asesor in asesores" :key="asesor.id_asesor" :value="String(asesor.id_asesor)">
              {{ asesor.asesor }}
            </option>
          </select>
        </div>

        <!-- APLICAR -->
        <button type="button" :disabled="cargando"
          class="flex h-[40px] items-center gap-[7px] rounded-[9px] bg-[#2d8c4a] px-[15px] text-[12px] font-bold text-white shadow-[0_3px_10px_rgba(45,140,74,0.2)] transition hover:bg-[#24763d] disabled:cursor-not-allowed disabled:opacity-60"
          @click="aplicarFiltroFechas">
          <svg viewBox="0 0 24 24" fill="none" class="h-[14px] w-[14px]">
            <path d="M3 5h18M6 12h12M10 19h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
          </svg>

          {{ cargando ? 'Cargando...' : 'Aplicar' }}
        </button>

        <!-- LIMPIAR -->
        <button type="button" :disabled="cargando || (!fechaInicio && !fechaFin && (!esAgent && !idAsesor))"
          class="flex h-[40px] items-center rounded-[9px] border border-slate-200 bg-white px-[13px] text-[12px] font-bold text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          @click="limpiarFiltroFechas">
          Limpiar
        </button>

        <!-- EXPORTAR LEADS POR SEMANA -->
        <button type="button"
          class="ml-auto flex h-[40px] items-center gap-[7px] rounded-[9px] border border-[#2d8c4a] bg-white px-[15px] text-[12px] font-bold text-[#2d8c4a] transition hover:bg-[#2d8c4a] hover:text-white"
          @click="exportarAbierto = true">
          <svg viewBox="0 0 24 24" fill="none" class="h-[14px] w-[14px]">
            <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="currentColor"
              stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          Exportar leads por semana
        </button>
      </div>

      <!-- TABS (no salen en la imagen) -->
      <div class="mb-[18px]" data-no-captura>
        <div
          class="inline-flex gap-[3px] rounded-[14px] border border-slate-200 bg-white p-1 shadow-[0_2px_8px_rgba(15,23,42,0.03)] max-[650px]:flex max-[650px]:w-full max-[650px]:overflow-x-auto">
          <button v-for="tab in tabs" :key="tab.id" type="button"
            class="flex h-9 shrink-0 items-center gap-2 rounded-[10px] border-0 bg-transparent px-[15px] text-[11px] font-semibold text-slate-500 transition-all duration-200 hover:bg-[#f1f5f3] hover:text-[#0a0a0a]"
            :class="activeTab === tab.id
              ? 'bg-[#2d8c4a] text-[#0a0a0a] shadow-[0_3px_10px_rgba(45,140,74,0.25)] hover:bg-[#2d8c4a] hover:text-[#0a0a0a]'
              : ''
              " @click="activeTab = tab.id">
            <!-- GENERAL -->
            <svg v-if="tab.id === 'general'" viewBox="0 0 24 24" fill="none" class="h-[15px] w-[15px]">
              <rect x="4" y="4" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.8" />
              <rect x="14" y="4" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.8" />
              <rect x="4" y="14" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.8" />
              <rect x="14" y="14" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.8" />
            </svg>

            <!-- COMERCIAL -->
            <svg v-else-if="tab.id === 'comercial'" viewBox="0 0 24 24" fill="none" class="h-[15px] w-[15px]">
              <path d="M4 19V10M10 19V5M16 19v-8M22 19V8" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" />
            </svg>

            <!-- CONTACTABILIDAD -->
            <svg v-else-if="tab.id === 'contactabilidad'" viewBox="0 0 24 24" fill="none" class="h-[15px] w-[15px]">
              <path
                d="M21 11.5a8.38 8.38 0 0 1-9 8.5 8.9 8.9 0 0 1-4.1-1L3 20l1.8-4.5A8.2 8.2 0 0 1 3 11.5 8.5 8.5 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5Z"
                stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
            </svg>

            <!-- CIERRES -->
            <svg v-else viewBox="0 0 24 24" fill="none" class="h-[15px] w-[15px]">
              <path d="M12 3v18M17 7.5c0-1.7-2.2-3-5-3s-5 1.3-5 3 2.2 3 5 3 5 1.3 5 3-2.2 3-5 3-5-1.3-5-3"
                stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
            </svg>

            <span>{{ tab.label }}</span>
          </button>
        </div>
      </div>


      <!-- ================================================= -->
      <!-- GENERAL -->
      <!-- ================================================= -->
      <template v-if="activeTab === 'general'">

        <!-- KPIs (5 en la misma fila) -->
        <div
          class="mb-[14px] grid grid-cols-5 gap-[14px] max-[1200px]:grid-cols-3 max-[900px]:grid-cols-2 max-[650px]:grid-cols-1">
          <div v-for="card in kpis" :key="card.label" :class="card.fase || card.ruta ? 'cursor-pointer' : ''"
            :role="card.fase || card.ruta ? 'button' : undefined" :tabindex="card.fase || card.ruta ? 0 : undefined"
            @click="irAKpi(card)" @keydown.enter="irAKpi(card)"
            @mouseenter="card.ruta === 'closing' && cargarCierresDetalle()"
            @focusin="card.ruta === 'closing' && cargarCierresDetalle()"
            class="group/kpi relative min-h-[155px] rounded-[18px] border border-slate-200 bg-white p-[18px] shadow-[0_2px_10px_rgba(15,23,42,0.035)] transition hover:z-40 hover:-translate-y-0.5 hover:shadow-[0_8px_25px_rgba(15,23,42,0.07)]">
            <div class="flex items-center justify-between">
              <div class="flex h-[40px] w-[40px] items-center justify-center rounded-[11px]" :class="{
                'bg-[rgba(45,140,74,0.1)] text-[#2d8c4a]': card.colorClass === 'kpi-green',
                'bg-slate-100 text-[#0a0a0a]': card.colorClass === 'kpi-black',
                'bg-orange-50 text-orange-600': card.colorClass === 'kpi-orange',
                'bg-red-50 text-red-600': card.colorClass === 'kpi-red',
                'bg-teal-50 text-teal-600': card.colorClass === 'kpi-teal',
              }">
                <svg v-if="card.icon === 'users'" viewBox="0 0 24 24" fill="none" class="h-[21px] w-[21px]">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" stroke="currentColor" stroke-width="1.8"
                    stroke-linecap="round" />
                  <circle cx="9" cy="7" r="4" stroke="currentColor" stroke-width="1.8" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke="currentColor" stroke-width="1.8"
                    stroke-linecap="round" />
                </svg>
                <svg v-else-if="card.icon === 'target'" viewBox="0 0 24 24" fill="none" class="h-[21px] w-[21px]">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8" />
                  <circle cx="12" cy="12" r="5" stroke="currentColor" stroke-width="1.8" />
                  <circle cx="12" cy="12" r="1.5" fill="currentColor" />
                </svg>
                <!-- ✅ icono desistidos -->
                <svg v-else-if="card.icon === 'x'" viewBox="0 0 24 24" fill="none" class="h-[21px] w-[21px]">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8" />
                  <path d="m9 9 6 6M15 9l-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                </svg>
                <!-- ✅ icono cierres -->
                <svg v-else-if="card.icon === 'flag'" viewBox="0 0 24 24" fill="none" class="h-[21px] w-[21px]">
                  <path d="M5 21V4M5 4h11l-2 4 2 4H5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                    stroke-linejoin="round" />
                </svg>
                <svg v-else viewBox="0 0 24 24" fill="none" class="h-[21px] w-[21px]">
                  <path d="m5 12 4 4L19 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                    stroke-linejoin="round" />
                </svg>
              </div>
            </div>

            <div class="mt-[14px] flex flex-col">
              <span class="text-[13px] font-medium text-slate-500">{{ card.label }}</span>
              <strong class="mt-[3px] text-[34px] font-bold leading-none tracking-[-0.04em]">{{ card.value
              }}</strong>
            </div>

            <!-- 🏁 MINI PANEL DE CIERRES (solo hover / foco) -->
            <div v-if="card.ruta === 'closing'" data-no-captura
              class="invisible absolute right-0 top-full z-40 w-[340px] max-w-[calc(100vw-48px)] translate-y-1 pt-2 opacity-0 transition duration-200 group-hover/kpi:visible group-hover/kpi:translate-y-0 group-hover/kpi:opacity-100 group-focus-within/kpi:visible group-focus-within/kpi:translate-y-0 group-focus-within/kpi:opacity-100">

              <div
                class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_16px_40px_rgba(15,23,42,0.14)]">

                <!-- Cabecera -->
                <div class="flex items-center justify-between bg-[#0a0a0a] px-4 py-3">
                  <div class="flex items-center gap-2">
                    <span class="h-1.5 w-1.5 rounded-full bg-[#2d8c4a]"></span>
                    <span class="text-[11px] font-bold uppercase tracking-[0.12em] text-white">Cierres por asesor</span>
                  </div>
                  <div class="flex items-baseline gap-1.5">
                    <span class="text-[10px] font-medium text-slate-400">Total</span>
                    <strong class="text-[18px] font-bold leading-none text-white">{{ totalCierresDetalle }}</strong>
                  </div>
                </div>

                <!-- Cargando -->
                <div v-if="cargandoCierres" class="animate-pulse space-y-3 p-4">
                  <div v-for="n in 4" :key="'sk-cierre-' + n" class="space-y-1.5">
                    <div class="h-3 w-24 rounded bg-slate-200"></div>
                    <div class="h-2 w-full rounded-full bg-slate-100"></div>
                  </div>
                </div>

                <!-- Error -->
                <p v-else-if="errorCierres" class="px-4 py-6 text-center text-xs text-red-500">{{ errorCierres }}</p>

                <!-- Vacío -->
                <p v-else-if="!cierresPorAsesor.length" class="px-4 py-6 text-center text-xs text-slate-400">
                  No hay cierres en este periodo
                </p>

                <!-- Lista agrupada -->
                <!-- Lista agrupada por asesor -->
                <ul v-else class="max-h-[300px] space-y-3.5 overflow-y-auto p-4">
                  <li v-for="a in cierresPorAsesor" :key="a.id">
                    <div class="flex items-center gap-3">
                      <span class="w-24 shrink-0 truncate text-[12px] font-semibold text-slate-700" :title="a.nombre">
                        {{ a.nombre }}
                      </span>
                      <span class="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <span class="block h-full rounded-full bg-[#2d8c4a] transition-all duration-500"
                          :style="{ width: a.percent + '%' }"></span>
                      </span>
                      <strong class="w-6 shrink-0 text-right text-[13px] font-bold text-slate-900">{{ a.total
                        }}</strong>
                    </div>

                    <!-- Desglose por proyecto -->
                    <div class="mt-1.5 flex flex-wrap gap-1 pl-[108px]">
                      <span v-for="p in a.proyectos" :key="p.nombre"
                        class="inline-flex items-center gap-1 rounded-md bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 ring-1 ring-slate-200/80">
                        {{ p.nombre }}
                        <b class="font-bold text-[#0d9488]">{{ p.cantidad }}</b>
                      </span>
                    </div>
                  </li>
                </ul>

                <!-- Pie -->
                <div class="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2.5">
                  <span class="text-[11px] text-slate-400">Click para ver todos los cierres</span>
                  <svg class="h-3.5 w-3.5 text-[#2d8c4a]" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    stroke-width="2.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </div>

          </div>
        </div>

        <!-- LEADS POR ETAPA -->
        <section
          class="mb-[14px] min-w-0 rounded-[18px] border border-slate-200 bg-white p-[20px] shadow-[0_2px_10px_rgba(15,23,42,0.035)]">
          <div class="mb-[20px] flex items-center gap-[10px]">
            <div class="flex h-[40px] w-[40px] items-center justify-center rounded-[10px] bg-[#2d8c4a]">
              <svg viewBox="0 0 24 24" fill="none" class="h-[22px] w-[22px] text-white">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" stroke="currentColor" stroke-width="1.8"
                  stroke-linecap="round" />
                <circle cx="9" cy="7" r="4" stroke="currentColor" stroke-width="1.8" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke="currentColor" stroke-width="1.8"
                  stroke-linecap="round" />
              </svg>
            </div>
            <h2 class="m-0 text-[16px] font-bold tracking-[-0.02em]">Leads por etapa</h2>
          </div>

          <div class="grid grid-cols-2 gap-x-[30px] gap-y-[16px] max-[900px]:grid-cols-1">
            <div v-for="etapa in leadsPorEtapa" :key="etapa.id" class="flex items-center gap-[10px]">
              <div class="w-[150px] shrink-0">
                <span class="text-[12px] font-medium text-slate-500">{{ etapa.nombre }}</span>
              </div>
              <div class="relative h-[30px] flex-1 rounded-[4px] bg-slate-100">
                <div class="h-full rounded-[4px] transition-all duration-500"
                  :style="{ width: `${getPorcentajeEtapa(etapa.valor)}%`, backgroundColor: etapa.color }"></div>
              </div>
              <div class="w-[40px] shrink-0 text-right">
                <strong class="text-[13px] font-bold text-slate-700">{{ etapa.valor }}</strong>
              </div>
            </div>
          </div>
        </section>

        <!-- CANDIDATOS + DESISTIDOS + 4 CONTADORES DE ACTIVIDADES + PROYECTOS + REASIGNADOS -->
        <div class="grid grid-cols-2 gap-[14px] max-[900px]:grid-cols-1">

          <!-- CANDIDATOS -->
          <section
            class="min-w-0 overflow-hidden rounded-[18px] border border-slate-200 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.035)]">
            <div class="flex h-[52px] items-center gap-[9px] bg-[#0a0a0a] px-[20px]">
              <div class="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[#2d8c4a]">
                <svg viewBox="0 0 24 24" fill="none" class="h-[18px] w-[18px] text-white">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" stroke="currentColor" stroke-width="1.8"
                    stroke-linecap="round" />
                  <circle cx="9" cy="7" r="4" stroke="currentColor" stroke-width="1.8" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke="currentColor" stroke-width="1.8"
                    stroke-linecap="round" />
                </svg>
              </div>
              <span class="text-[14px] font-bold text-white">Leads</span>
            </div>

            <div class="p-[20px]">
              <!-- ATENDIDOS -->
              <div class="mb-[16px] flex items-center gap-[8px]">
                <span class="w-[120px] shrink-0 truncate text-[12px] font-medium text-slate-500"
                  title="Atendidos">Atendidos</span>
                <div class="relative h-[30px] flex-1 rounded-[4px] bg-slate-100">
                  <div class="h-full rounded-[4px] bg-[#2d8c4a] transition-all duration-500"
                    :style="{ width: `${getPorcentajeCandidatos(candidatos.atendidos)}%` }"></div>
                </div>
                <strong class="w-[40px] shrink-0 text-right text-[13px] font-bold text-slate-700">{{
                  candidatos.atendidos
                }}</strong>
              </div>

              <!-- SIN ATENDER -->
              <div class="mb-[16px] flex items-center gap-[8px]">
                <span class="w-[120px] shrink-0 truncate text-[12px] font-medium text-slate-500" title="Sin atender">
                  Sin atender</span>
                <div class="relative h-[30px] flex-1 rounded-[4px] bg-slate-100">
                  <div class="h-full rounded-[4px] bg-[rgba(45,140,74,0.25)] transition-all duration-500"
                    :style="{ width: `${getPorcentajeCandidatos(candidatos.sinAtender)}%` }"></div>
                </div>
                <strong class="w-[40px] shrink-0 text-right text-[13px] font-bold text-slate-700">{{
                  candidatos.sinAtender
                }}</strong>
              </div>

              <!-- ✅ DESISTIÓ SIN CONTACTO REGISTRADO -->
              <div class="mb-[8px] flex items-center gap-[8px]">
                <span class="w-[120px] shrink-0 truncate text-[12px] font-medium text-slate-500"
                  title="Desistió sin contacto registrado">Desistidos sin atender</span>
                <div class="relative h-[30px] flex-1 rounded-[4px] bg-slate-100">
                  <div class="h-full rounded-[4px] bg-[#e5484d] transition-all duration-500"
                    :style="{ width: `${getPorcentajeCandidatos(candidatos.desistioSinContacto)}%` }"></div>
                </div>
                <strong class="w-[40px] shrink-0 text-right text-[13px] font-bold text-slate-700">{{
                  candidatos.desistioSinContacto }}</strong>
              </div>

              <!-- ESCALA -->
              <div class="ml-[128px] mr-[48px] flex justify-between text-[11px] text-slate-400">
                <span v-for="mark in candidatosEscala" :key="mark">{{ mark }}</span>
              </div>
            </div>
          </section>

          <!-- DESISTIDOS: GRÁFICO DE BARRAS -->
          <section
            class="min-w-0 rounded-[18px] border border-slate-200 bg-white p-[20px] shadow-[0_2px_10px_rgba(15,23,42,0.035)]">

            <!-- HEADER -->
            <div class="mb-[15px] flex items-start justify-between gap-[10px]">
              <div>
                <span class="mb-[4px] block text-[11px] font-bold tracking-[0.13em] text-[#2d8c4a]">
                  DESISTIDOS
                </span>

                <h2 class="m-0 text-[18px] font-bold tracking-[-0.02em]">
                  Motivos de desistimiento
                </h2>
              </div>

              <!-- TABS -->
              <div class="flex rounded-lg bg-slate-100 p-[3px]" data-no-captura>
                <button type="button" class="rounded-md px-[10px] py-[6px] text-[11px] font-bold transition" :class="desistimientoEtapa === 3
                  ? 'bg-white text-[#2d8c4a] shadow-sm'
                  : 'text-slate-400'
                  " @click="cambiarEtapaDesistimiento(3)">
                  Candidatos
                </button>

                <button type="button" class="rounded-md px-[10px] py-[6px] text-[11px] font-bold transition" :class="desistimientoEtapa === 8
                  ? 'bg-white text-[#2d8c4a] shadow-sm'
                  : 'text-slate-400'
                  " @click="cambiarEtapaDesistimiento(8)">
                  Oportunidad
                </button>
              </div>
            </div>

            <!-- TOTAL -->
            <div class="mb-[17px] flex items-center justify-between">
              <span class="text-[12px] text-slate-400">
                Total desistimientos
              </span>

              <strong class="text-[24px] font-bold text-[#0a0a0a]">
                {{ totalDesistimientos }}
              </strong>
            </div>

            <!-- BARRAS -->
            <div v-if="desistimientosFiltrados.length" class="space-y-[14px]">

              <div v-for="motivo in desistimientosFiltrados"
                :key="`${motivo.id_etapa}-${motivo.motivo}-${motivo.motivo_nombre}`"
                class="flex items-center gap-[10px]">

                <!-- MOTIVO -->
                <div class="w-[125px] shrink-0">
                  <span class="block truncate text-[12px] font-medium text-slate-500" :title="motivo.motivo_nombre">
                    {{ motivo.motivo_nombre }}
                  </span>
                </div>

                <!-- BARRA -->
                <div class="relative h-[30px] flex-1 rounded-[5px] bg-slate-100">
                  <div class="h-full rounded-[5px] bg-[#2d8c4a] transition-all duration-500" :style="{
                    width: `${getPorcentajeDesistimiento(Number(motivo.cantidad))}%`
                  }"></div>
                </div>

                <!-- PORCENTAJE FUERA DE LA BARRA -->
                <strong v-if="Number(motivo.cantidad) > 0"
                  class="w-[45px] shrink-0 text-right text-[12px] font-bold text-slate-700">
                  {{ getPorcentajeDesistimiento(Number(motivo.cantidad)).toFixed(1) }}%
                </strong>

                <!-- CANTIDAD -->
                <strong class="w-[38px] shrink-0 text-right text-[14px] font-bold text-slate-900">
                  {{ motivo.cantidad }}
                </strong>
              </div>

            </div>

            <!-- SIN DATOS -->
            <div v-else class="flex h-[170px] items-center justify-center">
              <span class="text-[13px] text-slate-400">
                No hay desistimientos registrados
              </span>
            </div>

          </section>

          <!-- 4 CONTADORES DE ACTIVIDADES -->
          <section v-for="grafico in actividadesGraficos" :key="grafico.key"
            class="min-w-0 overflow-hidden rounded-[18px] border border-slate-200 bg-white p-[20px] shadow-[0_2px_10px_rgba(15,23,42,0.035)]">

            <div class="flex items-center justify-between gap-[12px]">
              <div class="flex items-center gap-[12px] min-w-0">
                <!-- ICONO -->
                <div class="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[11px]" :style="{
                  backgroundColor: `${grafico.color}18`,
                  color: grafico.color
                }">
                  <!-- CALENDARIO (visitas) -->
                  <svg v-if="grafico.key === 'visitas_pendientes' || grafico.key === 'visitas_realizadas'"
                    viewBox="0 0 24 24" fill="none" class="h-[21px] w-[21px]">
                    <rect x="3" y="4" width="18" height="17" rx="2" stroke="currentColor" stroke-width="1.8" />
                    <path d="M16 2v4M8 2v4M3 9h18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                    <path d="M8 13h2M14 13h2M8 17h2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
                  </svg>

                  <!-- VIDEOLLAMADA -->
                  <svg v-else viewBox="0 0 24 24" fill="none" class="h-[21px] w-[21px]">
                    <rect x="3" y="6" width="13" height="12" rx="2" stroke="currentColor" stroke-width="1.8" />
                    <path d="m16 10 5-3v10l-5-3" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
                  </svg>
                </div>

                <div class="min-w-0">
                  <h3 class="m-0 truncate text-[14px] font-bold text-slate-800">{{ grafico.titulo }}</h3>
                  <span class="text-[11px] text-slate-400">{{ subtituloActividad }}</span>
                </div>
              </div>

              <!-- CONTADOR -->
              <strong class="text-[34px] font-bold leading-none tracking-[-0.04em]" :style="{ color: grafico.color }">
                {{ totalActividad(grafico.tipo, grafico.estado) }}
              </strong>
            </div>
          </section>

          <!-- LEADS POR PROYECTO -->
          <section
            class="min-w-0 rounded-[18px] border border-slate-200 bg-white p-[20px] shadow-[0_2px_10px_rgba(15,23,42,0.035)]">

            <div class="mb-[15px] flex items-start justify-between gap-[10px]">
              <div>
                <span class="mb-[4px] block text-[11px] font-bold tracking-[0.13em] text-[#2d8c4a]">
                  PROYECTOS
                </span>

                <h2 class="m-0 text-[18px] font-bold tracking-[-0.02em]">
                  Leads por proyecto
                </h2>
              </div>

              <div class="text-right">
                <span class="block text-[11px] text-slate-400">Total</span>
                <strong class="text-[24px] font-bold text-[#0a0a0a]">
                  {{ totalLeadsProyectos }}
                </strong>
              </div>
            </div>

            <div v-if="leadsPorProyectoVista.length" class="max-h-[260px] space-y-[14px] overflow-y-auto pr-1">
              <div v-for="proyecto in leadsPorProyectoVista" :key="proyecto.id" class="flex items-center gap-[10px]">
                <div class="w-[125px] shrink-0">
                  <span class="block truncate text-[12px] font-medium text-slate-500" :title="proyecto.nombre">
                    {{ proyecto.nombre }}
                  </span>
                </div>

                <div class="relative h-[30px] flex-1 overflow-hidden rounded-[5px] bg-slate-100">
                  <div class="h-full rounded-[5px] bg-[#2d8c4a] transition-all duration-500"
                    :style="{ width: `${proyecto.cantidad > 0 ? Math.max(proyecto.percent, 3) : 0}%` }">
                  </div>
                </div>

                <strong class="w-[38px] shrink-0 text-right text-[14px] font-bold text-slate-900">
                  {{ proyecto.cantidad }}
                </strong>
              </div>
            </div>

            <div v-else class="flex h-[170px] items-center justify-center">
              <span class="text-[13px] text-slate-400">
                No hay leads por proyecto
              </span>
            </div>
          </section>

          <!-- LEADS REASIGNADOS (POR ASESOR) -->
          <section
            class="min-w-0 rounded-[18px] border border-slate-200 bg-white p-[20px] shadow-[0_2px_10px_rgba(15,23,42,0.035)]">

            <!-- HEADER + TOTAL GENERAL -->
            <div class="mb-[15px] flex items-start justify-between gap-[10px]">
              <div>
                <span class="mb-[4px] block text-[11px] font-bold tracking-[0.13em] text-[#2d8c4a]">
                  REASIGNACIONES
                </span>

                <h2 class="m-0 text-[18px] font-bold tracking-[-0.02em]">
                  Leads reasignados
                </h2>
              </div>

              <!-- CUADRITO TOTAL GENERAL (global, no es por asesor) -->
              <div class="shrink-0 rounded-[12px] border border-slate-200 bg-slate-50 px-[14px] py-[8px] text-right">
                <span class="block text-[11px] font-medium text-slate-400">Total general</span>
                <strong class="block text-[26px] font-bold leading-none tracking-[-0.03em] text-[#0a0a0a]">
                  {{ totalGeneralReasignados }}
                </strong>
              </div>
            </div>

            <!-- LEYENDA -->
            <div class="mb-[12px] flex items-center gap-[16px] text-[11px] font-medium text-slate-500">
              <span class="flex items-center gap-[6px]">
                <span class="h-[10px] w-[10px] rounded-[3px] bg-[#2d8c4a]"></span>
                Recibidas
              </span>
              <span class="flex items-center gap-[6px]">
                <span class="h-[10px] w-[10px] rounded-[3px] bg-[#f39c35]"></span>
                Realizadas
              </span>
            </div>

            <!-- LISTA POR ASESOR -->
            <div v-if="reasignadosPorAsesor.length" class="max-h-[260px] space-y-[14px] overflow-y-auto pr-1">
              <div v-for="asesor in reasignadosPorAsesor" :key="asesor.id" class="flex items-start gap-[10px]">

                <!-- NOMBRE -->
                <div class="w-[125px] shrink-0 pt-[2px]">
                  <span class="block truncate text-[12px] font-medium text-slate-500" :title="asesor.nombre">
                    {{ asesor.nombre }}
                  </span>
                </div>

                <!-- BARRA REALIZADAS -->
                <div class="flex flex-1 flex-col gap-[5px]">
                  <div class="flex items-center gap-[8px]">
                    <div class="relative h-[14px] flex-1 overflow-hidden rounded-[4px] bg-slate-100">
                      <div class="h-full rounded-[4px] bg-[#f39c35] transition-all duration-500"
                        :style="{ width: `${getPorcentajeReasignado(asesor.realizadas)}%` }"></div>
                    </div>
                    <strong class="w-[24px] shrink-0 text-right text-[12px] font-bold text-slate-700">
                      {{ asesor.realizadas }}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <!-- SIN DATOS -->
            <div v-else class="flex h-[170px] items-center justify-center">
              <span class="text-[13px] text-slate-400">
                No hay reasignaciones registradas
              </span>
            </div>
          </section>
        </div>
      </template>

      <!-- ================================================= -->
      <!-- COMERCIAL -->
      <!-- ================================================= -->
      <DashboardComercial v-else-if="activeTab === 'comercial'" :fecha-inicio="fechaInicio" :fecha-fin="fechaFin"
        :id-asesor="idAsesorNumerico" />
      <!-- ================================================= -->
      <!-- CONTACTABILIDAD -->
      <!-- ================================================= -->
      <DashboardContactabilidad v-else-if="activeTab === 'contactabilidad'" :fecha-inicio="fechaInicio"
        :fecha-fin="fechaFin" :id-asesor="idAsesorNumerico" />

      <!-- ================================================= -->
      <!-- CIERRES -->
      <!-- ================================================= -->
      <DashboardCierre v-else-if="activeTab === 'cierres'" :fecha-inicio="fechaInicio" :fecha-fin="fechaFin"
        :id-asesor="idAsesorNumerico" />
    </div>
    <!-- 📸 FIN DE LA ZONA CAPTURADA (genérica) -->

    <!-- ✨ PANEL DEL ANALISTA IA (oculto si es agente) — fuera de la captura -->
    <DashboardAnalistaIA v-if="!esAgent" v-model:abierto="iaAbierta" :fecha-inicio="fechaInicio" :fecha-fin="fechaFin"
      :id-asesor="idAsesorNumerico" />
    <ModalExportarLeads v-model:abierto="exportarAbierto" :fecha-inicio="fechaInicio" :fecha-fin="fechaFin"
      :id-asesor="idAsesorNumerico" :asesores="asesores" :es-agent="esAgent" />
  </div>
</template>

<script src="./DashboardAllView.ts" lang="ts"></script>

<!-- 📸 estilos sin scoped, para que afecten también a los 3 dashboards hijos -->
<style>
/* ===================== CAPTURA GENÉRICA (pestañas hijas) ===================== */
.captura-activa,
.captura-activa * {
  transition: none !important;
  animation: none !important;
}

.captura-activa .overflow-y-auto,
.captura-activa .overflow-auto {
  max-height: none !important;
  overflow: visible !important;
}

.captura-activa [class*='max-h-'] {
  max-height: none !important;
}

.captura-activa .truncate {
  overflow: visible !important;
  text-overflow: clip !important;
  white-space: normal !important;
  word-break: break-word;
}

/* Modo captura: sin filtros/tabs ocupando espacio, con aire alrededor y
   encabezado con el mismo estilo que la lámina General */
.captura-activa {
  padding: 28px 36px 34px !important;
  margin: 0 !important;
}

.captura-activa [data-no-captura] {
  display: none !important;
}

.captura-activa .cap-header {
  padding: 12px 28px 12px 14px;
  border-radius: 12px;
  background: #fff;
}

.captura-activa .cap-titulo {
  padding: 4px 0 4px 16px;
  border-left: 5px solid #2d8c4a;
}

.captura-activa .cap-titulo h1 {
  font-size: 30px !important;
}

.captura-activa .cap-titulo p {
  margin-top: 6px !important;
  font-size: 15px !important;
}

/* ===================== LÁMINA (pestaña General) · DISEÑO PROFESIONAL ===================== */
.slide-fuera {
  position: fixed;
  left: -20000px;
  top: 0;
  pointer-events: none;
}

/*
  El ancho y el alto mínimo los pone el .ts (:style="slideEstilo") para que la
  lámina siempre quede en proporción 16:9 y llene toda la imagen.
  Los valores de abajo son solo de respaldo.
*/
.slide-lienzo {
  width: 1920px;
  min-height: 1080px;
  box-sizing: border-box;
  padding: 36px 48px 40px;
  display: flex;
  flex-direction: column;
  gap: 22px;
  background: #f8faf9;
  color: #0a0a0a;
  font-family: inherit;
  font-variant-numeric: tabular-nums;
  -webkit-font-smoothing: antialiased;
}

.slide-lienzo,
.slide-lienzo * {
  transition: none !important;
  animation: none !important;
  box-sizing: border-box;
}

/* ---------- Encabezado ---------- */
.sl-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 28px 12px 14px;
  border-radius: 12px;
  background: #fff;
}

.sl-h1 {
  margin: 0;
  padding: 4px 0 4px 16px;
  border-left: 5px solid #2d8c4a;
  font-size: 34px;
  line-height: 1.1;
  font-weight: 700;
  letter-spacing: -0.03em;
  color: #0a0a0a;
}

.sl-h1-sub {
  margin-left: 6px;
  font-size: 19px;
  font-weight: 500;
  letter-spacing: 0;
  color: #64748b;
}

.sl-header-der {
  display: flex;
  align-items: center;
  gap: 20px;
}

.sl-asesor {
  padding: 0;
  font-size: 18px;
  font-weight: 600;
  color: #475569;
}

.sl-logo {
  height: 44px;
  width: auto;
}

/* ---------- KPIs ---------- */
.sl-kpis {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 18px;
}

.sl-kpi {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px 22px;
  border-radius: 14px;
  border: 1px solid #e2e8f0;
  background: #fff;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}

.sl-kpi-txt {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.sl-kpi-ic {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 12px;
}

.sl-kpi-ic i {
  display: block;
  width: 18px;
  height: 18px;
  border: 3px solid currentColor;
  border-radius: 50%;
}

.sl-ic-kpi-green {
  background: rgba(45, 140, 74, 0.1);
  color: #2d8c4a;
}

.sl-ic-kpi-black {
  background: #f1f5f9;
  color: #0a0a0a;
}

.sl-ic-kpi-orange {
  background: #fff7ed;
  color: #ea580c;
}

.sl-ic-kpi-red {
  background: #fef2f2;
  color: #dc2626;
}

.sl-ic-kpi-teal {
  background: #f0fdfa;
  color: #0d9488;
}

.sl-kpi-label {
  font-size: 15px;
  font-weight: 500;
  color: #64748b;
}

.sl-kpi-valor {
  font-size: 38px;
  line-height: 1;
  font-weight: 700;
  letter-spacing: -0.03em;
  color: #0a0a0a;
}

/* ---------- Cuerpo ---------- */
.sl-cuerpo {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18px;
  align-items: stretch;
}

.sl-col {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

/* Cada bloque de la columna crece (el peso lo da el style inline de cada uno) */
.sl-col>* {
  flex: 1 1 auto;
}

.sl-card {
  display: flex;
  flex-direction: column;
  padding: 22px 26px;
  border-radius: 14px;
  border: 1px solid #e2e8f0;
  background: #fff;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}

.sl-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f1f5f9;
}

.sl-eyebrow {
  display: block;
  margin-bottom: 4px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #2d8c4a;
}

.sl-h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: #0a0a0a;
}

.sl-total {
  text-align: right;
}

.sl-total span {
  display: block;
  font-size: 12px;
  font-weight: 500;
  color: #94a3b8;
}

.sl-total strong {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.02em;
  color: #0a0a0a;
}

.sl-total-caja {
  padding: 6px 14px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
}

.sl-leyenda {
  display: flex;
  gap: 18px;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 500;
  color: #64748b;
}

.sl-leyenda i {
  display: inline-block;
  width: 11px;
  height: 11px;
  margin-right: 6px;
  border-radius: 3px;
  vertical-align: -1px;
}

/* ---------- Tarjeta con barra negra (Leads) ---------- */
.sl-card-oscura {
  padding: 0;
  overflow: hidden;
}

.sl-barra-negra {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 52px;
  padding: 0 26px;
  background: #0a0a0a;
  font-size: 17px;
  font-weight: 700;
  color: #fff;
}

.sl-circulo-verde {
  display: inline-block;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #2d8c4a;
}

.sl-pad {
  padding: 18px 26px 22px;
}

/* ---------- Listas de barras ---------- */
.sl-lista {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-evenly;
  gap: 8px;
}

.sl-fila {
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 30px;
}

.sl-label {
  flex-shrink: 0;
  width: 200px;
  font-size: 15px;
  font-weight: 500;
  line-height: 1.2;
  color: #475569;
  white-space: normal;
  word-break: break-word;
}

.sl-track {
  flex: 1;
  height: 14px;
  border-radius: 99px;
  background: #eef2f1;
  overflow: hidden;
}

.sl-fill {
  height: 100%;
  min-width: 3px;
  border-radius: 99px;
}

.sl-pct {
  flex-shrink: 0;
  width: 54px;
  text-align: right;
  font-size: 13px;
  font-weight: 600;
  color: #64748b;
}

.sl-valor {
  flex-shrink: 0;
  min-width: 44px;
  text-align: right;
  font-size: 17px;
  font-weight: 700;
  color: #0f172a;
}

.sl-vacio {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 70px;
  font-size: 15px;
  color: #94a3b8;
}

/* ---------- Reasignados: 2 columnas (nombre + valor arriba, barra abajo) ---------- */
.sl-lista-2col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 30px;
  row-gap: 10px;
  align-content: space-evenly;
}

.sl-celda {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  min-width: 0;
}

.sl-celda-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.sl-celda-nombre {
  min-width: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.2;
  color: #475569;
}

/* ---------- Actividades 2x2 ---------- */
.sl-act-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-auto-rows: 1fr;
  gap: 18px;
}

.sl-act {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 16px 22px;
}

.sl-act-txt {
  min-width: 0;
}

.sl-act-titulo {
  margin: 0 0 3px;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.2;
  color: #1e293b;
}

.sl-act-sub {
  font-size: 12px;
  color: #94a3b8;
}

.sl-act-valor {
  font-size: 38px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.03em;
}
</style>