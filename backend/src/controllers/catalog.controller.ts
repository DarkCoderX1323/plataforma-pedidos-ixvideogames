import type { Request, Response } from "express";
import { z } from "zod";
import {
  findGameCategories,
  findGameCount,
  findGames,
  findProducts
} from "../repositories/catalog.repository.js";

const gameQuerySchema = z.object({
  plataforma: z.enum(["PS3", "PS4", "XBOX360"]).optional(),
  categoria: z.coerce.number().int().positive().optional(),
  buscar: z.string().trim().max(100).optional(),
  pagina: z.coerce.number().int().positive().default(1),
  limite: z.coerce.number().int().min(1).max(100).default(24)
});

function handleCatalogError(error: unknown, response: Response) {
  if (error instanceof Error && error.message === "DATABASE_NOT_CONFIGURED") {
    response.status(503).json({
      error: "DATABASE_NOT_CONFIGURED",
      message: "La base de datos no está configurada."
    });
    return;
  }

  console.error("Error al consultar el catálogo:", error);
  response.status(500).json({
    error: "CATALOG_QUERY_FAILED",
    message: "No fue posible consultar el catálogo."
  });
}

export async function getGames(request: Request, response: Response) {
  const parsed = gameQuerySchema.safeParse(request.query);
  if (!parsed.success) {
    response.status(400).json({
      error: "INVALID_QUERY",
      details: parsed.error.flatten().fieldErrors
    });
    return;
  }

  try {
    const { plataforma, categoria, buscar, pagina, limite } = parsed.data;
    const filters = {
      platform: plataforma,
      categoryId: categoria,
      search: buscar,
      limit: limite,
      offset: (pagina - 1) * limite
    };

    const [games, total] = await Promise.all([
      findGames(filters),
      findGameCount({ platform: plataforma, categoryId: categoria, search: buscar })
    ]);

    response.status(200).json({
      data: games,
      pagination: {
        page: pagina,
        limit: limite,
        total,
        pages: Math.ceil(total / limite)
      }
    });
  } catch (error) {
    handleCatalogError(error, response);
  }
}

export async function getGameCategories(_request: Request, response: Response) {
  try {
    const categories = await findGameCategories();
    response.status(200).json({ data: categories });
  } catch (error) {
    handleCatalogError(error, response);
  }
}

export async function getProducts(_request: Request, response: Response) {
  try {
    const products = await findProducts();
    response.status(200).json({ data: products });
  } catch (error) {
    handleCatalogError(error, response);
  }
}
