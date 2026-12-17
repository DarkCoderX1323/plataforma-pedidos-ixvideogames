import { Router } from "express";
import { requireAdmin, requireAuth } from "../middleware/auth.middleware.js";
import { createCategory, createContent, createGame, createProduct, createTariff, deactivateCategory, deactivateContent, deactivateGame, deactivateProduct, getDashboard, listCategories, listContents, listOrders, listTariffs, listUsers, updateCategory, updateContent, updateGame, updateOrder, updateProduct, updateTariff, updateUser } from "../controllers/admin.controller.js";

const router=Router();
router.use(requireAuth,requireAdmin);
router.get("/dashboard",getDashboard);
router.get("/categories",listCategories);router.post("/categories",createCategory);router.patch("/categories/:id",updateCategory);router.delete("/categories/:id",deactivateCategory);
router.get("/contents",listContents);router.post("/contents",createContent);router.patch("/contents/:id",updateContent);router.delete("/contents/:id",deactivateContent);
router.get("/tariffs",listTariffs);router.post("/tariffs",createTariff);router.patch("/tariffs/:id",updateTariff);
router.get("/orders",listOrders);router.patch("/orders/:id",updateOrder);
router.get("/users",listUsers);router.patch("/users/:id",updateUser);
router.post("/games",createGame);
router.patch("/games/:id",updateGame);
router.delete("/games/:id",deactivateGame);
router.post("/products",createProduct);
router.patch("/products/:id",updateProduct);
router.delete("/products/:id",deactivateProduct);
export default router;
