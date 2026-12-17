import { Router } from "express";
import { requireAdmin, requireAuth } from "../middleware/auth.middleware.js";
import { createGame, createProduct, deactivateGame, deactivateProduct, getDashboard, updateGame, updateProduct } from "../controllers/admin.controller.js";

const router=Router();
router.use(requireAuth,requireAdmin);
router.get("/dashboard",getDashboard);
router.post("/games",createGame);
router.patch("/games/:id",updateGame);
router.delete("/games/:id",deactivateGame);
router.post("/products",createProduct);
router.patch("/products/:id",updateProduct);
router.delete("/products/:id",deactivateProduct);
export default router;
