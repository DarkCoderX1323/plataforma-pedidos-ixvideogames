import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";
import { pool } from "../config/database.js";

const scrypt = (password:string,salt:Buffer,keylen:number,options:{N:number;r:number;p:number;maxmem:number}) => new Promise<Buffer>((resolve,reject)=>{ scryptCallback(password,salt,keylen,options,(error,derived)=>error?reject(error):resolve(derived as Buffer)); });
const TOKEN_TTL_SECONDS = 60 * 60 * 8;

export interface AuthUser { id: string; nombre: string; email: string; rol: string; }

function secret() {
  const value = env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("AUTH_SECRET_NOT_CONFIGURED");
  return value;
}
function encode(value: unknown) { return Buffer.from(JSON.stringify(value)).toString("base64url"); }
function sign(value: string) { return createHmac("sha256", secret()).update(value).digest("base64url"); }

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, digest] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !digest) return false;
  const expected = Buffer.from(digest, "hex");
  const actual = await scrypt(password, Buffer.from(salt, "hex"), expected.length, { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 }) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function createSessionToken(user: AuthUser) {
  const now = Math.floor(Date.now() / 1000);
  const header = encode({ alg: "HS256", typ: "JWT" });
  const payload = encode({ sub: user.id, nombre: user.nombre, email: user.email, rol: user.rol, iat: now, exp: now + TOKEN_TTL_SECONDS });
  const body = header + "." + payload;
  return body + "." + sign(body);
}

export function verifySessionToken(token: string): AuthUser | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const body = parts[0] + "." + parts[1];
    const expected = Buffer.from(sign(body));
    const actual = Buffer.from(parts[2]);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (!payload.sub || !payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return { id: String(payload.sub), nombre: String(payload.nombre), email: String(payload.email), rol: String(payload.rol) };
  } catch { return null; }
}

export async function authenticateUser(email: string, password: string): Promise<AuthUser | null> {
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  const result = await pool.query(
    `SELECT u.id, u.nombre, u.email, u.password_hash, r.nombre AS rol
     FROM usuarios u INNER JOIN roles r ON r.id = u.rol_id
     WHERE LOWER(u.email) = LOWER($1) AND u.activo = TRUE LIMIT 1`,
    [email]
  );
  const row = result.rows[0];
  if (!row || !(await verifyPassword(password, row.password_hash))) return null;
  await pool.query("UPDATE usuarios SET ultimo_acceso = NOW() WHERE id = $1", [row.id]);
  return { id: String(row.id), nombre: row.nombre, email: row.email, rol: row.rol };
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const digest = await scrypt(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 }) as Buffer;
  return `scrypt$${salt.toString("hex")}$${digest.toString("hex")}`;
}
