import { useEffect, useState } from "react";
import { checkApiHealth, type HealthResponse } from "./services/api";

function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkApiHealth()
      .then(setHealth)
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "No se pudo conectar con la API.");
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="page">
      <section className="panel">
        <p className="eyebrow">PLATAFORMA DE PEDIDOS</p>
        <h1>IX<span>VideoGames</span></h1>
        <p className="intro">
          La base de la plataforma está en construcción. Estamos preparando el catálogo,
          las solicitudes de pedido y las herramientas de administración.
        </p>
        <div className="status">
          <span className={health ? "dot online" : "dot"} />
          <div>
            <strong>Estado de la API</strong>
            <p>
              {loading && "Comprobando conexión..."}
              {!loading && health && "Conectada correctamente"}
              {!loading && error && error}
            </p>
          </div>
        </div>
        {health && <small>Servicio: {health.service}</small>}
      </section>
    </main>
  );
}

export default App;
