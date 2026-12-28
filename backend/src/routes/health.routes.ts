import { Router } from "express";
import { checkDatabaseConnection, pool } from "../config/database.js";

const healthRouter = Router();

healthRouter.get("/", (_request, response) => {
  response.status(200).json({
    status: "ok",
    service: "ixvideogames-api",
    timestamp: new Date().toISOString()
  });
});

healthRouter.get("/database", async (_request, response) => {
  if (!pool) {
    response.status(503).json({
      status: "not_configured",
      message: "La conexión con PostgreSQL todavía no está configurada."
    });
    return;
  }

  try {
    await checkDatabaseConnection();
    const schema = await pool.query("SELECT to_regclass('public.servicios') AS servicios, to_regclass('public.pedido_servicios') AS pedido_servicios");
    const migrationsReady = Boolean(schema.rows[0]?.servicios && schema.rows[0]?.pedido_servicios);
    response.status(migrationsReady ? 200 : 503).json({
      status: migrationsReady ? "ok" : "schema_incomplete",
      database: "connected",
      migrations: { guestOrdersServices: migrationsReady },
      timestamp: new Date().toISOString()
    });
  } catch {
    response.status(503).json({
      status: "error",
      database: "disconnected",
      message: "No fue posible conectar con PostgreSQL."
    });
  }
});

export default healthRouter;
