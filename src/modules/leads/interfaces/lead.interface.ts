export interface IListarOpcionesResponse {
  id: number;
  nombrelist: string;
  nombre: string;
}

export interface IListarProyectoResponse {
  id_proyecto: number;
  nombre: string;
}

export interface IAsesor {
  id_asesor: number;
  nombre: string;
  estado_conexion: string;
  cantidad_leads: string;
  ultimo_lead_asignado: string | null;
}
export interface IExportarCierre {
  fecha_ingreso: string | null;
  nombre: string;
  dni: string | null;
  celular: string | null;
  proyecto: string | null;
  asesor: string | null;
  forma_pago: string | null;
  fuente: string | null;
  fecha_cierre: string | null;

  // Datos de cierre
  numero_departamento: string | null;
  monto_departamento: number | null;
  separacion: number | null;
  observaciones: string | null;
  incluye_estacionamiento: string | null; // 'Sí' | 'No' | null
  numero_estacionamiento: string | null;
  monto_estacionamiento: number | null;
  moneda: string | null; // 'USD' | 'PEN'
}
export interface ILeadDiario {
  id: number;
  fecha: string;
  asesor: string;
  proyecto: string;
  nombre_cliente: string;
  dni_cliente: string;
  telefono_cliente: string;
  fuente: string;
}

export interface ICrearLead {
  id_asesor: number;
  id_proyecto: number;
  nombre_cliente: string;
  dni_cliente?: string | null; // opcional
  telefono_cliente: string;
  id_fuente: number;
  usuario_creacion: number;
  es_reintento?: boolean; // true cuando viene del botón "Derivar lead"
}

// RESPUESTA CREAR LEAD
export interface ICrearLeadResponse {
  id_lead: number | null;
  id_cliente: number;
  id_asesor: number | null;
  fecha_creacion: string | null;

  accion:
  | 'ALERTA'
  | 'CREADO_NUEVO_PROYECTO'
  | 'CREADO'
  | 'PENDIENTE_ASESOR_NO_ACTIVO'
  | 'SIN_ASESOR_ACTIVO';

  debe_notificar: boolean;
  id_lead_anterior: number | null;
  id_asesor_anterior: number | null;
  id_usuario_notificacion: number | null;
  mensaje: string;
}

export interface IValidarLeadDuplicadoRequest {
  dni: string;
  telefono: string;
}

export interface IValidarLeadDuplicadoResponse {
  bloqueado: boolean;
  mensaje: string | null;
  id_cliente_existente: number | null;
  id_lead_existente: number | null;
  id_asesor_existente: number | null;
  id_proyecto_existente: number | null;
  id_etapa_actual: number | null;
}


export interface ILeadPorEtapaActual {
  id_lead: number;
  id_cliente: number;
  nombre_clientes: string;
  id_proyecto: number;
  nombre_proyecto: string;
  id_fuente: number;
  nombre_fuente: string;
  id_asesor: number;
  nombre_asesor: string;
  id_lead_etapa: number;
  id_etapa: number;
  nombre_etapa: string;
  fecha_inicio: string;
  fecha_fin: string | null;
  estado_actual: boolean;
  fecha_creacion: string;
}

export interface IListarEtapaResponse {
  id: number;
  nombre: string;
  orden: number;
}


export interface IImportarLeads {
  id_asesores: number[];
  leads: {
    id_proyecto: number;
    id_fuente: number;
    nombre_cliente: string;
    dni_cliente?: string | null;
    telefono_cliente?: string | null;
  }[];
  usuario_creacion: number;
}

export interface IImportarLeadsResultado {
  id_importacion: number | string;
  id_lead: number | string | null;
  id_cliente: number | string | null;
  id_asesor: number;
  accion: string;
  mensaje: string;
}

export interface IAsignarLeadsReservados {
  id_importacion: number;
  id_asesor: number;
  usuario_creacion: number;
}

export interface IAsignarLeadsReservadosResultado {
  id_reservado: number | string;
  id_lead: number | string | null;
  id_cliente: number | string | null;
  id_asesor: number;
  accion: string;
  mensaje: string;
}