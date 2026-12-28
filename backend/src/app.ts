import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import healthRouter from "./routes/health.routes.js";
import catalogRouter from "./routes/catalog.routes.js";
import authRouter from "./routes/auth.routes.js";
import adminRouter from "./routes/admin.routes.js";
import ordersRouter from "./routes/orders.routes.js";

const app = express();

app.disable("x-powered-by");
app.use(helmet());
const allowedOrigins = (env.CORS_ORIGINS ?? env.CORS_ORIGIN).split(",").map((origin) => origin.trim()).filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) { callback(null, true); return; }
    callback(new Error("CORS_ORIGIN_NOT_ALLOWED"));
  },
  credentials: true
}));
app.use(express.json({ limit: "1mb" }));

app.use("/api/health", healthRouter);
app.use("/api/catalog", catalogRouter);
app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/orders", ordersRouter);

app.use((_request, response) => {
  response.status(404).json({
    error: "NOT_FOUND",
    message: "El recurso solicitado no existe."
  });
});

export default app;
