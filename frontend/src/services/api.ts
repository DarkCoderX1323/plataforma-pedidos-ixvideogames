const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:4000").replace(/\/$/, "");

export interface HealthResponse {
  status: string;
  service: string;
  timestamp: string;
}

export async function checkApiHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_URL}/api/health`);

  if (!response.ok) {
    throw new Error(`La API respondió con estado ${response.status}`);
  }

  return response.json() as Promise<HealthResponse>;
}
