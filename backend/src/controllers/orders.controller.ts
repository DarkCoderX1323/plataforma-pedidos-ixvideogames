import type { Request, Response } from "express";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { pool } from "../config/database.js";

const orderSchema = z.object({
  cliente: z.object({
    nombre: z.string().trim().min(2).max(120),
    telefono: z.string().trim().min(6).max(30),
    email: z.string().trim().email().max(255).optional().or(z.literal("")),
    notas: z.string().max(3000).optional()
  }),
  espacio_libre_mb: z.number().int().positive().nullable().optional(),
  juegos: z.array(z.object({ id: z.number().int().positive(), cantidad: z.number().int().min(1).max(10).default(1) })).default([]),
  productos: z.array(z.object({ id: z.number().int().positive(), cantidad: z.number().int().min(1).max(20).default(1) })).default([]),
  servicios: z.array(z.object({
    id: z.number().int().positive(),
    modelo_consola: z.string().max(120).optional(),
    version_sistema: z.string().max(120).optional(),
    modificacion_actual: z.string().max(160).optional(),
    descripcion: z.string().max(2000).optional()
  })).default([])
}).refine(v => v.juegos.length + v.productos.length + v.servicios.length > 0, {
  message: "Agrega al menos un videojuego, artículo o servicio."
});

function databaseUnavailable(res: Response) {
  if (pool) return false;
  res.status(503).json({ error: "DATABASE_NOT_CONFIGURED", message: "La base de datos no está configurada." });
  return true;
}

export async function listPublicServices(_req: Request, res: Response) {
  if (databaseUnavailable(res)) return;
  try {
    const result = await pool!.query(
      "SELECT id,nombre,plataforma,descripcion,modalidad,precio FROM servicios WHERE activo=TRUE ORDER BY plataforma,nombre"
    );
    res.json({ data: result.rows });
  } catch (error) {
    console.error("No se pudieron consultar los servicios:", error);
    res.status(500).json({ error: "SERVICES_QUERY_FAILED", message: "No se pudieron cargar los servicios." });
  }
}

export async function createGuestOrder(req: Request, res: Response) {
  if (databaseUnavailable(res)) return;
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "INVALID_ORDER", details: parsed.error.flatten().fieldErrors, message: "Revisa los datos del pedido." });
    return;
  }

  const input = parsed.data;
  const client = await pool!.connect();
  try {
    await client.query("BEGIN");

    let subtotal = 0;
    let totalWeight = 0;
    const gameRows: Array<{id:number; nombre:string; plataforma:string; peso:number; pesoPendiente:boolean; precio:number; cantidad:number}> = [];
    const productRows: Array<{id:number; nombre:string; precio:number; cantidad:number}> = [];
    const serviceRows: Array<{id:number; nombre:string; plataforma:string; modalidad:string; precio:number; modelo:string|null; version:string|null; modificacion:string|null; descripcion:string|null}> = [];

    for (const item of input.juegos) {
      const result = await client.query(
        `SELECT jp.id,j.nombre,jp.plataforma,jp.peso_base_mb,jp.precio_base
         FROM juegos_plataformas jp JOIN juegos j ON j.id=jp.juego_id
         WHERE jp.id=$1 AND jp.activo=TRUE AND j.activo=TRUE FOR SHARE OF jp,j`,
        [item.id]
      );
      if (!result.rowCount) throw new Error("GAME_UNAVAILABLE");
      const row = result.rows[0];
      const peso = Number(row.peso_base_mb ?? 0);
      const precio = Number(row.precio_base);
      gameRows.push({id:item.id,nombre:row.nombre,plataforma:row.plataforma,peso,pesoPendiente:row.peso_base_mb === null,precio,cantidad:item.cantidad});
      subtotal += precio * item.cantidad;
      totalWeight += peso * item.cantidad;
    }

    for (const item of input.productos) {
      const result = await client.query(
        "SELECT id,nombre,precio,stock FROM productos WHERE id=$1 AND activo=TRUE FOR SHARE",
        [item.id]
      );
      if (!result.rowCount) throw new Error("PRODUCT_UNAVAILABLE");
      const row = result.rows[0];
      if (row.stock !== null && Number(row.stock) < item.cantidad) throw new Error("INSUFFICIENT_STOCK");
      const precio = Number(row.precio);
      productRows.push({id:item.id,nombre:row.nombre,precio,cantidad:item.cantidad});
      subtotal += precio * item.cantidad;
    }

    for (const item of input.servicios) {
      const result = await client.query(
        "SELECT id,nombre,plataforma,modalidad,precio FROM servicios WHERE id=$1 AND activo=TRUE FOR SHARE",
        [item.id]
      );
      if (!result.rowCount) throw new Error("SERVICE_UNAVAILABLE");
      const row = result.rows[0];
      const precio = row.precio === null ? 0 : Number(row.precio);
      serviceRows.push({
        id:item.id,nombre:row.nombre,plataforma:row.plataforma,modalidad:row.modalidad,precio,
        modelo:item.modelo_consola?.trim() || null,
        version:item.version_sistema?.trim() || null,
        modificacion:item.modificacion_actual?.trim() || null,
        descripcion:item.descripcion?.trim() || null
      });
      subtotal += precio;
    }

    if (input.espacio_libre_mb && totalWeight > input.espacio_libre_mb) throw new Error("INSUFFICIENT_CONSOLE_SPACE");

    const code = "IXV-" + Date.now().toString(36).toUpperCase() + "-" + randomBytes(3).toString("hex").toUpperCase();
    const quoteNote = serviceRows.some(s => s.modalidad === "cotizacion")
      ? "Incluye servicio(s) pendiente(s) de cotización. El total mostrado no incluye esos servicios."
      : null;
    const weightNote = gameRows.some(g => g.pesoPendiente)
      ? "Uno o más videojuegos no tienen peso operativo verificado. Confirmar capacidad antes de cerrar el pedido."
      : null;
    const adminNote = [quoteNote, weightNote].filter(Boolean).join("\n");
    const notes = [input.cliente.notas?.trim(), quoteNote, weightNote].filter(Boolean).join("\n\n") || null;
    const order = await client.query(
      `INSERT INTO pedidos
       (codigo,nombre_cliente,telefono_cliente,email_cliente,espacio_libre_mb,peso_total_mb,subtotal,total,notas_cliente,notas_admin)
       VALUES($1,$2,$3,$4,$5,$6,$7,$7,$8,$9) RETURNING id,codigo,total,estado`,
      [code,input.cliente.nombre,input.cliente.telefono,input.cliente.email || null,input.espacio_libre_mb ?? null,totalWeight,subtotal,notes,adminNote]
    );
    const orderId = Number(order.rows[0].id);

    for (const item of gameRows) {
      await client.query(
        `INSERT INTO pedido_juegos
         (pedido_id,juego_plataforma_id,cantidad,nombre_snapshot,plataforma_snapshot,peso_unitario_mb,precio_unitario)
         VALUES($1,$2,$3,$4,$5,$6,$7)`,
        [orderId,item.id,item.cantidad,item.nombre,item.plataforma,item.peso,item.precio]
      );
    }
    for (const item of productRows) {
      await client.query(
        `INSERT INTO pedido_productos (pedido_id,producto_id,cantidad,nombre_snapshot,precio_unitario)
         VALUES($1,$2,$3,$4,$5)`,
        [orderId,item.id,item.cantidad,item.nombre,item.precio]
      );
    }
    for (const item of serviceRows) {
      await client.query(
        `INSERT INTO pedido_servicios
         (pedido_id,servicio_id,nombre_snapshot,plataforma_snapshot,precio_unitario,modalidad_snapshot,modelo_consola,version_sistema,modificacion_actual,descripcion_cliente)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [orderId,item.id,item.nombre,item.plataforma,item.precio,item.modalidad,item.modelo,item.version,item.modificacion,item.descripcion]
      );
    }

    await client.query("COMMIT");
    res.status(201).json({
      message: "Tu solicitud fue registrada. Nos comunicaremos contigo para confirmar los detalles.",
      order: { codigo: order.rows[0].codigo, estado: order.rows[0].estado, subtotal: Number(order.rows[0].total), peso_total_mb: totalWeight, requiere_cotizacion: Boolean(quoteNote) }
    });
  } catch (error) {
    await client.query("ROLLBACK");
    const known: Record<string,{status:number;message:string}> = {
      GAME_UNAVAILABLE:{status:409,message:"Uno de los videojuegos ya no está disponible. Actualiza el catálogo."},
      PRODUCT_UNAVAILABLE:{status:409,message:"Uno de los artículos ya no está disponible."},
      SERVICE_UNAVAILABLE:{status:409,message:"Uno de los servicios ya no está disponible."},
      INSUFFICIENT_STOCK:{status:409,message:"No hay existencias suficientes para uno de los artículos."},
      INSUFFICIENT_CONSOLE_SPACE:{status:400,message:"La selección supera el espacio libre declarado en tu consola."}
    };
    const message = error instanceof Error ? error.message : "";
    if (known[message]) { res.status(known[message].status).json({error:message,message:known[message].message}); return; }
    console.error("Error al registrar pedido de invitado:", error);
    res.status(500).json({error:"ORDER_CREATE_FAILED",message:"No se pudo registrar el pedido. Inténtalo nuevamente."});
  } finally {
    client.release();
  }
}
