export interface IAgendarReunionRequest {

  idAsesor: number;

  idLead: number;

  idTipoActividad: number;

  titulo: string;

  descripcion?: string;


  fecha: string;

  hora: string;
tipo_actividad_nombre?: string | null;
nombre_cliente?: string | null;
nombre_proyecto?: string | null;
  idUsuarioCreacion: number;
  lugar_plataforma: string;

}


export interface IAgendarReunionResponse {

  id: number;

  estado: number;

  detalle: string;

}


export interface IListarOpcionesResponse {
  id: number;
  nombrelist: string;
  nombre: string;
}


export interface IListarActividadLeadResponse {
  id_actividad: number
  id_lead: number;
  id_tipo_actividad: number;
  tipo_actividad: string;
  titulo: string;
  descripcion: string | null;
  fecha: string;
  hora: string;
  estado: number;
  nombre_estado: string;
  nombres_cliente: string;
}
export interface IActualizarFechaHoraActividadRequest {
  idActividad: number;
  fecha: string;
  hora: string;
}


export interface IInteresProyecto {
  id_proyecto: number;
  grado_interes: number; // 1 a 5
}

export interface IGuardarInteresProyectosLeadRequest {
  id_lead: number;
  intereses: IInteresProyecto[];
  id_proyecto_principal?: number | null;
  usuario_modificacion: number;
}

export interface IGuardarInteresProyectosLeadResponse {
  id_lead: number;
  accion: string;
  mensaje: string;
}

export interface IActualizarFechaHoraActividadResponse {
  fn_reprogramar_actividad: boolean;
}

export interface IObtenerInfoAgendarReuLeadResponse {
  id: number;
  id_lead_etapa: number;
  fecha_creacion: string;
  estado: boolean;
}


