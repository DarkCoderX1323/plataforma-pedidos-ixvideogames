import { Router } from "express";
import { currentUser, login, logout } from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", requireAuth, currentUser);
export default router;
