import type { NextFunction, Request, Response } from "express";
import { verifySessionToken, type AuthUser } from "../services/auth.service.js";

declare global {
  namespace Express { interface Request { authUser?: AuthUser; } }
}

export function requireAuth(request: Request, response: Response, next: NextFunction) {
  const cookie = request.headers.cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith("ixv_session="));
  const token = cookie?.slice("ixv_session=".length);
  const user = token ? verifySessionToken(decodeURIComponent(token)) : null;
  if (!user) {
    response.status(401).json({ error: "UNAUTHORIZED", message: "Inicia sesión para continuar." });
    return;
  }
  request.authUser = user;
  next();
}

export function requireAdmin(request: Request, response: Response, next: NextFunction) {
  if (request.authUser?.rol !== "administrador") {
    response.status(403).json({ error: "FORBIDDEN", message: "No tienes permisos para esta operación." });
    return;
  }
  next();
}
