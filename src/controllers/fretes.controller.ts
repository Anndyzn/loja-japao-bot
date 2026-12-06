import type { Request, Response } from "express";
import { cotarFrete, ErroFrete } from "../services/fretes.service.js";

export async function calcularFrete(req: Request, res: Response) {
    const permitirInternos = res.locals.adminAutenticado !== undefined;
    res.setHeader("Cache-Control","no-store");
    try { return res.json(await cotarFrete(req.body?.cep,req.body?.itens,permitirInternos)); }
    catch (erro) {
        if (erro instanceof ErroFrete) return res.status(erro.status).json({mensagem:erro.message});
        throw erro;
    }
}
