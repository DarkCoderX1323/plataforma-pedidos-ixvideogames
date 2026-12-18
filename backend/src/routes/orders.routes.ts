import { Router } from "express";
import { createGuestOrder, listPublicServices } from "../controllers/orders.controller.js";

const router = Router();
router.get("/services", listPublicServices);
router.post("/", createGuestOrder);
export default router;
