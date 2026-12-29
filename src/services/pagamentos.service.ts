import type { MetodoPagamento, StatusPagamento } from "../../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import { bloquearPedido } from "../utils/bloqueios.js";
import { lerIdTransacaoPix } from "./pix.service.js";
import { resumirEmailPedido, selecaoEstadoEmailPedido } from "./email-pedido.service.js";

export type { MetodoPagamento } from "../../generated/prisma/client.js";

type PagamentoResposta = {
    id: number;
    pedidoId: number;
    valor: number;
    metodo: MetodoPagamento;
    status: StatusPagamento;
    criadoEm: string;
    pixEndToEndId?: string;
    pixDevolucaoId?: string;
    pixDevolucaoRegistradaEm?: string;
    origemMercadoPago?: true;
    emailDevolucao?: ReturnType<typeof resumirEmailPedido>;
};

type PagamentoBanco = {
    id: number;
    pedidoId: number;
    valor: unknown;
    metodo: MetodoPagamento;
    status: StatusPagamento;
    criadoEm: Date;
    pixEndToEndId: string | null;
    pixDevolucaoId: string | null;
    pixDevolucaoRegistradaEm: Date | null;
    mercadoPagoId: string | null;
    emailDevolucao?: Parameters<typeof resumirEmailPedido>[0] | null;
};

type ResultadoCriacaoPagamento = {
    pagamento?: PagamentoResposta;
    mensagemErro?: string;
    statusHttp?: 400 | 404 | 409;
};

function formatarPagamento(pagamento: PagamentoBanco): PagamentoResposta {
    return {
        id: pagamento.id,
        pedidoId: pagamento.pedidoId,
        valor: Number(pagamento.valor),
        metodo: pagamento.metodo,
        status: pagamento.status,
        criadoEm: pagamento.criadoEm.toISOString(),
        ...(pagamento.mercadoPagoId ? { origemMercadoPago: true } : {}),
        ...(pagamento.emailDevolucao ? { emailDevolucao: resumirEmailPedido(pagamento.emailDevolucao) } : {}),
        ...(pagamento.pixEndToEndId ? { pixEndToEndId: pagamento.pixEndToEndId } : {}),
        ...(pagamento.pixDevolucaoId && pagamento.pixDevolucaoRegistradaEm ? {
            pixDevolucaoId: pagamento.pixDevolucaoId,
            pixDevolucaoRegistradaEm: pagamento.pixDevolucaoRegistradaEm.toISOString()
        } : {})
    };
}

export async function obterTodosPagamentos() {
    const pagamentos = await prisma.pagamento.findMany({
        orderBy: {
            id: "asc"
        }
    });

    return pagamentos.map(formatarPagamento);
}

export async function obterPagamentoPorId(id: number) {
    const pagamento = await prisma.pagamento.findUnique({
        where: {
            id
        }
    });

    if (!pagamento) {
        return undefined;
    }

    return formatarPagamento(pagamento);
}

export async function obterPagamentosPorPedidoId(pedidoId: number) {
    const pagamentos = await prisma.pagamento.findMany({
        where: {
            pedidoId
        },
        include: { emailDevolucao: { select: selecaoEstadoEmailPedido } },
        orderBy: {
            id: "asc"
        }
    });

    return pagamentos.map(formatarPagamento);
}

export async function criarPagamento(
    pedidoId: number,
    metodo: MetodoPagamento,
    idTransacaoPix: unknown
): Promise<ResultadoCriacaoPagamento> {
    if (metodo !== "pix") return { mensagemErro: "Novos pagamentos aceitam somente Pix" };

    const pixEndToEndId = lerIdTransacaoPix(idTransacaoPix);
    if (!pixEndToEndId) {
        return { mensagemErro: "Informe o ID da transação Pix (EndToEndId) de 32 caracteres, conforme aparece no seu banco." };
    }

    return await prisma.$transaction(async (tx) => {
        await bloquearPedido(tx, pedidoId);
        const pedido = await tx.pedido.findUnique({
            where: {
                id: pedidoId
            }
        });

        if (!pedido) {
            return {
                mensagemErro: "Pedido nao encontrado",
                statusHttp: 404
            };
        }

        if (pedido.status === "cancelado") {
            return {
                mensagemErro: "Pedido cancelado nao pode receber pagamento"
            };
        }

        if (pedido.status === "pago" || (pedido.status === "enviado" || pedido.status === "entregue")) {
            return {
                mensagemErro: "Pedido ja foi pago"
            };
        }

        if (await tx.cobrancaMercadoPago.findUnique({ where: { pedidoId } })) {
            return { mensagemErro: "Este pedido usa Mercado Pago. Consulte o pagamento pelo acompanhamento; nao confirme como Pix manual." };
        }

        const pagamentoExistente = await tx.pagamento.findFirst({
            where: { pedidoId, status: "aprovado" }
        });
        if (pagamentoExistente) {
            return { mensagemErro: "Pedido ja possui pagamento aprovado. Confira os detalhes antes de continuar" };
        }

        const [novoPagamento] = await tx.pagamento.createManyAndReturn({
            data: {
                pedidoId,
                valor: Number(pedido.total),
                metodo,
                pixEndToEndId
            },
            skipDuplicates: true
        });
        if (!novoPagamento) {
            return {
                mensagemErro: "Essa transação Pix já foi registrada. Confira o ID no extrato antes de confirmar.",
                statusHttp: 409
            };
        }

        await tx.pedido.update({
            where: {
                id: pedidoId
            },
            data: {
                status: "pago",
                emailsEtapa: { create: { etapa: "pago" } }
            }
        });

        await tx.historicoPedido.create({
            data: {
                pedidoId,
                status: "pago",
                descricao: "Recebimento de pagamento via " + metodo + " confirmado manualmente pelo admin."
            }
        });

        return {
            pagamento: formatarPagamento(novoPagamento)
        };
    });
}
