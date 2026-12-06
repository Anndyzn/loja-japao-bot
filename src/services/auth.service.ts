import { createHash, randomBytes } from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { gerarHashSenha, senhaConfere } from "../utils/senhas.js";
import { DURACAO_SESSAO_ADMIN_SEGUNDOS, gerarTokenAdmin, validarTokenAdmin, versaoSessaoAdminConfere } from "../utils/tokens.js";

const camposAdmin = { id: true, nome: true, email: true } as const;

export type AdminAutenticado = { id: number; nome: string; email: string };

function hashTokenSessao(token: string) {
    return createHash("sha256").update(token).digest("hex");
}

async function criarSessaoAdmin(credencial: { id: number; senhaHash: string }) {
    const token = randomBytes(32).toString("hex");
    const expiraEm = new Date(Date.now() + DURACAO_SESSAO_ADMIN_SEGUNDOS * 1000);
    const gravouSessao = await prisma.$transaction(async (tx) => {
        // A troca de senha usa a mesma linha para impedir sessões emitidas com a senha antiga.
        await tx.$queryRaw`SELECT "id" FROM "Admin" WHERE "id" = ${credencial.id} FOR UPDATE`;
        const atual = await tx.admin.findUnique({
            where: { id: credencial.id },
            select: { senhaHash: true }
        });
        if (atual?.senhaHash !== credencial.senhaHash) {
            return false;
        }

        await tx.sessaoAdmin.deleteMany({
            where: { adminId: credencial.id, expiraEm: { lte: new Date() } }
        });
        await tx.sessaoAdmin.create({
            data: { adminId: credencial.id, tokenHash: hashTokenSessao(token), expiraEm }
        });
        return true;
    });
    return gravouSessao ? { token, expiraEm } : undefined;
}

export async function loginAdmin(email: string, senha: string, peloPainel = false) {
    const credencial = await prisma.admin.findUnique({
        where: { email },
        select: { ...camposAdmin, senhaHash: true }
    });
    if (!credencial || !senhaConfere(senha, credencial.senhaHash)) {
        return undefined;
    }

    const { id, nome, email: emailAdmin } = credencial;
    const admin = { id, nome, email: emailAdmin };
    const sessao = peloPainel ? await criarSessaoAdmin(credencial) : { token: gerarTokenAdmin(credencial) };
    return sessao ? { ...sessao, admin } : undefined;
}

export async function obterAdminDaSessao(token: string) {
    const sessao = await prisma.sessaoAdmin.findUnique({
        where: { tokenHash: hashTokenSessao(token), expiraEm: { gt: new Date() } },
        select: { admin: { select: camposAdmin } }
    });
    return sessao?.admin;
}

export async function removerSessaoAdmin(token: string) {
    await prisma.sessaoAdmin.deleteMany({ where: { tokenHash: hashTokenSessao(token) } });
}

export async function obterAdminDoToken(token: string) {
    const payload = validarTokenAdmin(token);
    if (!payload) {
        return undefined;
    }

    const credencial = await prisma.admin.findUnique({
        where: { id: payload.adminId },
        select: { ...camposAdmin, senhaHash: true }
    });
    if (!credencial || !versaoSessaoAdminConfere(payload, credencial.senhaHash)) {
        return undefined;
    }

    const { id, nome, email } = credencial;
    return { id, nome, email };
}

export async function alterarSenhaAdmin(adminId: number, senhaAtual: string, novaSenha: string) {
    const admin = await prisma.admin.findUnique({
        where: {
            id: adminId
        }
    });

    if (!admin) {
        return {
            sucesso: false as const,
            mensagemErro: "Admin nao encontrado"
        };
    }

    if (!senhaConfere(senhaAtual, admin.senhaHash)) {
        return {
            sucesso: false as const,
            mensagemErro: "Senha atual invalida"
        };
    }

    const senhaHash = gerarHashSenha(novaSenha);
    const alterouSenha = await prisma.$transaction(async (tx) => {
        const atualizacao = await tx.admin.updateMany({
            where: { id: adminId, senhaHash: admin.senhaHash },
            data: { senhaHash }
        });
        if (atualizacao.count !== 1) {
            return false;
        }

        await tx.sessaoAdmin.deleteMany({ where: { adminId } });
        return true;
    });

    if (!alterouSenha) {
        return {
            sucesso: false as const,
            mensagemErro: "Senha atual invalida"
        };
    }

    return {
        sucesso: true as const,
        admin: {
            id: admin.id,
            nome: admin.nome,
            email: admin.email
        }
    };
}
