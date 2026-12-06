import { createHash, timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";

function hash(credencial: string) {
    return createHash("sha256").update(credencial).digest();
}

export function exigirSenhaPrevia(senha: string): RequestHandler {
    if (!/^[!-~]{32,128}$/.test(senha)) {
        throw new Error("LOJA_PREVIA_SENHA deve ter de 32 a 128 caracteres ASCII sem espacos.");
    }

    const esperada = hash(Buffer.from(`previa:${senha}`, "utf8").toString("base64"));

    return (req, res, next) => {
        if (req.path === "/health" && (req.method === "GET" || req.method === "HEAD")) {
            return next();
        }

        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("X-Robots-Tag", "noindex, nofollow");
        if (!req.secure) {
            return res.status(403).send("Acesse a previa por HTTPS.");
        }

        const credencial = req.get("Authorization")?.match(/^Basic (\S+)$/i)?.[1];
        if (!credencial || !timingSafeEqual(hash(credencial), esperada)) {
            res.setHeader("WWW-Authenticate", 'Basic realm="HK Nippon - previa"');
            return res.status(401).send("Acesso restrito a previa da loja.");
        }

        // O painel continua autenticando o administrador pelo seu próprio cookie.
        delete req.headers.authorization;
        return next();
    };
}
