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
    response.status(200).json({
      status: "ok",
      database: "connected",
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
