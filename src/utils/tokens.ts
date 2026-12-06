import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";

type PayloadTokenAdmin = {
    adminId: number;
    versaoSessao: string;
    exp: number;
};

export const DURACAO_SESSAO_ADMIN_SEGUNDOS = 60 * 60 * 8;

function obterSegredoToken() {
    return env.AUTH_TOKEN_SECRET;
}

function codificarBase64Url(valor: string) {
    return Buffer.from(valor).toString("base64url");
}

function assinar(payloadCodificado: string) {
    return createHmac("sha256", obterSegredoToken())
        .update(payloadCodificado)
        .digest("base64url");
}

function obterVersaoSessao(senhaHash: string) {
    // A versão muda com a senha sem incluir o hash armazenado no token.
    return createHmac("sha256", obterSegredoToken())
        .update("sessao-admin:")
        .update(senhaHash)
        .digest("base64url");
}

function assinaturasConferem(assinaturaRecebida: string, assinaturaEsperada: string) {
    const recebida = Buffer.from(assinaturaRecebida);
    const esperada = Buffer.from(assinaturaEsperada);

    if (recebida.length !== esperada.length) {
        return false;
    }

    return timingSafeEqual(recebida, esperada);
}

export function gerarTokenAdmin(admin: { id: number; senhaHash: string }) {
    const payload: PayloadTokenAdmin = {
        adminId: admin.id,
        versaoSessao: obterVersaoSessao(admin.senhaHash),
        exp: Math.floor(Date.now() / 1000) + DURACAO_SESSAO_ADMIN_SEGUNDOS
    };

    const payloadCodificado = codificarBase64Url(JSON.stringify(payload));
    const assinatura = assinar(payloadCodificado);

    return `${payloadCodificado}.${assinatura}`;
}

export function validarTokenAdmin(token: string) {
    const [payloadCodificado, assinaturaRecebida, extra] = token.split(".");

    if (!payloadCodificado || !assinaturaRecebida || extra !== undefined) {
        return undefined;
    }

    const assinaturaEsperada = assinar(payloadCodificado);

    if (!assinaturasConferem(assinaturaRecebida, assinaturaEsperada)) {
        return undefined;
    }

    let payload: PayloadTokenAdmin;

    try {
        payload = JSON.parse(Buffer.from(payloadCodificado, "base64url").toString("utf8")) as PayloadTokenAdmin;
    } catch {
        return undefined;
    }

    if (!payload || !Number.isSafeInteger(payload.adminId) || payload.adminId <= 0 ||
        typeof payload.versaoSessao !== "string" || !Number.isSafeInteger(payload.exp) ||
        payload.exp <= Math.floor(Date.now() / 1000)) {
        return undefined;
    }

    return payload;
}

export function versaoSessaoAdminConfere(payload: PayloadTokenAdmin, senhaHash: string) {
    return assinaturasConferem(payload.versaoSessao, obterVersaoSessao(senhaHash));
}
