const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:4000").replace(/\/$/, "");

export interface HealthResponse {
  status: string;
  service: string;
  timestamp: string;
}

export interface ApiGame {
  version_id: number;
  game_id: number;
  nombre: string;
  descripcion: string | null;
  desarrollador: string | null;
  publisher: string | null;
  anio_lanzamiento: number | null;
  categoria_id: number | null;
  categoria: string | null;
  plataforma: string;
  edicion: string | null;
  peso_base_mb: number | null;
  precio_base: number | string | null;
  portada_url: string | null;
  title_id: string | null;
}

export interface ApiCategory {
  id: number;
  nombre: string;
  descripcion: string | null;
}

export interface ApiProduct {
  id: number;
  nombre: string;
  descripcion: string | null;
  precio: number | string;
  stock: number | null;
  imagen_url: string | null;
  categoria_id: number | null;
  categoria: string | null;
}

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { credentials: "include" });
  const body = await response.json().catch(() => null) as { message?: string } | null;
  if (!response.ok) throw new Error(body?.message ?? `La API respondió con estado ${response.status}`);
  return body as T;
}

export function checkApiHealth() {
  return request<HealthResponse>("/api/health");
}

export async function getGames(): Promise<ApiGame[]> {
  const response = await request<{ data: ApiGame[] }>("/api/catalog/games?limite=100");
  return response.data;
}

export async function getGameCategories(): Promise<ApiCategory[]> {
  const response = await request<{ data: ApiCategory[] }>("/api/catalog/categories");
  return response.data;
}

export async function getProducts(): Promise<ApiProduct[]> {
  const response = await request<{ data: ApiProduct[] }>("/api/catalog/products");
  return response.data;
}

export interface ApiService {
  id: number;
  nombre: string;
  plataforma: "PS3" | "PS4" | "XBOX360";
  descripcion: string | null;
  modalidad: "precio_fijo" | "cotizacion";
  precio: number | string | null;
}

export interface GuestOrderPayload {
  cliente: { nombre: string; telefono: string; email?: string; notas?: string };
  espacio_libre_mb?: number | null;
  juegos: { id: number; cantidad: number }[];
  productos: { id: number; cantidad: number }[];
  servicios: { id: number; modelo_consola?: string; version_sistema?: string; modificacion_actual?: string; descripcion?: string }[];
}

export async function getServices(): Promise<ApiService[]> {
  const response = await request<{ data: ApiService[] }>("/api/orders/services");
  return response.data;
}

export async function createGuestOrder(payload: GuestOrderPayload) {
  const response = await fetch(`${API_URL}/api/orders`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const body = await response.json().catch(() => ({})) as { message?: string };
  if (!response.ok) throw new Error(body.message ?? "No se pudo registrar el pedido.");
  return body as { message: string; order: { codigo: string; estado: string; subtotal: number; peso_total_mb: number; requiere_cotizacion: boolean } };
}
