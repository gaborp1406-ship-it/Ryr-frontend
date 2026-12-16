import { automatizateApiNest } from '@/api/automatizateApiNest';
import { isAxiosError } from 'axios';
import type {
  IAtenderReclamoResponse,
  IDerivarReservacionesRequest,
  IInformeDerivacion,
  IListarReclamosRequest,
  IListarReservacionesRequest,
  IReclamo,
  IReservacion,
} from '../interfaces/aria.interface';


const manejarError = (error: unknown, porDefecto: string): never => {
  if (isAxiosError(error)) {
    const m = error.response?.data?.message;
    throw new Error((Array.isArray(m) ? m.join(', ') : m) ?? porDefecto);
  }
  throw error;
};

/** Quita los filtros vacíos para no mandar ?desde= */
const limpiar = <T extends Record<string, any>>(p: T) =>
  Object.fromEntries(Object.entries(p).filter(([, v]) => v !== '' && v != null));

// ───────────── Reclamos ─────────────

export const listarReclamos = async (payload: IListarReclamosRequest): Promise<IReclamo[]> => {
  try {
    const { data } = await automatizateApiNest.get('/bot/reclamos', { params: limpiar(payload) });
    return data;
  } catch (error) {
    return manejarError(error, 'Error al listar reclamos.');
  }
};

export const atenderReclamo = async (id: number | string): Promise<IAtenderReclamoResponse> => {
  try {
    const { data } = await automatizateApiNest.post(`/bot/reclamos/${id}/atender`);
    return data;
  } catch (error) {
    return manejarError(error, 'Error al marcar el reclamo como atendido.');
  }
};

// ───────────── Reservaciones ─────────────

export const listarReservaciones = async (
  payload: IListarReservacionesRequest,
): Promise<IReservacion[]> => {
  try {
    const { data } = await automatizateApiNest.get('/bot/reservaciones', {
      params: limpiar(payload),

    });
    return data;
  } catch (error) {
    return manejarError(error, 'Error al listar reservaciones.');
  }
};

export const derivarReservaciones = async (
  payload: IDerivarReservacionesRequest = {},
): Promise<IInformeDerivacion> => {
  try {
    const { data } = await automatizateApiNest.post('/bot/reservaciones/derivar', payload);
    return data;
  } catch (error) {
    return manejarError(error, 'Error al derivar reservaciones.');
  }
};

export const reabrirReservacion = async (id: number | string) => {
  try {
    const { data } = await automatizateApiNest.post(
      `/bot/reservaciones/${id}/reabrir`,
      {},

    );
    return data;
  } catch (error) {
    return manejarError(error, 'Error al reabrir la reservación.');
  }
};