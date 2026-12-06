import { Router } from "express";
import { calcularFrete } from "../controllers/fretes.controller.js";
import { validarAdminQuandoInformado } from "../middlewares/auth.middleware.js";
import { limitarEscritaPublica } from "../middlewares/rate-limit.middleware.js";
export const fretesRoutes = Router();
fretesRoutes.post("/cotacao", validarAdminQuandoInformado, limitarEscritaPublica, calcularFrete);
