import { prisma } from "../lib/prisma.js";
import { bloquearPedido } from "../utils/bloqueios.js";
import { resumirEmailPedido, selecaoEstadoEmailPedido } from "./email-pedido.service.js";
import { filtroPixManualReembolsado } from "./pix.service.js";

export class ErroPosVenda extends Error {
    constructor(message: string, public status = 400) { super(message); }
}

const tipos = new Set(["cancelamento", "devolucao", "problema"]);
function textoOpcional(valor: unknown, limite = 500) {
    if (valor === undefined || valor === null) return null;
    if (typeof valor !== "string" || valor.trim().length > limite)
        throw new ErroPosVenda("A mensagem deve ter no maximo " + limite + " caracteres.");
    return valor.trim() || null;
}

export async function confirmarRecebimento(pedidoId: number, clienteId: number) {
    return prisma.$transaction(async tx => {
        await bloquearPedido(tx, pedidoId);
        const pedido = await tx.pedido.findUnique({
            where: { id: pedidoId }, select: { clienteId: true, status: true }
        });
        if (!pedido || pedido.clienteId !== clienteId) throw new ErroPosVenda("Pedido não encontrado.", 404);
        if (pedido.status === "entregue") return { status: pedido.status };
        if (pedido.status !== "enviado") throw new ErroPosVenda("O pedido precisa estar enviado.", 409);
        if (await tx.pagamento.findFirst({ where: { pedidoId, status: "reembolsado" }, select: { id: true } }))
            throw new ErroPosVenda("Este pagamento já foi reembolsado.", 409);

        return tx.pedido.update({
            where: { id: pedidoId },
            data: {
                status: "entregue",
                emailsEtapa: { create: { etapa: "entregue" } },
                historico: { create: { status: "entregue", descricao: "Recebimento confirmado pelo cliente." } }
            },
            select: { status: true }
        });
    });
}

export async function solicitarPosVenda(pedidoId: number, clienteId: number, tipo: unknown, descricao: unknown) {
    if (typeof tipo !== "string" || !tipos.has(tipo)) throw new ErroPosVenda("Selecione cancelamento, devolucao ou problema com o produto.");
    const texto = textoOpcional(descricao);
    return prisma.$transaction(async tx => {
        await bloquearPedido(tx, pedidoId);
        const pedido = await tx.pedido.findUnique({ where: { id: pedidoId }, select: { clienteId: true, status: true } });
        if (!pedido || pedido.clienteId !== clienteId) throw new ErroPosVenda("Pedido nao encontrado.", 404);
        const aberta = await tx.solicitacaoPosVenda.findFirst({
            where: { pedidoId, status: { in: ["aberta", "em_atendimento"] } }, orderBy: { id: "desc" }
        });
        if (aberta) {
            if (aberta.tipo === tipo && aberta.descricao === texto) return { solicitacao: aberta, criadoAgora: false };
            throw new ErroPosVenda("Ja existe uma solicitacao em atendimento para este pedido.", 409);
        }
        if (tipo === "cancelamento" && pedido.status === "entregue") {
            throw new ErroPosVenda("Para um pedido já entregue, solicite a devolução.", 409);
        }
        if (tipo === "devolucao" && pedido.status !== "enviado" && pedido.status !== "entregue") {
            throw new ErroPosVenda("Para desistir antes do envio, solicite o cancelamento.", 409);
        }
        if (tipo === "devolucao" && await tx.pagamento.findFirst({
            where: { pedidoId, ...filtroPixManualReembolsado }, select: { id: true }
        })) {
            throw new ErroPosVenda("O Pix deste pedido já foi devolvido. Se precisar de ajuda, use Relatar um problema.", 409);
        }
        const solicitacao = await tx.solicitacaoPosVenda.create({
            data: { pedidoId, tipo, descricao: texto, emailRecebimento: { create: {} } }
        });
        return { solicitacao, criadoAgora: true };
    });
}

export async function listarPosVenda(pedidoId: number) {
    const pedido = await prisma.pedido.findUnique({ where: { id: pedidoId }, select: { id: true } });
    if (!pedido) throw new ErroPosVenda("Pedido nao encontrado.", 404);
    const solicitacoes = await prisma.solicitacaoPosVenda.findMany({
        where: { pedidoId }, orderBy: { id: "desc" },
        include: { emailRecebimento: { select: selecaoEstadoEmailPedido } }
    });
    return solicitacoes.map(({ emailRecebimento, ...solicitacao }) => ({
        ...solicitacao, emailRecebimento: emailRecebimento ? resumirEmailPedido(emailRecebimento) : null
    }));
}

// A conferência física é independente do encerramento do atendimento.
export async function conferirEstoqueDevolucao(pedidoId: number, itemId: number, quantidade: unknown) {
    if (typeof quantidade !== "number" || !Number.isSafeInteger(quantidade) || quantidade < 0)
        throw new ErroPosVenda("Informe uma quantidade inteira a partir de zero.");

    return prisma.$transaction(async tx => {
        await bloquearPedido(tx, pedidoId);
        const item = await tx.itemPedido.findFirst({
            where: { id: itemId, pedidoId },
            select: { quantidade: true, produtoId: true, quantidadeReposta: true, estoqueConferidoEm: true }
        });
        if (!item) throw new ErroPosVenda("Item não encontrado neste pedido.", 404);
        if (quantidade > item.quantidade) throw new ErroPosVenda("A quantidade supera o total comprado.");
        if (item.quantidadeReposta !== null) {
            if (item.quantidadeReposta !== quantidade)
                throw new ErroPosVenda("Item já conferido. Atualize os detalhes do pedido.", 409);
            return { quantidadeReposta: quantidade, estoqueConferidoEm: item.estoqueConferidoEm };
        }
        const elegivel = await tx.pedido.findFirst({
            where: {
                id: pedidoId, tipoEnvio: "nacional", status: { in: ["enviado", "entregue"] },
                solicitacoesPosVenda: { some: { tipo: { in: ["devolucao", "cancelamento"] } } },
                pagamentos: { some: { ...filtroPixManualReembolsado, mercadoPagoId: null } }
            },
            select: { id: true }
        });
        if (!elegivel) throw new ErroPosVenda("Confira a devolução e o reembolso do Pix antes de repor o estoque.", 409);
        if (quantidade > 0) {
            await tx.produto.update({
                where: { id: item.produtoId }, data: { estoque: { increment: quantidade } }
            });
        }
        return tx.itemPedido.update({
            where: { id: itemId },
            data: { quantidadeReposta: quantidade, estoqueConferidoEm: new Date() },
            select: { quantidadeReposta: true, estoqueConferidoEm: true }
        });
    });
}

export async function orientarPosVenda(pedidoId: number, solicitacaoId: number, valor: unknown) {
    const orientacao = textoOpcional(valor);
    if (!orientacao) throw new ErroPosVenda("Escreva uma orientação para o cliente.");
    const resultado = await prisma.solicitacaoPosVenda.updateMany({
        where: { id: solicitacaoId, pedidoId, status: "em_atendimento" },
        data: { orientacao }
    });
    if (!resultado.count) throw new ErroPosVenda("Confira se a solicitação está em atendimento.", 409);
    return { orientacao };
}

export async function atualizarPosVenda(pedidoId: number, solicitacaoId: number, status: unknown, resolucao: unknown) {
    if (status !== "em_atendimento" && status !== "encerrada") throw new ErroPosVenda("Estado de atendimento invalido.");
    const texto = textoOpcional(resolucao);
    if (status === "encerrada" && (!texto || texto.length < 10))
        throw new ErroPosVenda("Descreva em pelo menos 10 caracteres como a solicitacao foi atendida.");
    return prisma.$transaction(async tx => {
        await bloquearPedido(tx, pedidoId);
        const atual = await tx.solicitacaoPosVenda.findFirst({ where: { id: solicitacaoId, pedidoId } });
        if (!atual) throw new ErroPosVenda("Solicitacao nao encontrada.", 404);
        if (atual.status === "encerrada") throw new ErroPosVenda("Esta solicitacao ja foi encerrada.", 409);
        if (status === "em_atendimento" && atual.status !== "aberta") throw new ErroPosVenda("Solicitacao ja esta em atendimento.", 409);
        if (status === "encerrada") {
            const reembolso = await tx.reembolsoMercadoPago.findUnique({ where: { pedidoId } });
            if (reembolso?.solicitacaoId === solicitacaoId && !reembolso.confirmadoEm)
                throw new ErroPosVenda("Aguarde a confirmacao do reembolso pelo Mercado Pago antes de encerrar.", 409);
        }
        return tx.solicitacaoPosVenda.update({ where: { id: solicitacaoId }, data: { status, ...(status === "encerrada" ? { resolucao: texto } : {}) } });
    });
}
