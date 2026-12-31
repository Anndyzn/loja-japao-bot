import { prisma } from "../lib/prisma.js";
import { bloquearPedido } from "../utils/bloqueios.js";
import { lerIdTransacaoPix } from "./pix.service.js";

export class ErroDevolucaoPix extends Error {
    constructor(mensagem: string, public status: 400 | 404 | 409) {
        super(mensagem);
    }
}

export async function registrarDevolucaoPix(
    pedidoId: number,
    dados: { pixEndToEndId?: unknown; pixDevolucaoId?: unknown; valor?: unknown }
) {
    const pixEndToEndId = lerIdTransacaoPix(dados.pixEndToEndId);
    if (!pixEndToEndId) throw new ErroDevolucaoPix("Informe o ID do Pix original (EndToEndId).", 400);

    const pixDevolucaoId = typeof dados.pixDevolucaoId === "string" ? dados.pixDevolucaoId.trim() : "";
    if (!/^D[0-9]{20}[A-Za-z0-9]{11}$/.test(pixDevolucaoId)) {
        throw new ErroDevolucaoPix("Informe o ID da devolução (RtrId) de 32 caracteres.", 400);
    }
    const valor = typeof dados.valor === "string" ? dados.valor.trim().replace(",", ".") : "";
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(valor) || Number(valor) <= 0) {
        throw new ErroDevolucaoPix("Informe o valor total devolvido, com até duas casas decimais.", 400);
    }

    try {
        return await prisma.$transaction(async tx => {
            await bloquearPedido(tx, pedidoId);
            const pedido = await tx.pedido.findUnique({
                where: { id: pedidoId },
                select: {
                    status: true,
                    pagamentos: true,
                    cobrancaMercadoPago: { select: { pedidoId: true } },
                    solicitacoesPosVenda: {
                        where: { tipo: { in: ["devolucao", "cancelamento"] } },
                        select: { tipo: true, status: true }
                    }
                }
            });
            if (!pedido) throw new ErroDevolucaoPix("Pedido não encontrado.", 404);
            const [pagamento] = pedido.pagamentos;
            // Um cancelamento encerrado antes do envio não autoriza um novo reembolso.
            const devolucaoAposEnvio = (pedido.status === "enviado" || pedido.status === "entregue") &&
                pedido.solicitacoesPosVenda.some(item => item.tipo === "devolucao" ||
                    item.status !== "encerrada" || pagamento?.status === "reembolsado");
            if (pedido.status !== "cancelado" && !devolucaoAposEnvio) {
                throw new ErroDevolucaoPix("Após o envio, é preciso uma solicitação de devolução ou um cancelamento em aberto. Antes do envio, cancele o pedido primeiro.", 409);
            }
            if (devolucaoAposEnvio && !pagamento) {
                throw new ErroDevolucaoPix("Confira o pagamento original antes de registrar a devolução deste pedido enviado.", 409);
            }
            if (pedido.cobrancaMercadoPago || pedido.pagamentos.length > 1 ||
                (pagamento && (pagamento.metodo !== "pix" || pagamento.mercadoPagoId))) {
                throw new ErroDevolucaoPix("O pedido não se enquadra na devolução de Pix manual.", 409);
            }
            if (pagamento) {
                const mesmoPix = pagamento.pixEndToEndId === pixEndToEndId;
                if (pagamento.status === "reembolsado" && mesmoPix &&
                    pagamento.pixDevolucaoId === pixDevolucaoId && pagamento.valor.equals(valor)) {
                    return { jaRegistrada: true };
                }
                if (pagamento.status !== "aprovado") {
                    throw new ErroDevolucaoPix("O pedido já tem uma devolução registrada ou um pagamento em revisão.", 409);
                }
                if (pagamento.pixEndToEndId && !mesmoPix) {
                    throw new ErroDevolucaoPix("O ID informado é diferente do Pix registrado neste pedido.", 409);
                }
                if (!pagamento.valor.equals(valor)) {
                    throw new ErroDevolucaoPix("O valor devolvido deve ser igual ao valor do Pix registrado.", 409);
                }
            }

            const devolucao = { pixEndToEndId, pixDevolucaoId, pixDevolucaoRegistradaEm: new Date(), status: "reembolsado" as const,
                emailDevolucao: { create: {} } };
            if (pagamento) {
                await tx.pagamento.update({ where: { id: pagamento.id }, data: devolucao });
            } else {
                await tx.pagamento.create({ data: { ...devolucao, pedidoId, valor, metodo: "pix" } });
            }
            await tx.historicoPedido.create({
                data: {
                    pedidoId,
                    status: pedido.status,
                    descricao: pagamento ? "Devolução integral do Pix confirmada pela loja." :
                        "Pix sem registro anterior. Devolução integral confirmada pela loja."
                }
            });
            return { jaRegistrada: false };
        });
    } catch (erro) {
        if (typeof erro === "object" && erro !== null && "code" in erro && erro.code === "P2002") {
            throw new ErroDevolucaoPix("O ID do Pix ou o ID da devolução já foi usado em outro pedido.", 409);
        }
        throw erro;
    }
}
