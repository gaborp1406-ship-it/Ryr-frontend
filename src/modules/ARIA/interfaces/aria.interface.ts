// ───────────── Reclamos ─────────────
export type EstadoReclamo = 'PENDIENTE' | 'ATENDIDO' | 'TODOS';

export interface IListarReclamosRequest {
  estado?: EstadoReclamo;
  desde?: string; // YYYY-MM-DD
  hasta?: string; // YYYY-MM-DD
  limite?: number;
}

export interface IReclamo {
  id: number | string;
  id_whatsapp: string;
  telefono: string | null;
  tipo: string;
  mensaje: string;
  datos: Record<string, any> | null;
  estado: 'PENDIENTE' | 'ATENDIDO' | string;
  fecha_creacion: string;
  fecha_atencion: string | null;
}

export interface IAtenderReclamoResponse {
  ok: boolean;
  id: number | string;
  estado: string;
  fecha_atencion: string;
}

// ───────────── Reservaciones ─────────────
export type EstadoReservacion =
  | 'PENDIENTE'
  | 'DERIVADO'
  | 'REVISAR'
  | 'ERROR'
  | 'DERIVANDO'
  | 'TODOS';

export interface IListarReservacionesRequest {
  estado?: EstadoReservacion;
  desde?: string;
  hasta?: string;
  limite?: number;
}

export interface IReservacion {
  id: number | string;
  id_whatsapp: string;
  telefono: string | null;
  nombres: string | null;
  apellidos: string | null;
  numero_documento: string | null;
  id_proyecto: number | null;
  proyecto_nombre: string | null;
  motivo: string;
  estado: string;
  id_lead: number | string | null;
  accion_crm: string | null;
  intentos: number;
  error: string | null;
  resumen: string | null;
  fecha_creacion: string;
  fecha_derivacion: string | null;
}

export interface IDerivarReservacionesRequest {
  ids?: number[];
  limite?: number;
}

export interface IInformeDerivacion {
  revisadas: number;
  derivadas: number;
  pendientes: number;
  revisar: number;
  errores: number;
  sinAsesores: boolean;
  detalle: string[];
}