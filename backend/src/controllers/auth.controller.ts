import type { Request, Response } from "express";
import { z } from "zod";
import { authenticateUser, createSessionToken } from "../services/auth.service.js";
import { env } from "../config/env.js";

const attempts = new Map<string, { count: number; resetAt: number }>();
const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(128)
});

function cookieOptions() {
  return { httpOnly: true, secure: env.NODE_ENV === "production", sameSite: (env.NODE_ENV === "production" ? "none" : "lax") as "none" | "lax", path: "/", maxAge: 8 * 60 * 60 * 1000 };
}

export async function login(request: Request, response: Response) {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "INVALID_CREDENTIALS", message: "Revisa el correo y la contraseña." });
    return;
  }
  const key = request.ip ?? "unknown";
  const now = Date.now();
  const attempt = attempts.get(key);
  if (attempt && attempt.resetAt > now && attempt.count >= 5) {
    response.status(429).json({ error: "TOO_MANY_ATTEMPTS", message: "Demasiados intentos. Espera 15 minutos." });
    return;
  }
  if (attempt && attempt.resetAt <= now) attempts.delete(key);
  try {
    const user = await authenticateUser(parsed.data.email, parsed.data.password);
    if (!user) {
      const current = attempts.get(key);
      attempts.set(key, { count: (current?.count ?? 0) + 1, resetAt: current?.resetAt && current.resetAt > now ? current.resetAt : now + 15 * 60 * 1000 });
      response.status(401).json({ error: "INVALID_LOGIN", message: "Correo o contraseña incorrectos." });
      return;
    }
    attempts.delete(key);
    response.cookie("ixv_session", createSessionToken(user), cookieOptions());
    response.status(200).json({ user });
  } catch (error) {
    if (error instanceof Error && error.message === "DATABASE_NOT_CONFIGURED") {
      response.status(503).json({ error: "DATABASE_NOT_CONFIGURED", message: "La base de datos no está configurada." });
      return;
    }
    if (error instanceof Error && error.message === "AUTH_SECRET_NOT_CONFIGURED") {
      response.status(503).json({ error: "AUTH_NOT_CONFIGURED", message: "Configura AUTH_SECRET en el entorno del backend." });
      return;
    }
    console.error("Error de autenticación:", error);
    response.status(500).json({ error: "AUTH_FAILED", message: "No fue posible iniciar sesión." });
  }
}

export function logout(_request: Request, response: Response) {
  response.clearCookie("ixv_session", { httpOnly: true, secure: env.NODE_ENV === "production", sameSite: env.NODE_ENV === "production" ? "none" : "lax", path: "/" });
  response.status(200).json({ message: "Sesión cerrada." });
}

export function currentUser(request: Request, response: Response) {
  response.status(200).json({ user: request.authUser });
}
