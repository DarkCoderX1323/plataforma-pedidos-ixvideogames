import type { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database.js";

const gameSchema = z.object({
  nombre: z.string().trim().min(1).max(180),
  descripcion: z.string().max(10000).nullable().optional(),
  desarrollador: z.string().max(160).nullable().optional(),
  anio_lanzamiento: z.number().int().min(1970).max(2100).nullable().optional(),
  categoria_id: z.number().int().positive().nullable().optional(),
  plataforma: z.enum(["PS3", "PS4", "XBOX360"]),
  edicion: z.string().max(160).nullable().optional(),
  title_id: z.string().max(20).nullable().optional(),
  peso_base_mb: z.number().int().positive().nullable().optional(),
  precio_base: z.number().min(0),
  portada_url: z.string().url().nullable().optional()
});
const productSchema = z.object({
  nombre: z.string().trim().min(1).max(180),
  descripcion: z.string().max(10000).nullable().optional(),
  precio: z.number().min(0),
  stock: z.number().int().min(0).nullable().optional(),
  imagen_url: z.string().url().nullable().optional(),
  categoria_id: z.number().int().positive().nullable().optional()
});

function db(response: Response) {
  if (!pool) { response.status(503).json({ error: "DATABASE_NOT_CONFIGURED", message: "Base de datos no configurada." }); return false; }
  return true;
}
function fail(response: Response, error: unknown) {
  if (error && typeof error === "object" && "code" in error && error.code === "23505") {
    response.status(409).json({ error: "DUPLICATE_RECORD", message: "Ya existe un registro con esos datos." }); return;
  }
  console.error("Error administrativo:", error);
  response.status(500).json({ error: "ADMIN_OPERATION_FAILED", message: "No se pudo completar la operación." });
}

export async function getDashboard(_req: Request, res: Response) {
  if (!db(res)) return;
  try {
    const [games, products, orders, users] = await Promise.all([
      pool!.query("SELECT COUNT(*)::int AS total FROM juegos_plataformas WHERE activo = TRUE"),
      pool!.query("SELECT COUNT(*)::int AS total FROM productos WHERE activo = TRUE"),
      pool!.query("SELECT COUNT(*)::int AS total FROM pedidos WHERE estado NOT IN ('completado','cancelado')"),
      pool!.query("SELECT COUNT(*)::int AS total FROM usuarios WHERE activo = TRUE")
    ]);
    res.json({ games: games.rows[0].total, products: products.rows[0].total, pendingOrders: orders.rows[0].total, users: users.rows[0].total });
  } catch (error) { fail(res, error); }
}

export async function createGame(req: Request, res: Response) {
  if (!db(res)) return;
  const parsed = gameSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "INVALID_GAME", details: parsed.error.flatten().fieldErrors }); return; }
  const v = parsed.data;
  const client = await pool!.connect();
  try {
    await client.query("BEGIN");
    const game = await client.query(
      `INSERT INTO juegos (nombre, descripcion, desarrollador, anio_lanzamiento, categoria_id)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (nombre) DO UPDATE SET
         descripcion=COALESCE(EXCLUDED.descripcion,juegos.descripcion),
         desarrollador=COALESCE(EXCLUDED.desarrollador,juegos.desarrollador),
         anio_lanzamiento=COALESCE(EXCLUDED.anio_lanzamiento,juegos.anio_lanzamiento),
         categoria_id=COALESCE(EXCLUDED.categoria_id,juegos.categoria_id),
         updated_at=NOW()
       RETURNING id`,
      [v.nombre, v.descripcion ?? null, v.desarrollador ?? null, v.anio_lanzamiento ?? null, v.categoria_id ?? null]
    );
    const version = await client.query(
      `INSERT INTO juegos_plataformas (juego_id, plataforma, edicion, title_id, peso_base_mb, precio_base, portada_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [game.rows[0].id, v.plataforma, v.edicion ?? null, v.title_id ?? null, v.peso_base_mb ?? null, v.precio_base, v.portada_url ?? null]
    );
    await client.query("COMMIT");
    res.status(201).json({ game_id: game.rows[0].id, version_id: version.rows[0].id });
  } catch (error) { await client.query("ROLLBACK"); fail(res, error); }
  finally { client.release(); }
}

export async function updateGame(req: Request, res: Response) {
  if (!db(res)) return;
  const parsed = gameSchema.partial().safeParse(req.body);
  if (!parsed.success || !Object.keys(parsed.data ?? {}).length) { res.status(400).json({ error: "INVALID_GAME", message: "Envía al menos un campo válido." }); return; }
  const v = parsed.data;
  const client = await pool!.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query("SELECT juego_id FROM juegos_plataformas WHERE id=$1", [req.params.id]);
    if (!found.rowCount) { await client.query("ROLLBACK"); res.status(404).json({ error: "NOT_FOUND" }); return; }
    const gameFields: [string, unknown][] = [["nombre",v.nombre],["descripcion",v.descripcion],["desarrollador",v.desarrollador],["anio_lanzamiento",v.anio_lanzamiento],["categoria_id",v.categoria_id]];
    const versionFields: [string, unknown][] = [["plataforma",v.plataforma],["edicion",v.edicion],["title_id",v.title_id],["peso_base_mb",v.peso_base_mb],["precio_base",v.precio_base],["portada_url",v.portada_url]];
    async function patch(table: string, id: number, fields: [string, unknown][]) {
      const selected = fields.filter(([,value]) => value !== undefined);
      if (!selected.length) return;
      const values = selected.map(([,value]) => value);
      values.push(id);
      await client.query(`UPDATE ${table} SET ${selected.map(([key],i)=>`${key}=$${i+1}`).join(", ")}, updated_at=NOW() WHERE id=$${values.length}`, values);
    }
    await patch("juegos", Number(found.rows[0].juego_id), gameFields);
    await patch("juegos_plataformas", Number(req.params.id), versionFields);
    await client.query("COMMIT");
    res.json({ message: "Videojuego actualizado." });
  } catch (error) { await client.query("ROLLBACK"); fail(res,error); }
  finally { client.release(); }
}

export async function deactivateGame(req: Request, res: Response) {
  if (!db(res)) return;
  try {
    const result = await pool!.query("UPDATE juegos_plataformas SET activo=FALSE, updated_at=NOW() WHERE id=$1 RETURNING id", [req.params.id]);
    if (!result.rowCount) { res.status(404).json({ error: "NOT_FOUND" }); return; }
    res.json({ message: "Versión desactivada." });
  } catch (error) { fail(res,error); }
}

export async function createProduct(req: Request, res: Response) {
  if (!db(res)) return;
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "INVALID_PRODUCT", details: parsed.error.flatten().fieldErrors }); return; }
  const v=parsed.data;
  try {
    const result=await pool!.query(
      `INSERT INTO productos (nombre,descripcion,precio,stock,imagen_url,categoria_id)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [v.nombre,v.descripcion??null,v.precio,v.stock??null,v.imagen_url??null,v.categoria_id??null]
    );
    res.status(201).json({ id: result.rows[0].id });
  } catch(error) { fail(res,error); }
}

export async function updateProduct(req: Request, res: Response) {
  if (!db(res)) return;
  const parsed=productSchema.partial().safeParse(req.body);
  if (!parsed.success || !Object.keys(parsed.data??{}).length) { res.status(400).json({ error:"INVALID_PRODUCT" }); return; }
  const fields=Object.entries(parsed.data).filter(([,v])=>v!==undefined);
  try {
    const values=fields.map(([,v])=>v); values.push(req.params.id);
    const result=await pool!.query(`UPDATE productos SET ${fields.map(([k],i)=>`${k}=$${i+1}`).join(", ")},updated_at=NOW() WHERE id=$${values.length} RETURNING id`,values);
    if(!result.rowCount){res.status(404).json({error:"NOT_FOUND"});return;}
    res.json({message:"Artículo actualizado."});
  } catch(error){fail(res,error);}
}

export async function deactivateProduct(req: Request, res: Response) {
  if (!db(res)) return;
  try {
    const result=await pool!.query("UPDATE productos SET activo=FALSE,updated_at=NOW() WHERE id=$1 RETURNING id",[req.params.id]);
    if(!result.rowCount){res.status(404).json({error:"NOT_FOUND"});return;}
    res.json({message:"Artículo desactivado."});
  } catch(error){fail(res,error);}
}
