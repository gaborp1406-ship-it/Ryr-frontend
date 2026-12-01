export interface IEmbudoCliente {
  id_lead: number;
  nombre: string;
  dni: string | null;
  telefono: string | null;
  proyecto: string | null;
  fuente: string | null;
  tipo_credito: string | null;
  etapa_actual: string | null;
  estado_label: string | null;
  ingreso: string | null;
  primer_contacto: string | null;
  canal_primer_contacto: string | null;
  segundos_primer_contacto: number | null;
  whatsapp: { fecha: string; mensaje: string | null; url: string | null }[];
  notas: { fecha: string; mensaje: string }[];
  reunion: {
    fecha_hora: string; tipo: string | null; estado: string | null;
    titulo: string | null; descripcion: string | null; realizada_fecha: string | null;
  } | null;
  atencion: { ultima_llamada: string | null; reuniones_historial: number };
  negociacion: {
    fecha: string; proforma_enviada: boolean;
    pasos_ok: number; pasos_total: number; resultado: string | null;
  } | null;
  cierre: {
    abono_inicial: boolean; firma_minuta: boolean; subida_documentos: boolean;
    pasos_ok: number; pasos_total: number; realizado: boolean;
    documentos: number; fecha: string | null; fecha_es_real: boolean;
  } | null;
  ciclo_dias: number | null;
  desistio: { fecha: string; motivo: string | null } | null;
}

export interface IListarAsesoresResponse {
  id_asesor: number;
  nombre: string;
  nombre_abrev: string;
}

export interface IListarOpcionesResponse {
  id: number;
  nombrelist: string;
  nombre: string;
}

export interface IListarProyectoResponse {
  id_proyecto: number;
  nombre: string;
}
export interface IListarAsesoresActivosResponse {
  id_trabajador: number;
  nombre: string;
  id_estado: number;
  estado_conexion: string;
  color: string;
  fecha_inicio: string;
  tiempo_en_estado: string;
}



export interface IReasignarLeadRequest {
  id_lead: number;
  id_asesor_nuevo: number;
  usuario_modificacion: number;
  motivo?: string;       // 'SIN_RESPUESTA' | 'CARGA_TRABAJO' | 'MANUAL'
  observacion?: string;
}

export interface IReasignarLeadResponse {
  mensaje: string;
}

export interface IEtapaActualLeadResponse {
  id_lead_etapa: number;
  id_etapa: number;
  nombre_etapa: string;
  fecha_inicio: string;
  usuario: number;
}
export interface IListarClientesPotencialesRequest {
  busqueda?: string;
  fecha_inicio?: string;
  fecha_fin?: string;
  id_asesor?: number | null;
  id_fuente?: number | null;
  id_proyecto?: number | null;
  id_fase?: number | null;
  id_etapa?: number | null;
}
export interface IListarEtapasResponse {
  id: number;
  nombre: string;
}
export interface IClientePotencial {
  id_lead: number;
  dni_cliente: string;
  cliente: string;
  id_fuente: number;
  fuente: string;
  id_proyecto: number;
  proyecto: string;
  id_asesor: number;
  id_etapa: number;
  nombre_asesor: string;
  fecha_asignacion: string;
  etapa_actual: string;

  ultima_interaccion: string | null;
  dias_sin_contacto: number | null;
  tipo_ultima_interaccion: 'whatsapp' | 'correo' | 'llamada' | null;
}


export interface IActualizarLeadDniProyectoRequest {
  id_lead: number;
  dni_cliente: string | null;
  id_proyecto: number;
  usuario_modificacion: number;
  nombres: string | null;
  telefono: string | null;
}

export interface IActualizarLeadDniProyectoResponse {
  mensaje: string;
}