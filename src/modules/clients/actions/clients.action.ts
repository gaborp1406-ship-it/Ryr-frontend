import { automatizateApiNest } from '@/api/automatizateApiNest';
import { isAxiosError } from 'axios';

import type {
  IActualizarLeadDniProyectoRequest,
  IActualizarLeadDniProyectoResponse,
  ICambiarProyectoPrincipalRequest,
  ICambiarProyectoPrincipalResponse,
  IEmbudoCliente,
  IEtapaActualLeadResponse,
  IListarAsesoresActivosResponse,
  IListarAsesoresResponse,
  IListarClientesPotencialesRequest,
  IListarClientesPotencialesResponse,
  IListarEtapasResponse,
  IListarOpcionesResponse,
  IListarProyectoResponse,
  IProyectoLead,
  IReasignarLeadRequest,
  IReasignarLeadResponse,
} from '../interfaces/clients.interface';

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

export const actualizarLeadDniProyecto = async (
  payload: IActualizarLeadDniProyectoRequest
): Promise<IActualizarLeadDniProyectoResponse> => {
  try {
    const { data } = await automatizateApiNest.post(
      '/lead/actualizar-dni-proyecto',
      payload
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al actualizar el DNI y el proyecto del lead.'
      );
    }

    throw error;
  }
};

export interface IExportarClientesPotencialesParams {
  fechaInicio?: string; // YYYY-MM-DD
  fechaFin?: string;    // YYYY-MM-DD
  idAsesor?: number;
   etapas?: number[];
}

export const exportarClientesPotenciales = async (
  params: IExportarClientesPotencialesParams = {}
): Promise<void> => {
  try {
    const { data } = await automatizateApiNest.get(
      '/lead/exportar-clientes-potenciales',
      {
        params: {
          fechaInicio: params.fechaInicio || undefined,
          fechaFin: params.fechaFin || undefined,
          idAsesor: params.idAsesor || undefined,
          // Se envía como "1,2,4,5,6". Si se mandara el array directo,
          // axios lo serializa como etapas[]=1&etapas[]=2 y el backend no lo lee.
          etapas: params.etapas?.length ? params.etapas.join(',') : undefined,
        },
        responseType: 'blob',
      }
    );

    const url = window.URL.createObjectURL(
      new Blob([data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
    );

    const link = document.createElement('a');
    link.href = url;
    link.download = `clientes_potenciales_${new Date()
      .toISOString()
      .slice(0, 10)}.xlsx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    if (isAxiosError(error)) {
      // Con responseType 'blob' el mensaje de error llega como Blob: hay que leerlo
      let message: string | undefined;
      const errData = error.response?.data;

      if (errData instanceof Blob) {
        try {
          message = JSON.parse(await errData.text())?.message;
        } catch {
          message = undefined;
        }
      } else {
        message = errData?.message;
      }

      throw new Error(
        message ?? 'Error al exportar los clientes potenciales.'
      );
    }

    throw error;
  }
};

export const listarAsesores = async (): Promise<IListarAsesoresResponse[]> => {
  try {
    const { data } = await automatizateApiNest.get(
      '/asesor/listar-asesores'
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

export const listarAsesoresActivos = async (): Promise<IListarAsesoresActivosResponse[]> => {
  try {
    const { data } = await automatizateApiNest.get(
      '/asesor/listar-asesores-activos'
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al listar asesores activos.'
      );
    }

    throw error;
  }
};

export const obtenerEmbudoCliente = async (idLead: number): Promise<IEmbudoCliente> => {
  try {
    const { data } = await automatizateApiNest.get(`/lead/embudo-cliente/${idLead}`);
    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(error.response?.data?.message ?? 'Error al obtener el embudo del lead.');
    }
    throw error;
  }
};

export const reasignarLead = async (
  payload: IReasignarLeadRequest
): Promise<IReasignarLeadResponse> => {
  try {
    const { data } = await automatizateApiNest.post(
      '/lead/reasignar-lead',
      payload
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al reasignar el lead.'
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

// Ahora devuelve { items, paginacion } en vez de un arreglo plano
export const listarClientesPotenciales = async (
  payload: IListarClientesPotencialesRequest
): Promise<IListarClientesPotencialesResponse> => {
  try {
    const { data } = await automatizateApiNest.post(
      '/lead/listar-clientes-potenciales',
      payload
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al listar clientes potenciales.'
      );
    }

    throw error;
  }
};

export const listarEtapas = async (
  idFase?: number | null
): Promise<IListarEtapasResponse[]> => {
  try {
    const { data } = await automatizateApiNest.post(
      '/lead/listar-etapas',
      { id_fase: idFase ?? null }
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

export const obtenerEtapaActualLead = async (
  idLead: number
): Promise<IEtapaActualLeadResponse> => {
  try {
    const { data } = await automatizateApiNest.get(
      `/lead/obtener-etapa-actual/${idLead}`
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        'Error al obtener la etapa actual del lead.'
      );
    }

    throw error;
  }
};


export const listarProyectosLead = async (
  idLead: number
): Promise<IProyectoLead[]> => {
  try {
    const { data } = await automatizateApiNest.get(`/lead/proyectos-lead/${idLead}`);
    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(error.response?.data?.message ?? 'Error al listar los proyectos del lead.');
    }
    throw error;
  }
};

export const cambiarProyectoPrincipal = async (
  payload: ICambiarProyectoPrincipalRequest
): Promise<ICambiarProyectoPrincipalResponse> => {
  try {
    const { data } = await automatizateApiNest.post('/lead/cambiar-proyecto-principal', payload);
    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(error.response?.data?.message ?? 'Error al cambiar el proyecto principal.');
    }
    throw error;
  }
};