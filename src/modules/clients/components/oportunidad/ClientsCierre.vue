<template>
  <div class="p-6 space-y-5">

    <!-- LOADING INICIAL -->
    <div v-if="cargando" class="bg-white border border-slate-200 rounded-2xl shadow-sm p-8">
      <div class="flex flex-col items-center justify-center gap-4 py-12">
        <div class="relative w-12 h-12">
          <div class="absolute inset-0 rounded-full border-4 border-slate-200"></div>
          <div
            class="absolute inset-0 rounded-full border-4 border-transparent border-t-[#2d8c4a] border-r-[#2d8c4a] animate-spin">
          </div>
        </div>
        <p class="text-sm text-slate-500 font-medium">
          Cargando proceso de cierre...
        </p>
      </div>
    </div>

    <!-- ERROR ALERT -->
    <div v-if="errores && !cargando" class="bg-rose-50 border border-rose-200 rounded-2xl shadow-sm p-4">
      <div class="flex items-start gap-3">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
          class="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 8v4M12 16h.01" />
        </svg>
        <div class="flex-1">
          <h3 class="text-sm font-semibold text-rose-900">Error</h3>
          <p class="text-sm text-rose-700 mt-1">{{ errores }}</p>
        </div>
      </div>
    </div>

    <div v-if="!cargando" class="bg-white border border-slate-200 rounded-2xl shadow-sm relative">

      <!-- Overlay durante actualización -->
      <div v-if="actualizando"
        class="absolute inset-0 bg-white/50 rounded-2xl backdrop-blur-sm z-10 flex items-center justify-center">
        <div class="flex flex-col items-center gap-2">
          <div class="relative w-8 h-8">
            <div class="absolute inset-0 rounded-full border-2 border-slate-200"></div>
            <div class="absolute inset-0 rounded-full border-2 border-transparent border-t-[#2d8c4a] animate-spin">
            </div>
          </div>
          <p class="text-xs text-slate-500 font-medium">Actualizando...</p>
        </div>
      </div>

      <div class="flex items-center justify-between px-6 py-5 border-b border-slate-100">
        <div class="flex items-center gap-2">
          <span class="w-1.5 h-1.5 rounded-full bg-[#2d8c4a]"></span>
          <h2 class="text-sm font-semibold text-slate-900 uppercase tracking-wide">
            Formalización de Venta
          </h2>
        </div>
        <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
          {{ completados }}/{{ pasos.length }} completados
        </span>
      </div>

      <!-- Barra de progreso -->
      <div class="px-6 pt-5">
        <div class="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
          <div class="h-full bg-[#2d8c4a] transition-all duration-300" :style="{ width: progreso + '%' }" />
        </div>
      </div>

      <!-- Checklist -->
      <div class="px-6 py-6">

        <!-- DATOS DEL CIERRE (obligatorio; también aplica a cierres antiguos sin datos) -->
        <div v-if="!tieneDatosCierre && (!cierreFinalizado || puedeEditarDatos)"
          class="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border-2 border-dashed border-[#2d8c4a] bg-[#2d8c4a]/5 px-5 py-4">
          <div>
            <p class="text-sm font-semibold text-slate-900">Primero registra los datos del cierre</p>
            <p class="text-xs text-slate-500">Depto, estacionamiento y monto de la venta.</p>
          </div>
          <button @click="mostrarModalDatos = true" :disabled="actualizando"
            class="px-4 py-2 rounded-lg bg-[#2d8c4a] hover:bg-[#256e3c] text-white text-sm font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed">
            Registrar datos del cierre
          </button>
        </div>

        <div v-else-if="resumenDatos"
          class="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#2d8c4a] bg-[#2d8c4a]/5 px-5 py-4">
          <div class="min-w-0">
            <p class="text-sm font-semibold text-slate-900 mb-2">Datos del cierre registrados</p>
            <div class="flex flex-wrap gap-2">
              <span class="chip">Proyecto <b>{{ resumenDatos.proyecto }}</b></span>
              <span class="chip">Depto <b>{{ resumenDatos.departamento }}</b></span>
              <span class="chip">Estac. <b>{{ resumenDatos.estacionamiento }}</b></span>
              <span class="chip">Monto depto <b>{{ resumenDatos.montoDepto }}</b></span>
              <span class="chip">Total <b>{{ resumenDatos.total }}</b></span>
              <span class="chip">Pago <b>{{ resumenDatos.pago }}</b></span>
            </div>
          </div>
          <button v-if="puedeEditarDatos" @click="mostrarModalDatos = true" :disabled="actualizando"
            class="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed">
            Editar
          </button>
        </div>

        <ul class="space-y-2">
          <li v-for="(paso, i) in pasos" :key="paso.id">

            <button @click="toggle(paso)"
              :disabled="actualizando || paso.bloqueado || paso.requiereEvidencia || cierreFinalizado || !tieneDatosCierre"
              class="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border transition-colors duration-200 text-left disabled:opacity-40 disabled:cursor-not-allowed"
              :class="paso.completado
                ? 'border-[#2d8c4a] bg-[#2d8c4a]/5'
                : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'">
              <span
                class="w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors duration-200"
                :class="paso.completado
                  ? 'border-[#2d8c4a] bg-[#2d8c4a]'
                  : 'border-slate-300'">
                <svg v-if="paso.completado" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3"
                  class="w-3 h-3">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </span>

              <div class="flex-1">
                <p class="text-sm font-medium transition-colors duration-200"
                  :class="paso.completado ? 'text-[#2d8c4a]' : 'text-slate-700'">
                  {{ paso.titulo }}
                </p>

              </div>

              <span class="text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                Paso {{ i + 1 }}
              </span>
            </button>

            <!-- Bloque de documentos: solo para el paso de Sperant -->
            <div v-if="paso.requiereEvidencia && !paso.bloqueado"
              class="mt-2 ml-4 pl-4 border-l-2 border-slate-100 space-y-3">

              <!-- Documentos ya registrados -->
              <div v-if="cargandoDocumentos" class="flex items-center gap-2 py-2">
                <div class="relative w-4 h-4">
                  <div class="absolute inset-0 rounded-full border-2 border-slate-200"></div>
                  <div
                    class="absolute inset-0 rounded-full border-2 border-transparent border-t-[#2d8c4a] animate-spin">
                  </div>
                </div>
                <span class="text-xs text-slate-400">Cargando documentos...</span>
              </div>

              <ul v-else-if="documentos.length > 0" class="space-y-1.5">
                <li v-for="doc in documentos" :key="doc.id"
                  class="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-100">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                    class="w-4 h-4 text-[#2d8c4a] shrink-0">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <path d="M14 2v6h6" />
                  </svg>
                  <a :href="doc.url_documento" target="_blank" rel="noopener noreferrer"
                    class="flex-1 text-xs font-medium text-slate-600 hover:text-[#2d8c4a] truncate">
                    {{ doc.nombre_documento }}
                  </a>
                  <button v-if="puedeEliminarDocumento" @click="eliminarDocumento(doc)"
                    :disabled="eliminandoDocumentoId === doc.id"
                    class="text-slate-300 hover:text-rose-500 disabled:opacity-50 shrink-0">
                    <svg v-if="eliminandoDocumentoId !== doc.id" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      stroke-width="2" class="w-4 h-4">
                      <path
                        d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6" />
                    </svg>
                    <div v-else class="relative w-4 h-4">
                      <div class="absolute inset-0 rounded-full border-2 border-slate-200"></div>
                      <div
                        class="absolute inset-0 rounded-full border-2 border-transparent border-t-rose-500 animate-spin">
                      </div>
                    </div>
                  </button>
                </li>
              </ul>

              <!-- Selector de archivo (siempre disponible, permite subir varios) -->
              <div>
                <label
                  class="flex items-center gap-3 border-2 border-dashed border-slate-200 rounded-xl px-4 py-3 cursor-pointer hover:border-[#2d8c4a] hover:bg-[#2d8c4a]/5 transition-colors"
                  :class="{ 'opacity-50 pointer-events-none': !puedeSubirDocumentos }">
                  <input type="file" accept="image/*,.pdf" class="hidden"
                    :disabled="subiendoDocumento || !puedeSubirDocumentos"
                    @change="e => onArchivoSeleccionado(e, paso)" />

                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                    class="w-5 h-5 text-slate-300 shrink-0">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <path d="M17 8l-5-5-5 5" />
                    <path d="M12 3v12" />
                  </svg>
                  <span class="text-sm text-slate-500 font-medium">
                    Subir evidencia (imagen o PDF)
                  </span>
                </label>
              </div>

              <!-- Archivo pendiente de confirmar -->
              <div v-if="paso.evidenciaNombre"
                class="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#2d8c4a]/5 border border-[#2d8c4a]/20">
                <svg viewBox="0 0 24 24" fill="none" stroke="#2d8c4a" stroke-width="2" class="w-5 h-5 shrink-0">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                <span class="flex-1 text-sm text-[#2d8c4a] font-medium truncate">
                  {{ paso.evidenciaNombre }}
                </span>

                <button v-if="!paso.evidenciaPreview" disabled class="text-xs text-slate-400 font-medium">
                  Leyendo...
                </button>

                <template v-else>
                  <button @click="cancelarArchivoSeleccionado(paso)" :disabled="subiendoDocumento"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:bg-slate-100 disabled:opacity-50">
                    Cancelar
                  </button>
                  <button @click="confirmarSubidaDocumento(paso)" :disabled="subiendoDocumento || !puedeSubirDocumentos"
                    class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2d8c4a] hover:bg-[#256e3c] text-white text-xs font-semibold transition-colors duration-200 disabled:opacity-50">
                    {{ subiendoDocumento ? 'Subiendo...' : 'Confirmar subida' }}
                  </button>
                </template>
              </div>
            </div>

          </li>
        </ul>

        <!-- ACCIONES -->
        <div v-if="mostrarAcciones" class="mt-5 pt-5 border-t border-slate-100">
          <div class="flex flex-wrap gap-2 sm:justify-end">

            <button v-if="puedeContactar && !cierreFinalizado" @click="abrirModalDesistio" :disabled="actualizando"
              class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-sm font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
                <circle cx="12" cy="12" r="9" />
                <path d="M9 9l6 6M15 9l-6 6" />
              </svg>
              Desistió
            </button>

            <button v-if="puedeContactar && !cierreFinalizado" @click="marcarRealizado"
              :disabled="actualizando || finalizandoRealizado || !tieneDatosCierre"
              class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              {{ finalizandoRealizado ? 'Guardando...' : 'Realizado' }}
            </button>

          </div>
        </div>

      </div>

    </div>

  </div>

  <!-- MODAL DATOS DEL CIERRE -->
  <ModalDatosCierre
    :abierto="mostrarModalDatos"
    :id-etapa-cierre="idEtapaCierre"
    :datos="datosCierre"
    :proyectos="proyectos"
    :forma-pago="formaPago"
    :cliente="cliente"
    :fuente="fuente"
    :asesor="asesor"
    @cerrar="mostrarModalDatos = false"
    @guardado="onDatosGuardados" />

  <!-- MODAL DESISTIO -->
  <div v-if="mostrarModalDesistio"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
    <div class="bg-white rounded-2xl shadow-xl w-full max-w-md">

      <div class="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <h3 class="text-sm font-semibold text-slate-900">Motivo de desistimiento</h3>
        <button @click="cerrarModalDesistio" :disabled="enviandoDesistio"
          class="text-slate-400 hover:text-slate-600 disabled:opacity-50">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="px-6 py-5 space-y-2 max-h-80 overflow-y-auto">
        <div v-if="cargandoOpciones" class="flex justify-center py-6">
          <div class="relative w-6 h-6">
            <div class="absolute inset-0 rounded-full border-2 border-slate-200"></div>
            <div class="absolute inset-0 rounded-full border-2 border-transparent border-t-[#2d8c4a] animate-spin">
            </div>
          </div>
        </div>

        <button v-for="opcion in opcionesDesistio" :key="opcion.id" @click="motivoSeleccionado = opcion.id"
          :disabled="enviandoDesistio"
          class="w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all disabled:opacity-50"
          :class="motivoSeleccionado === opcion.id
            ? 'border-[#2d8c4a] bg-[#2d8c4a]/5'
            : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'">
          <span class="w-4 h-4 rounded-full border flex items-center justify-center shrink-0"
            :class="motivoSeleccionado === opcion.id ? 'border-[#2d8c4a] bg-[#2d8c4a]' : 'border-slate-300'">
            <svg v-if="motivoSeleccionado === opcion.id" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3"
              class="w-2.5 h-2.5">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </span>
          <p class="text-sm font-medium text-slate-700">{{ opcion.nombre }}</p>
        </button>

        <div v-if="esMotivoOtro" class="mt-3">
          <label for="motivo-otro" class="block text-sm font-medium text-slate-700 mb-1.5">
            Especifica el motivo
          </label>

          <textarea id="motivo-otro" v-model="motivoOtro" rows="4" maxlength="500"
            placeholder="Ingresa el motivo del desistimiento..." :disabled="enviandoDesistio"
            class="w-full resize-none rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-100 disabled:bg-slate-50 disabled:cursor-not-allowed"></textarea>

          <div class="mt-1 text-right text-xs text-slate-400">
            {{ motivoOtro.length }}/500
          </div>
        </div>

        <p v-if="!cargandoOpciones && opcionesDesistio.length === 0" class="text-sm text-slate-400 text-center py-4">
          No hay opciones disponibles.
        </p>
      </div>

      <div class="flex justify-end gap-2 px-6 py-4 border-t border-slate-100">
        <button @click="cerrarModalDesistio" :disabled="enviandoDesistio"
          class="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">
          Cancelar
        </button>
        <button @click="confirmarDesistio" :disabled="!motivoSeleccionado ||
          enviandoDesistio ||
          (esMotivoOtro && !motivoOtro.trim())
          "
          class="px-4 py-2 rounded-lg text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50 disabled:cursor-not-allowed">
          {{ enviandoDesistio ? 'Guardando...' : 'Confirmar desistimiento' }}
        </button>
      </div>

    </div>
  </div>

  <!-- CELEBRACION VENTA REALIZADA -->
  <Transition name="celebracion-fade">
    <div v-if="mostrarCelebracion"
      class="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm overflow-hidden">

      <!-- Confetti -->
      <div class="absolute inset-0 pointer-events-none overflow-hidden">
        <span v-for="c in confetti" :key="c.id" class="confetti-pieza" :style="{
          left: c.left + '%',
          backgroundColor: c.color,
          animationDuration: c.duration + 's',
          animationDelay: c.delay + 's',
          width: c.size + 'px',
          height: (c.size * 0.4) + 'px'
        }">
        </span>
      </div>

      <!-- Card -->
      <div
        class="relative bg-white rounded-3xl shadow-2xl px-10 py-10 max-w-sm w-full mx-4 text-center celebracion-card">
        <div
          class="mx-auto w-20 h-20 rounded-full bg-[#2d8c4a]/10 flex items-center justify-center mb-5 celebracion-icono">
          <svg viewBox="0 0 24 24" fill="none" stroke="#2d8c4a" stroke-width="2" class="w-10 h-10">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </div>
        <h2 class="text-xl font-bold text-slate-900 mb-1">¡Venta realizada! 🎉</h2>
        <p class="text-sm text-slate-500 mb-6">
          Excelente trabajo, la etapa de cierre se finalizó con éxito.
        </p>
        <button @click="cerrarCelebracion"
          class="w-full px-5 py-3 rounded-xl bg-[#2d8c4a] hover:bg-[#256e3c] text-white text-sm font-semibold transition-colors duration-200">
          Continuar
        </button>
      </div>
    </div>
  </Transition>
</template>

<script src="./ClientsCierre.ts" lang="ts"></script>

<style scoped>
.chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid rgb(226 232 240);
  background: white;
  font-size: 0.75rem;
  color: rgb(100 116 139);
}

.chip b {
  color: rgb(15 23 42);
  font-weight: 600;
}

.confetti-pieza {
  position: absolute;
  top: -20px;
  border-radius: 2px;
  animation-name: caer-confetti;
  animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1);
  animation-fill-mode: forwards;
  opacity: 0.9;
}

@keyframes caer-confetti {
  0% {
    transform: translateY(-10vh) rotate(0deg);
    opacity: 1;
  }

  100% {
    transform: translateY(110vh) rotate(720deg);
    opacity: 0;
  }
}

.celebracion-icono {
  animation: rebote-icono 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes rebote-icono {
  0% {
    transform: scale(0);
    opacity: 0;
  }

  60% {
    transform: scale(1.15);
    opacity: 1;
  }

  100% {
    transform: scale(1);
  }
}

.celebracion-card {
  animation: aparecer-card 0.4s ease-out;
}

@keyframes aparecer-card {
  0% {
    transform: scale(0.85) translateY(20px);
    opacity: 0;
  }

  100% {
    transform: scale(1) translateY(0);
    opacity: 1;
  }
}

.celebracion-fade-enter-active,
.celebracion-fade-leave-active {
  transition: opacity 0.25s ease;
}

.celebracion-fade-enter-from,
.celebracion-fade-leave-to {
  opacity: 0;
}
</style>