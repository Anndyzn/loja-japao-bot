import { Router } from "express";
import { alterarSenhaAdmin, autenticarAdmin, encerrarSessaoPainel, iniciarSessaoPainel, obterConfiguracaoSistemaAdmin, obterSessaoAdmin } from "../controllers/auth.controller.js";
import { exigirAdmin, protegerSessaoPainel } from "../middlewares/auth.middleware.js";

export const authRoutes = Router();

authRoutes.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    return next();
});
authRoutes.post("/login", autenticarAdmin);
authRoutes.post("/sessao", protegerSessaoPainel, iniciarSessaoPainel);
authRoutes.delete("/sessao", protegerSessaoPainel, encerrarSessaoPainel);

authRoutes.get("/me", exigirAdmin, obterSessaoAdmin);

authRoutes.get("/configuracao", exigirAdmin, obterConfiguracaoSistemaAdmin);

authRoutes.patch("/senha", exigirAdmin, alterarSenhaAdmin);
