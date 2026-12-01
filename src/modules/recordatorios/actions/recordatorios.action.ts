import { automatizateApiNest } from "@/api/automatizateApiNest";

export interface IRecordatorio {
  id: number;
  id_lead: number | null;
  id_actividad: number;
  tipo_actividad: string;
  nombre_cliente: string | null;
  nombre_proyecto: string | null;
  lugar_plataforma: string | null;   // 👈 agregar
  leido: boolean;
  fecha_texto: string;
  hora_texto: string;
  minutos_restantes: number;
}

export async function listarRecordatorios(idAsesor: number): Promise<IRecordatorio[]> {
  const { data } = await automatizateApiNest.get(`/recordatorios/${idAsesor}`);
  return data;
}

export async function marcarRecordatorioLeido(id: number): Promise<void> {
  await automatizateApiNest.patch(`/recordatorios/${id}/leido`);
}

export async function marcarTodosRecordatoriosLeidos(idAsesor: number): Promise<void> {
  await automatizateApiNest.patch(`/recordatorios/asesor/${idAsesor}/leer-todos`);
}

export async function eliminarRecordatorio(id: number): Promise<void> {
  await automatizateApiNest.delete(`/recordatorios/${id}`);
}

export async function eliminarRecordatoriosLeidos(idAsesor: number): Promise<void> {
  await automatizateApiNest.delete(`/recordatorios/asesor/${idAsesor}/leidos`);
}