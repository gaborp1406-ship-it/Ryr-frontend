export interface IEmbudoProyectoInteres {
  id_proyecto: number;
  proyecto: string;
  es_principal: boolean;
  grado_interes: number | null;
  fecha_creacion: string;          // nuevo
  es_cierre: boolean;
}
export interface IEmbudoEvento {
  fecha: string;
  tipo: string;
  detalle: string | null;
}
export interface IEmbudoEtapa {
  id_etapa: number;
  etapa: string;
  inicio: string;
  fin: string | null;
  actual: boolean;
  dias: number;
}
export interface IEmbudoProgresoEtapa {
  id_etapa: number;
  nombre: string;
  realizada: boolean;
  actual: boolean;
  inicio: string | null;
  fin: string | null;
}
export interface IEmbudoWhatsappDia {
  fecha: string;
  mensajes_cliente: number;
  mensajes_asesor: number;
  cliente_respondio: boolean;
  primer_mensaje: 'ENTRANTE' | 'SALIENTE';   // nuevo
  hora_primer_mensaje: string;               // nuevo
}
export interface IEmbudoReunionAtencion {
  fecha_hora: string;
  tipo: string | null;
  estado: string | null;
  reprogramada: boolean;
  titulo: string | null;
}

export interface IEmbudoCliente {
  id_lead: number;
  nombre: string;
  dni: string | null;
  telefono: string | null;
  asesor: string | null;
    eventos: IEmbudoEvento[];
  progreso_etapas: IEmbudoProgresoEtapa[];
  proyecto: string | null;
  fuente: string | null;
  tipo_credito: string | null;
  etapa_actual: string | null;
  dias_etapa_actual: number | null;
  estado_label: string | null;
  cantidad_proyectos_interes: number;
  proyectos_interes: IEmbudoProyectoInteres[];
  etapas: IEmbudoEtapa[];
  ingreso: string | null;
  primer_contacto: string | null;
  canal_primer_contacto: string | null;
  segundos_primer_contacto: number | null;
  whatsapp: {
    dias_total: number;
    dias_con_respuesta: number;
    dias: IEmbudoWhatsappDia[];
  };
  notas: { fecha: string; mensaje: string }[];
  reunion: {
    fecha_hora: string;
    tipo: string | null;
    estado: string | null;
    reprogramada: boolean;
    reprogramaciones: number;
    titulo: string | null;
    descripcion: string | null;
    realizada_fecha: string | null;
  } | null;
  atencion: {
    reuniones_historial: number;
    reuniones: IEmbudoReunionAtencion[];
  };
  negociacion: {
    fecha: string;
    proforma_enviada: boolean;
    pasos_ok: number;
    pasos_total: number;
    resultado: string | null;
  } | null;
  cierre: {
    abono_inicial: boolean;
    firma_minuta: boolean;
    subida_documentos: boolean;
    pasos_ok: number;
    pasos_total: number;
    realizado: boolean;
    documentos: number;
    fecha: string | null;
    fecha_es_real: boolean;
    proyecto: string | null;
    numero_departamento: string | null;
    monto_departamento: number | null;
    moneda: string | null;
  } | null;
  ciclo_dias: number | null;
  desistio: {
    fecha: string;
    id_etapa: number;
    etapa: string | null;
    motivo: string | null;
  } | null;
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
  limit?: number;
  offset?: number;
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

  no_leidos: number; // mensajes del cliente que el asesor aún no leyó
}

// Paginación que devuelve el backend
export interface IPaginacion {
  total: number;
  limit: number;
  offset: number;
  tiene_mas: boolean;
}

export interface IListarClientesPotencialesResponse {
  items: IClientePotencial[];
  paginacion: IPaginacion;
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

export interface IProyectoLead {
  id_proyecto: number;
  proyecto: string;
  id_fuente: number | null;
  fuente: string | null;
  grado_interes?: number | null;
  es_principal: boolean;
  fecha_creacion?: string;
  fecha?: string; // así viene dentro del array del detalle
}



export interface ICambiarProyectoPrincipalRequest {
  id_lead: number;
  id_proyecto: number;
  usuario_modificacion: number;
}

export interface ICambiarProyectoPrincipalResponse {
  id_lead: number;
  id_proyecto: number;
  proyecto: string | null;
  accion: string;
  mensaje: string;
}