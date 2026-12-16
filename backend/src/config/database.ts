import pg from "pg";
import { env } from "./env.js";

const { Pool } = pg;

export const pool = env.DATABASE_URL
  ? new Pool({
      connectionString: env.DATABASE_URL,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
      max: 10,
      ...(env.NODE_ENV === "production"
        ? { ssl: { rejectUnauthorized: true } }
        : {})
    })
  : null;

if (pool) {
  pool.on("error", (error) => {
    console.error("Error inesperado en una conexión inactiva de PostgreSQL:", error.message);
  });
}

export async function checkDatabaseConnection(): Promise<boolean> {
  if (!pool) return false;

  const result = await pool.query("SELECT 1 AS connected");
  return result.rows[0]?.connected === 1;
}
