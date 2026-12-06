import type { Request, RequestHandler } from "express";
import type { AdminAutenticado } from "../services/auth.service.js";
import { obterAdminDaSessao, obterAdminDoToken } from "../services/auth.service.js";

export const COOKIE_ADMIN = "loja_admin";

export function tokenCookieAdmin(req: Request) {
    const prefixo = COOKIE_ADMIN + "=";
    const token = req.get("Cookie")?.split(";").map(item => item.trim())
        .find(item => item.startsWith(prefixo))?.slice(prefixo.length);
    return token && /^[a-f0-9]{64}$/.test(token) ? token : undefined;
}

function painelSolicitado(req: Request) {
    return req.get("X-Loja-Admin") === "1";
}

function origemDoPainelConfere(req: Request) {
    const contexto = req.get("Sec-Fetch-Site");
    if (contexto && contexto !== "same-origin" && contexto !== "none") {
        return false;
    }
    const origem = req.get("Origin");
    return !origem || origem === req.protocol + "://" + req.get("host");
}

export const protegerSessaoPainel: RequestHandler = (req, res, next) => {
    if (!painelSolicitado(req) || !origemDoPainelConfere(req)) {
        return res.status(403).json({ mensagem: "Abra o painel da loja para continuar" });
    }
    return next();
};

export const exigirAdmin: RequestHandler = async (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    const authorization = req.get("Authorization");
    let admin: AdminAutenticado | undefined;

    if (authorization?.startsWith("Bearer ")) {
        admin = await obterAdminDoToken(authorization.slice(7).trim());
    } else if (!authorization && painelSolicitado(req)) {
        if (!origemDoPainelConfere(req)) {
            return res.status(403).json({ mensagem: "Abra o painel da loja para continuar" });
        }
        const token = tokenCookieAdmin(req);
        admin = token ? await obterAdminDaSessao(token) : undefined;
    }

    if (!admin) {
        return res.status(401).json({
            mensagem: "Token de admin invalido ou expirado"
        });
    }

    res.locals.adminAutenticado = admin;

    return next();
};

export const validarAdminQuandoInformado: RequestHandler = (req, res, next) => {
    if (req.headers.authorization || painelSolicitado(req)) {
        return exigirAdmin(req, res, next);
    }

    return next();
};
