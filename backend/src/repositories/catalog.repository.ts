import { pool } from "../config/database.js";

export interface GameFilters {
  platform?: string;
  categoryId?: number;
  search?: string;
  limit: number;
  offset: number;
}

export async function findGames(filters: GameFilters) {
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");

  const values: unknown[] = [];
  const conditions = ["jp.activo = TRUE", "j.activo = TRUE"];

  if (filters.platform) {
    values.push(filters.platform);
    conditions.push(`jp.plataforma = $\{values.length}`);
  }

  if (filters.categoryId) {
    values.push(filters.categoryId);
    conditions.push(`j.categoria_id = $\{values.length}`);
  }

  if (filters.search) {
    values.push(`%$\{filters.search}%`);
    conditions.push(`j.nombre ILIKE $\{values.length}`);
  }

  values.push(filters.limit);
  const limitParam = values.length;
  values.push(filters.offset);
  const offsetParam = values.length;

  const result = await pool.query(
    `SELECT
       jp.id AS version_id,
       j.id AS game_id,
       j.nombre,
       j.descripcion,
       j.desarrollador,
       j.anio_lanzamiento,
       j.categoria_id,
       c.nombre AS categoria,
       jp.plataforma,
       jp.edicion,
       jp.peso_base_mb,
       jp.precio_base,
       jp.portada_url,
       jp.title_id
     FROM juegos_plataformas jp
     INNER JOIN juegos j ON j.id = jp.juego_id
     LEFT JOIN categorias c ON c.id = j.categoria_id
     WHERE $\{conditions.join(" AND ")}
     ORDER BY j.nombre ASC, jp.plataforma ASC
     LIMIT $\{limitParam} OFFSET $\{offsetParam}`,
    values
  );

  return result.rows;
}

export async function findGameCount(filters: Omit<GameFilters, "limit" | "offset">) {
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");

  const values: unknown[] = [];
  const conditions = ["jp.activo = TRUE", "j.activo = TRUE"];

  if (filters.platform) {
    values.push(filters.platform);
    conditions.push(`jp.plataforma = $\{values.length}`);
  }
  if (filters.categoryId) {
    values.push(filters.categoryId);
    conditions.push(`j.categoria_id = $\{values.length}`);
  }
  if (filters.search) {
    values.push(`%$\{filters.search}%`);
    conditions.push(`j.nombre ILIKE $\{values.length}`);
  }

  const result = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM juegos_plataformas jp
     INNER JOIN juegos j ON j.id = jp.juego_id
     WHERE $\{conditions.join(" AND ")}`,
    values
  );

  return result.rows[0].total as number;
}

export async function findGameCategories() {
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  const result = await pool.query(
    `SELECT id, nombre, descripcion
     FROM categorias
     WHERE activo = TRUE AND tipo IN ('juego', 'ambos')
     ORDER BY nombre ASC`
  );
  return result.rows;
}

export async function findProducts() {
  if (!pool) throw new Error("DATABASE_NOT_CONFIGURED");
  const result = await pool.query(
    `SELECT p.id, p.nombre, p.descripcion, p.precio, p.stock,
            p.imagen_url, p.categoria_id, c.nombre AS categoria
     FROM productos p
     LEFT JOIN categorias c ON c.id = p.categoria_id
     WHERE p.activo = TRUE
     ORDER BY p.nombre ASC`
  );
  return result.rows;
}
