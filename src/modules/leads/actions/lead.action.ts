import { automatizateApiNest } from '@/api/automatizateApiNest';
import { isAxiosError } from 'axios';

import type {
  IAsesor,
  IAsignarLeadsReservados,
  IAsignarLeadsReservadosResultado,
  ICrearLead,
  ICrearLeadResponse,
  IExportarCierre,
  IImportarLeads,
  IImportarLeadsResultado,
  ILeadDiario,
  ILeadPorEtapaActual,
  IListarEtapaResponse,
  IListarOpcionesResponse,
  IListarProyectoResponse,
  IValidarLeadDuplicadoRequest,
  IValidarLeadDuplicadoResponse,
} from '../interfaces/lead.interface';


export const importarLeads = async (
  payload: IImportarLeads
): Promise<IImportarLeadsResultado[]> => {
  try {
    const { data } = await automatizateApiNest.post(
      '/lead/importar',
      payload
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ?? 'Error al importar leads.'
      );
    }
    throw error;
  }
};

// interfaces (lead.interface.ts)
export type TMoneda = 'USD' | 'PEN';

export type TTipoVenta = "venta_normal" | "venta_cruzada";

export interface IReporteCierresRequest {
  fecha_inicio?: string | null;
  fecha_fin?: string | null;
  id_agente?: number | null;
  tipo_venta?: TTipoVenta | null;
  limit?: number | null;
  offset?: number | null;
}

export interface IPaginacionCierres {
  total: number;
  limit: number | null;
  offset: number;
  tiene_mas: boolean;
}

export interface IReporteCierresResponse {
  resumen: {
    cierres: number;
    con_estacionamiento: number;
    pendientes_datos: number;
  };
  por_moneda: {
    USD: IResumenMoneda;
    PEN: IResumenMoneda;
  };
  paginacion: IPaginacionCierres; // <- nuevo
  detalle: ICierreFila[];
}

export interface ICierreFila {
  id_lead: number;
  id_etapa_cierre: number;
  nombre_cliente: string;
  id_proyecto: number;
  nombre_proyecto: string;
  numero_departamento: string | null;
  incluye_estacionamiento: boolean;
  numero_estacionamiento: string | null;
  nombre_fuente: string;
  id_asesor: number;
  nombre_asesor: string;
  fecha_cierre: string;
  moneda: TMoneda | null;
  monto_departamento: number | null;
  monto_estacionamiento: number;
  monto_total: number;
  tiene_datos: boolean;
}

export interface IResumenMoneda {
  cierres: number;
  total: number;
  ticket_promedio: number;
  por_asesor: { nombre: string; monto: number }[];
  por_proyecto: { nombre: string; monto: number }[];
}


// action (lead.action.ts)
export const obtenerReporteCierres = async (
  payload: IReporteCierresRequest
): Promise<IReporteCierresResponse> => {
  try {
    const { data } = await automatizateApiNest.post(
      "/lead/reporte-cierres",
      payload
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        "Error al obtener el reporte de cierres."
      );
    }

    throw error;
  }
};


export const exportarCierres = async (
  fechaInicio?: string,
  fechaFin?: string,
  idAsesor?: number
): Promise<IExportarCierre[]> => {
  try {
    const { data } = await automatizateApiNest.get(
      '/lead/exportar-cierres',
      {
        params: {
          fechaInicio,
          fechaFin,
          idAsesor,
        },
      }
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ?? 'Error al exportar cierres.'
      );
    }
    throw error;
  }
};

export const asignarLeadsReservados = async (
  payload: IAsignarLeadsReservados
): Promise<IAsignarLeadsReservadosResultado[]> => {
  try {
    const { data } = await automatizateApiNest.post(
      '/lead/asignar-reservados',
      payload
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al asignar leads reservados.'
      );
    }
    throw error;
  }
};



export const crearLead = async (
  payload: ICrearLead
): Promise<ICrearLeadResponse> => {

  try {

    const { data } = await automatizateApiNest.post(
      '/lead/crear',
      payload
    );

    return data;

  } catch (error) {

    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al crear lead.'
      );
    }

    throw error;
  }
};

export const listarOpciones = async (
  idListado: number
): Promise<IListarOpcionesResponse[]> => {
  try {
    const { data } = await automatizateApiNest.get(
      `/opciones/listar/${idListado}`
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al listar opciones.'
      );
    }

    throw error;
  }
};

export const listarProyectos = async (
  idEmpresa: number
): Promise<IListarProyectoResponse[]> => {
  try {
    const { data } = await automatizateApiNest.get(
      `/proyecto/listar/${idEmpresa}`
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al listar proyectos.'
      );
    }

    throw error;
  }
};

export const listarAsesores = async (
  id_trabajador: number
): Promise<IAsesor[]> => {
  try {
    const { data } = await automatizateApiNest.get(
      `/asesor/listar/${id_trabajador}`
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al listar asesores.'
      );
    }

    throw error;
  }
};
export const listarLeadsDiarios = async (
  id_trabajador: number
): Promise<ILeadDiario[]> => {
  try {
    const { data } = await automatizateApiNest.get(
      `/lead/listar-diario/${id_trabajador}`
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al listar leads diarios.'
      );
    }

    throw error;
  }
};


export const validarLeadDuplicado = async (
  payload: IValidarLeadDuplicadoRequest
): Promise<IValidarLeadDuplicadoResponse> => {

  try {

    const { data } = await automatizateApiNest.post(
      '/lead/validar-duplicado',
      payload
    );

    return data;

  } catch (error) {

    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al validar lead duplicado.'
      );
    }

    throw error;
  }
};


export const obtenerLeadsPorEtapaActual = async (
  idEtapa?: number,
  idAgente?: number,
  fechaInicio?: string,
  fechaFin?: string
): Promise<ILeadPorEtapaActual[]> => {

  try {

    const { data } = await automatizateApiNest.get(
      '/lead/leads-por-etapa-actual',
      {
        params: {
          ...(idEtapa !== undefined && { idEtapa }),
          ...(idAgente !== undefined && { idAgente }),
          ...(fechaInicio !== undefined && { fechaInicio }),
          ...(fechaFin !== undefined && { fechaFin }),
        },
      }
    );

    return data;

  } catch (error) {

    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al obtener leads por etapa actual.'
      );
    }

    throw error;
  }
};

export const listarEtapas = async (
): Promise<IListarEtapaResponse[]> => {
  try {
    const { data } = await automatizateApiNest.get(
      '/lead/listar-etapas'
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al listar etapas.'
      );
    }

    throw error;
  }
};


export const reabrirLeadEtapa = async (
  idLeadEtapa: number
) => {
  try {
    const { data } = await automatizateApiNest.post(
      '/lead/reabrir-lead-etapa',
      {
        idLeadEtapa,
      }
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al reabrir el lead.'
      );
    }

    throw error;
  }
};
export const obtenerLeadsDesistidos = async (
  idAgente?: number,
  fechaInicio?: string,
  fechaFin?: string,
  estadoContacto?: string
) => {
  try {
    const { data } = await automatizateApiNest.get(
      '/lead/obtener-leads-desistidos',
      {
        params: {
          id_agente: idAgente,
          fecha_inicio: fechaInicio,
          fecha_fin: fechaFin,
          estado_contacto: estadoContacto,
        },
      }
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al obtener los leads desistidos.'
      );
    }

    throw error;
  }
};
