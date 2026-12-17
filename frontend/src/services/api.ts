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
  if (!response.ok) {
    throw new Error(`La API respondió con estado ${response.status}`);
  }
  return response.json() as Promise<T>;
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
