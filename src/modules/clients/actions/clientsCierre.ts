import { automatizateApiNest } from "@/api/automatizateApiNest";
import { isAxiosError } from "axios";
import type { IActualizarChecklistCierreRequest, IActualizarChecklistCierreResponse, IChecklistCierre, IDocumentoCierre, IEliminarDocumentoCierreResponse, IInfoDesistioLeadOpoResponse, IRegistrarDocumentoCierreRequest } from "../interfaces/clients.cierre.interface";

export const actualizarChecklistNegociacion = async (
  payload: IActualizarChecklistCierreRequest
): Promise<IActualizarChecklistCierreResponse> => {
  try {
    const { data } = await automatizateApiNest.post(
      "/lead/etapa-cierre/checklist",
      payload
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        "Error al actualizar checklist de negociación."
      );
    }

    throw error;
  }
};
// =====================================================
// 1) AGREGAR a: ../interfaces/clients.cierre.interface.ts
// =====================================================

export type TMoneda = "USD" | "PEN"; // dólares | soles

export interface IDatosCierre {
  id?: number;
  id_etapa_cierre: number;
  moneda: TMoneda;
  id_proyecto: number | null;
  numero_departamento: string;
  fecha_cierre: string; // "YYYY-MM-DD"
  monto_departamento: number | null;
  separacion_pagada: number | null;
  observaciones: string | null;
  incluye_estacionamiento: boolean;
  numero_estacionamiento: string | null;
  monto_estacionamiento: number | null;
}

// Forma de pago definida en la etapa de Negociación (solo lectura en Cierre)
export interface IFormaPagoNegociacion {
  id: number;
  nombre: string;
}

// Respuesta de GET /lead/etapa-cierre/datos/:id_etapa_cierre
export interface IDatosCierreResponse {
  datos_cierre: boolean;                 // flag de com_leads_etapa_cierre
  datos: IDatosCierre | null;            // null si aún no se registraron
  forma_pago: IFormaPagoNegociacion | null;
}

export type IGuardarDatosCierreRequest = Omit<IDatosCierre, "id">;

export interface IGuardarDatosCierreResponse {
  id: number;
}

// En IChecklistCierre agrega (opcional, si tu query del checklist lo devuelve):
//   datos_cierre?: boolean;

// =====================================================
// 2) AGREGAR a: ../actions/clientsCierre.ts
//    (suma IDatosCierreResponse, IGuardarDatosCierreRequest e
//     IGuardarDatosCierreResponse al import type de arriba)
// =====================================================

// DATOS DEL CIERRE - OBTENER (incluye la forma de pago de Negociación)
export const obtenerDatosCierre = async (
  id_etapa_cierre: number
): Promise<IDatosCierreResponse> => {
  try {
    const { data } = await automatizateApiNest.get(
      `/lead/etapa-cierre/datos/${id_etapa_cierre}`
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        "Error al obtener los datos del cierre."
      );
    }

    throw error;
  }
};

// DATOS DEL CIERRE - GUARDAR (crea o edita)
export const guardarDatosCierre = async (
  payload: IGuardarDatosCierreRequest
): Promise<IGuardarDatosCierreResponse> => {
  try {
    const { data } = await automatizateApiNest.post(
      "/lead/etapa-cierre/datos",
      payload
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      const message = error.response?.data?.message;
      throw new Error(
        Array.isArray(message)
          ? message.join(", ")
          : message ?? "Error al guardar los datos del cierre."
      );
    }

    throw error;
  }
};

export const obtenerChecklistCierre = async (
  id_lead: number
): Promise<IChecklistCierre[]> => {
  try {
    const { data } = await automatizateApiNest.get(
      `/lead/etapa-cierre/checklist/${id_lead}`
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        "Error al obtener checklist de negociación."
      );
    }

    throw error;
  }
};


export const finalizarEtapaCierre = async (
  id_lead: number
) => {
  try {
    const { data } = await automatizateApiNest.post(
      `/lead/finalizar-etapa-cierre/${id_lead}`
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        "Error al finalizar la etapa de negociación."
      );
    }

    throw error;
  }
};



export const finalizarEtapaCierreDesistio = async (
  id_lead: number,
  motivo?: number,
  motivo_otro?: string
) => {
  try {
    const { data: response } = await automatizateApiNest.post(
      "/lead/finalizar-etapa-cierre-desistio",
      {
        id_lead,
        motivo,
        motivo_otro,
      }
    );

    return response;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
          "Error al finalizar la etapa de cierre como desistido."
      );
    }

    throw error;
  }
};

export const registrarDocumentoCierre = async (
  payload: IRegistrarDocumentoCierreRequest
): Promise<IDocumentoCierre> => {
  try {
    const { data } = await automatizateApiNest.post(
      "/lead/registrar-documento-cierre",
      payload
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        "Error al registrar documento de cierre."
      );
    }

    throw error;
  }
};


// =====================================================
// DOCUMENTOS - OBTENER
// =====================================================

export const obtenerDocumentosCierre = async (
  id_etapa_cierre: number
): Promise<IDocumentoCierre[]> => {
  try {
    const { data } = await automatizateApiNest.get(
      `/lead/obtener-documentos-cierre/${id_etapa_cierre}`
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        "Error al obtener documentos de cierre."
      );
    }

    throw error;
  }
};


// =====================================================
// DOCUMENTOS - ELIMINAR
// =====================================================

export const eliminarDocumentoCierre = async (
  id: number
): Promise<IEliminarDocumentoCierreResponse> => {
  try {
    const { data } = await automatizateApiNest.delete(
      `/lead/eliminar-documento-cierrew/${id}`
    );

    return data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message ??
        "Error al eliminar documento de cierre."
      );
    }

    throw error;
  }
};

export const obtenerInfoDesistioLeadOpo = async (
  idLead: number
): Promise<IInfoDesistioLeadOpoResponse[]> => {

  try {

    const { data } = await automatizateApiNest.get(
      `/lead/info-desistio-lead-opo/${idLead}`
    );

    if (Array.isArray(data)) {
      return data;
    }

    return [data];

  } catch (error) {

    if (isAxiosError(error)) {

      throw new Error(
        error.response?.data?.message ??
        "Error al obtener información del desistimiento."
      );

    }

    throw error;
  }
};