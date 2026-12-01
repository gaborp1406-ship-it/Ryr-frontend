import { automatizateApiNest } from '@/api/automatizateApiNest';
import { isAxiosError } from 'axios';

// ============================================================
// TIPO PARA FILTRO DE FECHAS
// ============================================================
interface IFiltroFechasDashboard {
  fechaInicio?: string | null;
  fechaFin?: string | null;
  idAsesor?: number | null;
}

// ============================================================
// CONTAR LEADS POR ETAPA
//
// fechaInicio / fechaFin:
// Formato: YYYY-MM-DD
// ============================================================
export const contarLeadsPorEtapa = async ({
  fechaInicio,
  fechaFin,
  idAsesor,
}: IFiltroFechasDashboard = {}) => {
  try {
    const params: Record<string, string | number> = {};

    if (fechaInicio) {
      params.fecha_inicio = fechaInicio;
    }

    if (fechaFin) {
      params.fecha_fin = fechaFin;
    }

    if (idAsesor !== undefined && idAsesor !== null) {
      params.id_asesor = idAsesor;
    }

    const { data } = await automatizateApiNest.get(
      '/dashboard/leads-por-etapa',
      {
        params:
          Object.keys(params).length > 0
            ? params
            : undefined,
      },
    );

    return data;

  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
          'Error al contar leads por etapa.',
      );
    }

    throw error;
  }
};




// ============================================================
// LEADS POR SEMANA (RYR) - lunes a domingo
// ============================================================
export interface ILeadsSemanalFila {
    semana_inicio: string;
    semana_fin: string;
    es_total: boolean;
    fecha: string | null;

    central: number;
    moratta: number;
    origen: number;
    lumina: number;
    cascanueces: number;
    sienna: number;
    todos: number;
    eleva: number;
    innova: number;
    vivalia: number;

    total_dia: number;
}

export interface ILeadsSemana {
    semana_inicio: string;
    semana_fin: string;
    dias: ILeadsSemanalFila[];
    total: ILeadsSemanalFila;
}

// ============================================================
// LEADS POR SEMANA (RYR) - lunes a domingo
// ============================================================

export const obtenerLeadsSemanalRyr = async ({
  fechaInicio,
  fechaFin,
  idAsesor,
  idsProyecto,
}: {
  fechaInicio: string;
  fechaFin: string;
  idAsesor?: number | null;
  idsProyecto?: number[];
}): Promise<ILeadsSemana[]> => {
  try {
    const params: Record<string, string | number> = {
      fecha_inicio: fechaInicio,
      fecha_fin: fechaFin,
    };

    if (idAsesor !== undefined && idAsesor !== null) {
      params.id_asesor = idAsesor;
    }

    if (idsProyecto && idsProyecto.length > 0) {
      params.ids_proyecto = JSON.stringify(idsProyecto);
    }

    const { data } = await automatizateApiNest.get<ILeadsSemana[]>(
      '/lead/semanal-ryr',
      { params },
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
          'Error al obtener los leads semanales.',
      );
    }

    throw error;
  }
};



// ============================================================
// CONTAR TOTAL DE DESISTIMIENTOS (ETAPAS 3 Y 8)
// ============================================================
export const contarTotalDesistimientos = async ({
  fechaInicio,
  fechaFin,
  idAsesor,
  idEtapa,
}: IFiltroFechasDashboard & {
  idEtapa?: number | null;
} = {}) => {
  try {
    const params: Record<string, string | number> = {};

    if (fechaInicio) {
      params.fecha_inicio = fechaInicio;
    }

    if (fechaFin) {
      params.fecha_fin = fechaFin;
    }

    if (idAsesor !== undefined && idAsesor !== null) {
      params.id_asesor = idAsesor;
    }

    if (idEtapa !== undefined && idEtapa !== null) {
      params.id_etapa = idEtapa;
    }

    const { data } = await automatizateApiNest.get(
      '/dashboard/total-desistimientos',
      {
        params: Object.keys(params).length > 0 ? params : undefined,
      },
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
          'Error al contar desistimientos.',
      );
    }

    throw error;
  }
};

/* ============================================================
   CONTAR TOTAL DE LEADS
   ============================================================ */
export const contarTotalLeads = async ({
  fechaInicio,
  fechaFin,
  idAsesor,
}: IFiltroFechasDashboard = {}) => {
  try {
    const params: Record<string, string | number> = {};

    if (fechaInicio) {
      params.fecha_inicio = fechaInicio;
    }

    if (fechaFin) {
      params.fecha_fin = fechaFin;
    }

    if (idAsesor !== undefined && idAsesor !== null) {
      params.id_asesor = idAsesor;
    }

    const { data } = await automatizateApiNest.get(
      '/dashboard/total-leads',
      {
        params:
          Object.keys(params).length > 0
            ? params
            : undefined,
      },
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
          'Error al contar el total de leads.',
      );
    }

    throw error;
  }
};

export const contarLeadsPorFase = async ({
  fechaInicio,
  fechaFin,
  idAsesor,
}: IFiltroFechasDashboard = {}) => {
  try {
    const params: Record<string, string | number> = {};

    if (fechaInicio) {
      params.fecha_inicio = fechaInicio;
    }

    if (fechaFin) {
      params.fecha_fin = fechaFin;
    }

    if (idAsesor !== undefined && idAsesor !== null) {
      params.id_asesor = idAsesor;
    }

    const { data } = await automatizateApiNest.get(
      '/dashboard/leads-por-fase',
      {
        params:
          Object.keys(params).length > 0
            ? params
            : undefined,
      },
    );

    return data;

  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
          'Error al contar leads por fase.',
      );
    }

    throw error;
  }
};


// ============================================================
// CONTAR ACTIVIDADES DEL DASHBOARD
// ============================================================
export interface IContarActividadesDashboardParams {
  fechaInicio?: string | null;
  fechaFin?: string | null;
  idAsesor?: number | null;
}

export const contarActividadesDashboard = async (
  params: IContarActividadesDashboardParams = {},
) => {
  try {
    const { data } = await automatizateApiNest.get(
      '/dashboard/actividades',
      {
        params: {
          fecha_inicio: params.fechaInicio || undefined,
          fecha_fin: params.fechaFin || undefined,
          id_asesor:
            params.idAsesor !== undefined &&
            params.idAsesor !== null
              ? params.idAsesor
              : undefined,
        },
      },
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
          'Error al contar actividades del dashboard.',
      );
    }

    throw error;
  }
};

// ============================================================
// CONTAR DESISTIMIENTOS
//
// idEtapa:
// 3 = Desistio
// 8 = Desistio - Oportunidad
// null / undefined = ambos
//
// fechaInicio / fechaFin:
// Formato: YYYY-MM-DD
// ============================================================
export const contarDesistimientosDashboard = async (
  idEtapa?: number | null,
  fechaInicio?: string | null,
  fechaFin?: string | null,
  idAsesor?: number | null,
) => {
  try {
    const params: Record<string, string | number> = {};

    if (
      idEtapa !== undefined &&
      idEtapa !== null
    ) {
      params.id_etapa = idEtapa;
    }

    if (fechaInicio) {
      params.fecha_inicio = fechaInicio;
    }

    if (fechaFin) {
      params.fecha_fin = fechaFin;
    }

    if (idAsesor !== undefined && idAsesor !== null) {
      params.id_asesor = idAsesor;
    }

    const { data } = await automatizateApiNest.get(
      '/dashboard/desistimientos',
      {
        params:
          Object.keys(params).length > 0
            ? params
            : undefined,
      },
    );

    return data;

  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
          'Error al contar desistimientos.',
      );
    }

    throw error;
  }
};


// ============================================================
// CONTAR LEADS ATENDIDOS / SIN ATENDER
//
// Etapa 1 = Sin atender
// Etapas 2-8 = Atendidos
//
// fechaInicio / fechaFin:
// Formato: YYYY-MM-DD
// ============================================================
export const contarLeadsAtendidosDashboard = async ({
  fechaInicio,
  fechaFin,
  idAsesor,
}: IFiltroFechasDashboard = {}) => {
  try {
    const params: Record<string, string | number> = {};

    if (fechaInicio) {
      params.fecha_inicio = fechaInicio;
    }

    if (fechaFin) {
      params.fecha_fin = fechaFin;
    }

    if (idAsesor !== undefined && idAsesor !== null) {
      params.id_asesor = idAsesor;
    }

    const { data } = await automatizateApiNest.get(
      '/dashboard/leads-atendidos',
      {
        params:
          Object.keys(params).length > 0
            ? params
            : undefined,
      },
    );

    return data;

  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
          'Error al contar leads atendidos.',
      );
    }

    throw error;
  }
};