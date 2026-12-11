export interface IResumenBot {
  id: number;
  resultado: string | null;
  resumen: string | null;
}

export interface IProyectoDetalleLead {
  id_proyecto: number;
  proyecto: string;
  id_fuente: number | null;
  fuente: string | null;
  es_principal: boolean;
  fecha: string;
}

export interface IDetalleLeadClienteResponse {
  id_lead: number;
  id_lead_etapa: number;
  nombres: string;
  numero_documento: string;
  telefono: string;
  id_proyecto: number;
  proyecto: string;
  proyectos: IProyectoDetalleLead[];
  id_fuente: number;
  estado: boolean;
  fuente: string;
  fecha_ingreso: string;
  hora_ingreso: string;
  resumen_bot: string | null;
  resumenes_bot: IResumenBot[];
}

export interface IFinalizarEtapaLeadAsignacionResponse {
  finalizado: boolean;
}