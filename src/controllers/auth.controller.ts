import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env.js";
import { COOKIE_ADMIN, tokenCookieAdmin } from "../middlewares/auth.middleware.js";
import type { AdminAutenticado } from "../services/auth.service.js";
import { alterarSenhaAdmin as alterarSenhaAdminService, loginAdmin, removerSessaoAdmin } from "../services/auth.service.js";
import { obterResumoConfiguracaoSistema } from "../services/configuracao.service.js";
import { limparFalhasLogin, registrarFalhaLogin, verificarBloqueioLogin } from "../services/login-rate-limit.service.js";

type ResultadoBloqueio = ReturnType<typeof verificarBloqueioLogin>;

function opcoesCookieAdmin(): CookieOptions {
    return { httpOnly: true, secure: env.IS_PRODUCTION, sameSite: "strict", path: "/" };
}

function obterAdminAutenticado(res: Response) {
    return res.locals.adminAutenticado as AdminAutenticado | undefined;
}

function obterChaveTentativasLogin(req: Request, email: string) {
    const ip = req.ip || req.socket.remoteAddress || "ip-desconhecido";

    return `${ip}:${email}`;
}

function responderBloqueioLogin(res: Response, bloqueio: ResultadoBloqueio) {
    if (!bloqueio.bloqueado) {
        return undefined;
    }

    res.setHeader("Retry-After", String(bloqueio.segundosRestantes));

    return res.status(429).json({
        mensagem: "Muitas tentativas de login. Tente novamente mais tarde.",
        tentarNovamenteEm: bloqueio.tentarNovamenteEm.toISOString()
    });
}

async function autenticar(req: Request, res: Response, peloPainel: boolean) {
    const { email, senha } = req.body ?? {};

    if (typeof email !== "string" || email.trim() === "") {
        return res.status(400).json({
            mensagem: "Email deve ser informado"
        });
    }

    if (typeof senha !== "string" || senha.trim() === "") {
        return res.status(400).json({
            mensagem: "Senha deve ser informada"
        });
    }

    const emailNormalizado = email.trim().toLowerCase();
    const chaveTentativas = obterChaveTentativasLogin(req, emailNormalizado);
    const bloqueioAntesDoLogin = verificarBloqueioLogin(chaveTentativas);
    const respostaBloqueio = responderBloqueioLogin(res, bloqueioAntesDoLogin);

    if (respostaBloqueio) {
        return respostaBloqueio;
    }

    const resultado = await loginAdmin(emailNormalizado, senha, peloPainel);

    if (!resultado) {
        const bloqueioAposFalha = registrarFalhaLogin(chaveTentativas);
        const respostaBloqueioAposFalha = responderBloqueioLogin(res, bloqueioAposFalha);

        if (respostaBloqueioAposFalha) {
            return respostaBloqueioAposFalha;
        }

        return res.status(401).json({
            mensagem: "Email ou senha invalidos"
        });
    }

    limparFalhasLogin(chaveTentativas);

    if (peloPainel) {
        if (!("expiraEm" in resultado) || !resultado.expiraEm) {
            throw new Error("A sessão do painel foi criada sem data de expiração");
        }
        res.cookie(COOKIE_ADMIN, resultado.token, { ...opcoesCookieAdmin(), expires: resultado.expiraEm });
        return res.json({ admin: resultado.admin });
    }

    return res.json({ token: resultado.token, admin: resultado.admin });
}

export function autenticarAdmin(req: Request, res: Response) {
    return autenticar(req, res, false);
}

export function iniciarSessaoPainel(req: Request, res: Response) {
    return autenticar(req, res, true);
}

export async function encerrarSessaoPainel(req: Request, res: Response) {
    const token = tokenCookieAdmin(req);
    if (token) {
        await removerSessaoAdmin(token);
    }
    res.clearCookie(COOKIE_ADMIN, opcoesCookieAdmin());
    return res.json({ mensagem: "Sessão encerrada." });
}

export function obterSessaoAdmin(req: Request, res: Response) {
    const admin = obterAdminAutenticado(res);

    if (!admin) {
        return res.status(401).json({
            mensagem: "Token de admin invalido ou expirado"
        });
    }

    return res.json({
        admin
    });
}

export function obterConfiguracaoSistemaAdmin(req: Request, res: Response) {
    return res.json({
        configuracao: obterResumoConfiguracaoSistema()
    });
}

export async function alterarSenhaAdmin(req: Request, res: Response) {
    const { senhaAtual, novaSenha, confirmacaoSenha } = req.body;

    if (typeof senhaAtual !== "string" || senhaAtual.trim() === "") {
        return res.status(400).json({
            mensagem: "Senha atual deve ser informada"
        });
    }

    if (typeof novaSenha !== "string" || novaSenha.length < 10) {
        return res.status(400).json({
            mensagem: "Nova senha deve ter pelo menos 10 caracteres"
        });
    }

    if (typeof confirmacaoSenha !== "string" || confirmacaoSenha !== novaSenha) {
        return res.status(400).json({
            mensagem: "Confirmacao da senha nao confere"
        });
    }

    const admin = obterAdminAutenticado(res);

    if (!admin) {
        return res.status(401).json({
            mensagem: "Token de admin invalido ou expirado"
        });
    }

    const resultado = await alterarSenhaAdminService(admin.id, senhaAtual, novaSenha);

    if (!resultado.sucesso) {
        return res.status(resultado.mensagemErro === "Admin nao encontrado" ? 404 : 400).json({
            mensagem: resultado.mensagemErro
        });
    }

    if (tokenCookieAdmin(req)) {
        res.clearCookie(COOKIE_ADMIN, opcoesCookieAdmin());
    }
    return res.json({
        mensagem: "Senha atualizada com sucesso",
        admin: resultado.admin
    });
}
