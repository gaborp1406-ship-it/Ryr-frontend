// src/modules/clients/actions/whatsapp.action.ts
import axios from 'axios';
import { useAuthStore } from '@/modules/auth/stores/auth.store';

/**
 * ⚠️ Si ya tienes una instancia de axios en tu proyecto (con baseURL y token),
 * borra este bloque y importa la tuya:  import api from '@/api/...';
 * (y deja el interceptor de abajo en esa instancia)
 */
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL_NEST ?? 'http://localhost:3000',
    withCredentials: true,
});

// Cada request lleva el trabajador logueado: el backend usa SU número de WhatsApp
// para leer la conversación y para enviar.
api.interceptors.request.use((config) => {
    const authStore = useAuthStore();
    if (authStore.idEmploye) {
        config.headers['x-id-trabajador'] = String(authStore.idEmploye);
    }
    return config;
});

// Si usas JWT en header, descomenta y ajusta:
// api.interceptors.request.use((config) => {
//     const token = localStorage.getItem('token');
//     if (token) config.headers.Authorization = `Bearer ${token}`;
//     return config;
// });

export type EstadoMensajeWsp = 'ENVIADO' | 'ENTREGADO' | 'LEIDO' | 'FALLIDO' | 'RECIBIDO';

export interface MensajeWsp {
    id: string;
    direccion: 'ENTRANTE' | 'SALIENTE';
    tipo: string;
    contenido: string;
    estado: EstadoMensajeWsp;
    error: string | null;
    fecha_creacion: string;
    tiene_archivo?: boolean;       // archivo guardado en el servidor (se pide con obtenerArchivoBlob)
    media_url?: string | null;     // enlace público (video/imagen de plantilla)
    media_mime?: string | null;
    media_nombre?: string | null;
}

export interface ConversacionWsp {
    ventana_abierta: boolean;
    mensajes: MensajeWsp[];
    solo_lectura?: boolean;
    asesor?: string | null;
}

/** Plantilla aprobada en Meta (ya simplificada por el backend) */
export interface PlantillaWsp {
    nombre: string;
    idioma: string;
    categoria: string;
    estado: string;
    cuerpo: string;
    pie: string | null;
    botones: string[];
    num_parametros: number;
    soportada: boolean;
}

/** Conversación del cliente del lead por el número del trabajador logueado */
export async function obtenerConversacion(idLead: number): Promise<ConversacionWsp> {
    const { data } = await api.get<ConversacionWsp>(`/whatsapp/leads/${idLead}/mensajes`);
    return data;
}

export async function enviarTexto(idLead: number, texto: string): Promise<MensajeWsp> {
    const { data } = await api.post<MensajeWsp>(`/whatsapp/leads/${idLead}/mensajes`, { texto });
    return data;
}

/** Plantillas aprobadas del WABA del trabajador logueado (sin los saludos) */
export async function listarPlantillas(idLead: number, refrescar = false): Promise<PlantillaWsp[]> {
    const { data } = await api.get<PlantillaWsp[]>(`/whatsapp/leads/${idLead}/plantillas`, {
        params: refrescar ? { refrescar: 1 } : undefined,
    });
    return data;
}

/** Envía la plantilla elegida. Si `parametros` va vacío, el backend lo autocompleta */
export async function enviarPlantilla(
    idLead: number,
    nombre: string,
    idioma: string,
    parametros: string[] = [],
): Promise<MensajeWsp> {
    const { data } = await api.post<MensajeWsp>(`/whatsapp/leads/${idLead}/plantilla`, {
        nombre,
        idioma,
        parametros,
    });
    return data;
}

/** Saludo general con un clic: el backend elige "días" o "tardes" según la hora de Lima */
export async function enviarSaludo(idLead: number): Promise<MensajeWsp> {
    const { data } = await api.post<MensajeWsp>(`/whatsapp/leads/${idLead}/saludo`);
    return data;
}

/** Envía una imagen, video o documento en medio del chat (el texto va como comentario) */
export async function enviarArchivo(idLead: number, archivo: File, caption = ''): Promise<MensajeWsp> {
    const form = new FormData();
    form.append('archivo', archivo);
    if (caption.trim()) form.append('caption', caption.trim());
    const { data } = await api.post<MensajeWsp>(`/whatsapp/leads/${idLead}/archivo`, form);
    return data;
}

/** Descarga el archivo de un mensaje (pasa por tu autenticación, por eso se pide como blob) */
export async function obtenerArchivoBlob(idMensaje: string | number): Promise<Blob> {
    const { data } = await api.get(`/whatsapp/mensajes/${idMensaje}/archivo`, { responseType: 'blob' });
    return data as Blob;
}

/** Mensajes del cliente que el trabajador logueado aún no ha leído */
export async function contarNoLeidos(idLead: number): Promise<number> {
    const { data } = await api.get<{ no_leidos: number }>(`/whatsapp/leads/${idLead}/no-leidos`);
    return data.no_leidos ?? 0;
}

/** Marca la conversación como leída hasta este momento */
export async function marcarLeido(idLead: number): Promise<void> {
    await api.post(`/whatsapp/leads/${idLead}/leido`);
}