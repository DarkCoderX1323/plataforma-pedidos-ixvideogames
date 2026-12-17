import { Router } from "express";
import {
  getGameCategories,
  getGames,
  getProducts
} from "../controllers/catalog.controller.js";

const catalogRouter = Router();

catalogRouter.get("/games", getGames);
catalogRouter.get("/categories", getGameCategories);
catalogRouter.get("/products", getProducts);

export default catalogRouter;
