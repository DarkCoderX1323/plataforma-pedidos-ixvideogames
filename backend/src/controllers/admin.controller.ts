import type { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database.js";

const gameSchema = z.object({
  nombre: z.string().trim().min(1).max(180),
  descripcion: z.string().max(10000).nullable().optional(),
  desarrollador: z.string().max(160).nullable().optional(),
  publisher: z.string().max(160).nullable().optional(),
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
      `INSERT INTO juegos (nombre, descripcion, desarrollador, publisher, anio_lanzamiento, categoria_id)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (nombre) DO UPDATE SET
         descripcion=COALESCE(EXCLUDED.descripcion,juegos.descripcion),
         desarrollador=COALESCE(EXCLUDED.desarrollador,juegos.desarrollador),
         publisher=COALESCE(EXCLUDED.publisher,juegos.publisher),
         anio_lanzamiento=COALESCE(EXCLUDED.anio_lanzamiento,juegos.anio_lanzamiento),
         categoria_id=COALESCE(EXCLUDED.categoria_id,juegos.categoria_id),
         updated_at=NOW()
       RETURNING id`,
      [v.nombre, v.descripcion ?? null, v.desarrollador ?? null, v.publisher ?? null, v.anio_lanzamiento ?? null, v.categoria_id ?? null]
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
    const found = await client.query("SELECT juego_id FROM juegos_plataformas WHERE id=$1", [String(req.params.id)]);
    if (!found.rowCount) { await client.query("ROLLBACK"); res.status(404).json({ error: "NOT_FOUND" }); return; }
    const gameFields: [string, unknown][] = [["nombre",v.nombre],["descripcion",v.descripcion],["desarrollador",v.desarrollador],["publisher",v.publisher],["anio_lanzamiento",v.anio_lanzamiento],["categoria_id",v.categoria_id]];
    const versionFields: [string, unknown][] = [["plataforma",v.plataforma],["edicion",v.edicion],["title_id",v.title_id],["peso_base_mb",v.peso_base_mb],["precio_base",v.precio_base],["portada_url",v.portada_url]];
    async function patch(table: string, id: number, fields: [string, unknown][]) {
      const selected = fields.filter(([,value]) => value !== undefined);
      if (!selected.length) return;
      const values = selected.map(([,value]) => value);
      values.push(id);
      await client.query(`UPDATE ${table} SET ${selected.map(([key],i)=>`${key}=$${i+1}`).join(", ")}, updated_at=NOW() WHERE id=$${values.length}`, values);
    }
    await patch("juegos", Number(found.rows[0].juego_id), gameFields);
    await patch("juegos_plataformas", Number(String(req.params.id)), versionFields);
    await client.query("COMMIT");
    res.json({ message: "Videojuego actualizado." });
  } catch (error) { await client.query("ROLLBACK"); fail(res,error); }
  finally { client.release(); }
}

export async function deactivateGame(req: Request, res: Response) {
  if (!db(res)) return;
  try {
    const result = await pool!.query("UPDATE juegos_plataformas SET activo=FALSE, updated_at=NOW() WHERE id=$1 RETURNING id", [String(req.params.id)]);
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
    const values=fields.map(([,v])=>v); values.push(String(req.params.id));
    const result=await pool!.query(`UPDATE productos SET ${fields.map(([k],i)=>`${k}=$${i+1}`).join(", ")},updated_at=NOW() WHERE id=$${values.length} RETURNING id`,values);
    if(!result.rowCount){res.status(404).json({error:"NOT_FOUND"});return;}
    res.json({message:"Artículo actualizado."});
  } catch(error){fail(res,error);}
}

export async function deactivateProduct(req: Request, res: Response) {
  if (!db(res)) return;
  try {
    const result=await pool!.query("UPDATE productos SET activo=FALSE,updated_at=NOW() WHERE id=$1 RETURNING id",[String(req.params.id)]);
    if(!result.rowCount){res.status(404).json({error:"NOT_FOUND"});return;}
    res.json({message:"Artículo desactivado."});
  } catch(error){fail(res,error);}
}


const categorySchema=z.object({nombre:z.string().trim().min(1).max(80),descripcion:z.string().max(2000).nullable().optional(),tipo:z.enum(["juego","producto","ambos"])});
const contentSchema=z.object({juego_plataforma_id:z.number().int().positive(),nombre:z.string().trim().min(1).max(180),tipo:z.enum(["dlc","expansion","complemento_incluido"]),peso_mb:z.number().int().min(0).nullable().optional(),precio:z.number().min(0),precio_incluido:z.boolean().default(false)});
const tariffSchema=z.object({plataforma:z.enum(["PS3","PS4","XBOX360"]),peso_min_mb:z.number().int().min(0),peso_max_mb:z.number().int().positive().nullable(),precio:z.number().min(0),activo:z.boolean().default(true)});
const orderStatusSchema=z.object({estado:z.enum(["pendiente","contactado","confirmado","en_proceso","completado","cancelado"]),notas_admin:z.string().max(5000).nullable().optional()});

export async function listCategories(_req:Request,res:Response){
 if(!db(res))return;
 try{const result=await pool!.query("SELECT id,nombre,descripcion,tipo,activo FROM categorias ORDER BY tipo,nombre");res.json({data:result.rows});}catch(e){fail(res,e);}
}
export async function createCategory(req:Request,res:Response){
 if(!db(res))return;const parsed=categorySchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:"INVALID_CATEGORY",details:parsed.error.flatten().fieldErrors});return;}
 try{const v=parsed.data;const result=await pool!.query("INSERT INTO categorias(nombre,descripcion,tipo) VALUES($1,$2,$3) RETURNING id",[v.nombre,v.descripcion??null,v.tipo]);res.status(201).json({id:result.rows[0].id});}catch(e){fail(res,e);}
}
export async function updateCategory(req:Request,res:Response){
 if(!db(res))return;const parsed=categorySchema.partial().safeParse(req.body);if(!parsed.success||!Object.keys(parsed.data??{}).length){res.status(400).json({error:"INVALID_CATEGORY"});return;}
 try{const fields=Object.entries(parsed.data);const values=fields.map(([,v])=>v);values.push(String(req.params.id));const result=await pool!.query(`UPDATE categorias SET ${fields.map(([k],i)=>`${k}=$${i+1}`).join(", ")} WHERE id=$${values.length} RETURNING id`,values);if(!result.rowCount){res.status(404).json({error:"NOT_FOUND"});return;}res.json({message:"Categoría actualizada."});}catch(e){fail(res,e);}
}
export async function deactivateCategory(req:Request,res:Response){
 if(!db(res))return;try{const result=await pool!.query("UPDATE categorias SET activo=FALSE WHERE id=$1 RETURNING id",[String(req.params.id)]);if(!result.rowCount){res.status(404).json({error:"NOT_FOUND"});return;}res.json({message:"Categoría desactivada."});}catch(e){fail(res,e);}
}
export async function listContents(_req:Request,res:Response){
 if(!db(res))return;try{const result=await pool!.query(`SELECT ca.id,ca.juego_plataforma_id,ca.nombre,ca.tipo,ca.peso_mb,ca.precio,ca.precio_incluido,ca.activo,j.nombre AS juego,jp.plataforma FROM contenidos_adicionales ca JOIN juegos_plataformas jp ON jp.id=ca.juego_plataforma_id JOIN juegos j ON j.id=jp.juego_id ORDER BY j.nombre,ca.nombre`);res.json({data:result.rows});}catch(e){fail(res,e);}
}
export async function createContent(req:Request,res:Response){
 if(!db(res))return;const parsed=contentSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:"INVALID_CONTENT",details:parsed.error.flatten().fieldErrors});return;}
 try{const v=parsed.data;const result=await pool!.query(`INSERT INTO contenidos_adicionales(juego_plataforma_id,nombre,tipo,peso_mb,precio,precio_incluido) VALUES($1,$2,$3,$4,$5,$6) RETURNING id`,[v.juego_plataforma_id,v.nombre,v.tipo,v.peso_mb??null,v.precio,v.precio_incluido]);res.status(201).json({id:result.rows[0].id});}catch(e){fail(res,e);}
}
export async function updateContent(req:Request,res:Response){
 if(!db(res))return;const parsed=contentSchema.omit({juego_plataforma_id:true}).partial().safeParse(req.body);if(!parsed.success||!Object.keys(parsed.data??{}).length){res.status(400).json({error:"INVALID_CONTENT"});return;}
 try{const fields=Object.entries(parsed.data);const values=fields.map(([,v])=>v);values.push(String(req.params.id));const result=await pool!.query(`UPDATE contenidos_adicionales SET ${fields.map(([k],i)=>`${k}=$${i+1}`).join(", ")},updated_at=NOW() WHERE id=$${values.length} RETURNING id`,values);if(!result.rowCount){res.status(404).json({error:"NOT_FOUND"});return;}res.json({message:"Contenido actualizado."});}catch(e){fail(res,e);}
}
export async function deactivateContent(req:Request,res:Response){
 if(!db(res))return;try{const result=await pool!.query("UPDATE contenidos_adicionales SET activo=FALSE,updated_at=NOW() WHERE id=$1 RETURNING id",[String(req.params.id)]);if(!result.rowCount){res.status(404).json({error:"NOT_FOUND"});return;}res.json({message:"Contenido desactivado."});}catch(e){fail(res,e);}
}
export async function listTariffs(_req:Request,res:Response){
 if(!db(res))return;try{const result=await pool!.query("SELECT id,plataforma,peso_min_mb,peso_max_mb,precio,activo FROM configuracion_tarifas ORDER BY plataforma,peso_min_mb");res.json({data:result.rows});}catch(e){fail(res,e);}
}
export async function createTariff(req:Request,res:Response){
 if(!db(res))return;const parsed=tariffSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:"INVALID_TARIFF",details:parsed.error.flatten().fieldErrors});return;}
 const v=parsed.data;if(v.peso_max_mb!==null&&v.peso_max_mb<=v.peso_min_mb){res.status(400).json({error:"INVALID_RANGE",message:"El peso máximo debe superar al mínimo."});return;}
 try{const result=await pool!.query("INSERT INTO configuracion_tarifas(plataforma,peso_min_mb,peso_max_mb,precio,activo) VALUES($1,$2,$3,$4,$5) RETURNING id",[v.plataforma,v.peso_min_mb,v.peso_max_mb,v.precio,v.activo]);res.status(201).json({id:result.rows[0].id});}catch(e){fail(res,e);}
}
export async function updateTariff(req:Request,res:Response){
 if(!db(res))return;const parsed=tariffSchema.partial().safeParse(req.body);if(!parsed.success||!Object.keys(parsed.data??{}).length){res.status(400).json({error:"INVALID_TARIFF"});return;}
 const v=parsed.data;if(v.peso_min_mb!==undefined&&v.peso_max_mb!==undefined&&v.peso_max_mb!==null&&v.peso_max_mb<=v.peso_min_mb){res.status(400).json({error:"INVALID_RANGE"});return;}
 try{const fields=Object.entries(v);const values=fields.map(([,x])=>x);values.push(Number(req.params.id));const result=await pool!.query(`UPDATE configuracion_tarifas SET ${fields.map(([k],i)=>`${k}=$${i+1}`).join(", ")} WHERE id=$${values.length} RETURNING id`,values);if(!result.rowCount){res.status(404).json({error:"NOT_FOUND"});return;}res.json({message:"Tarifa actualizada."});}catch(e){fail(res,e);}
}
export async function listOrders(_req:Request,res:Response){
 if(!db(res))return;
 try{
  const result=await pool!.query(`
   SELECT p.id,p.codigo,p.nombre_cliente,p.telefono_cliente,p.email_cliente,p.espacio_libre_mb,p.peso_total_mb,p.subtotal,p.total,p.estado,p.notas_cliente,p.notas_admin,p.created_at,
   COALESCE((SELECT json_agg(json_build_object('nombre',pj.nombre_snapshot,'plataforma',pj.plataforma_snapshot,'cantidad',pj.cantidad,'precio',pj.precio_unitario,'peso_mb',pj.peso_unitario_mb)) FROM pedido_juegos pj WHERE pj.pedido_id=p.id),'[]'::json) AS juegos,
   COALESCE((SELECT json_agg(json_build_object('nombre',pp.nombre_snapshot,'cantidad',pp.cantidad,'precio',pp.precio_unitario)) FROM pedido_productos pp WHERE pp.pedido_id=p.id),'[]'::json) AS productos,
   COALESCE((SELECT json_agg(json_build_object('nombre',ps.nombre_snapshot,'plataforma',ps.plataforma_snapshot,'modalidad',ps.modalidad_snapshot,'precio',ps.precio_unitario,'modelo',ps.modelo_consola,'version',ps.version_sistema,'modificacion',ps.modificacion_actual,'descripcion',ps.descripcion_cliente)) FROM pedido_servicios ps WHERE ps.pedido_id=p.id),'[]'::json) AS servicios
   FROM pedidos p ORDER BY p.created_at DESC LIMIT 250
  `);
  res.json({data:result.rows});
 }catch(e){fail(res,e);}
}
export async function updateOrder(req:Request,res:Response){
 if(!db(res))return;const parsed=orderStatusSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:"INVALID_ORDER",details:parsed.error.flatten().fieldErrors});return;}
 try{const v=parsed.data;const result=await pool!.query("UPDATE pedidos SET estado=$1,notas_admin=COALESCE($2,notas_admin),usuario_responsable_id=$3,updated_at=NOW() WHERE id=$4 RETURNING id",[v.estado,v.notas_admin??null,req.authUser?.id??null,String(req.params.id)]);if(!result.rowCount){res.status(404).json({error:"NOT_FOUND"});return;}res.json({message:"Pedido actualizado."});}catch(e){fail(res,e);}
}
export async function listUsers(_req:Request,res:Response){
 if(!db(res))return;try{const result=await pool!.query("SELECT u.id,u.nombre,u.email,u.activo,u.ultimo_acceso,u.created_at,r.nombre AS rol FROM usuarios u JOIN roles r ON r.id=u.rol_id ORDER BY u.created_at DESC");res.json({data:result.rows});}catch(e){fail(res,e);}
}
export async function updateUser(req:Request,res:Response){
 if(!db(res))return;const schema=z.object({activo:z.boolean().optional(),rol:z.enum(["administrador","operador"]).optional()}).refine(v=>Object.keys(v).length>0);const parsed=schema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:"INVALID_USER"});return;}
 if(String(String(req.params.id))===req.authUser?.id&&parsed.data.activo===false){res.status(400).json({error:"CANNOT_DISABLE_SELF"});return;}
 try{const result=await pool!.query(`UPDATE usuarios u SET activo=COALESCE($1,u.activo),rol_id=COALESCE((SELECT id FROM roles WHERE nombre=$2),u.rol_id),updated_at=NOW() WHERE u.id=$3 RETURNING u.id`,[parsed.data.activo??null,parsed.data.rol??null,String(req.params.id)]);if(!result.rowCount){res.status(404).json({error:"NOT_FOUND"});return;}res.json({message:"Usuario actualizado."});}catch(e){fail(res,e);}
}


const serviceAdminSchemaBase=z.object({
 nombre:z.string().trim().min(2).max(160),
 plataforma:z.enum(["PS3","PS4","XBOX360"]),
 descripcion:z.string().max(3000).nullable().optional(),
 modalidad:z.enum(["precio_fijo","cotizacion"]),
 precio:z.number().min(0).nullable().optional(),
 activo:z.boolean().optional()
});
const serviceAdminSchema=serviceAdminSchemaBase.refine(v=>v.modalidad!=="precio_fijo"||v.precio!==null&&v.precio!==undefined,{message:"Indica un precio para el servicio fijo."});
export async function listAdminServices(_req:Request,res:Response){
 if(!db(res))return;
 try{const result=await pool!.query("SELECT id,nombre,plataforma,descripcion,modalidad,precio,activo FROM servicios ORDER BY plataforma,nombre");res.json({data:result.rows});}catch(e){fail(res,e);}
}
export async function createAdminService(req:Request,res:Response){
 if(!db(res))return;const parsed=serviceAdminSchema.safeParse(req.body);
 if(!parsed.success){res.status(400).json({error:"INVALID_SERVICE",details:parsed.error.flatten().fieldErrors});return;}
 try{const v=parsed.data;const result=await pool!.query("INSERT INTO servicios(nombre,plataforma,descripcion,modalidad,precio) VALUES($1,$2,$3,$4,$5) RETURNING id",[v.nombre,v.plataforma,v.descripcion??null,v.modalidad,v.modalidad==="cotizacion"?null:v.precio]);res.status(201).json({id:result.rows[0].id});}catch(e){fail(res,e);}
}
export async function updateAdminService(req:Request,res:Response){
 if(!db(res))return;const parsed=serviceAdminSchemaBase.partial().safeParse(req.body);
 if(!parsed.success||!Object.keys(parsed.data??{}).length){res.status(400).json({error:"INVALID_SERVICE"});return;}
 try{
  const current=await pool!.query("SELECT modalidad,precio FROM servicios WHERE id=$1",[String(req.params.id)]);
  if(!current.rowCount){res.status(404).json({error:"NOT_FOUND"});return;}
  const v=parsed.data;
  const nextMode=v.modalidad??current.rows[0].modalidad;
  const nextPrice=v.precio!==undefined?v.precio:current.rows[0].precio;
  if(nextMode==="precio_fijo"&&(nextPrice===null||nextPrice===undefined||Number(nextPrice)<0)){res.status(400).json({error:"PRICE_REQUIRED",message:"Un servicio con precio fijo necesita un precio válido."});return;}
  const fields=Object.entries(v).map(([k,value])=>[k,value] as [string,unknown]);
  if(v.modalidad==="cotizacion")fields.push(["precio",null]);
  const values=fields.map(([,value])=>value);values.push(String(req.params.id));
  const result=await pool!.query(`UPDATE servicios SET ${fields.map(([key],i)=>key+"=$"+(i+1)).join(",")},updated_at=NOW() WHERE id=${values.length} RETURNING id`,values);
  res.json({message:"Servicio actualizado."});
 }catch(e){fail(res,e);}
}
export async function deactivateAdminService(req:Request,res:Response){
 if(!db(res))return;try{const result=await pool!.query("UPDATE servicios SET activo=FALSE,updated_at=NOW() WHERE id=$1 RETURNING id",[String(req.params.id)]);if(!result.rowCount){res.status(404).json({error:"NOT_FOUND"});return;}res.json({message:"Servicio desactivado."});}catch(e){fail(res,e);}
}
