import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_request, response) => {
  response.status(200).json({
    status: "ok",
    service: "ixvideogames-api",
    timestamp: new Date().toISOString()
  });
});

app.use((_request, response) => {
  response.status(404).json({
    error: "NOT_FOUND",
    message: "El recurso solicitado no existe."
  });
});

export default app;
