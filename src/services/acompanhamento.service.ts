import { env } from "../config/env.js";
import { resumoMercadoPago } from "./mercado-pago.service.js";
import type { StatusPedido } from "../../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import { obterDadosPixManual } from "./pix.service.js";

function obterMensagemAcompanhamento(status: StatusPedido) {
    if (status === "pendente") {
        return "Pedido recebido. Aguardando pagamento.";
    }

    if (status === "pago") {
        return "Pagamento aprovado. Pedido em preparacao.";
    }

    if (status === "enviado") {
        return "Pedido enviado.";
    }

    if (status === "entregue") return "Entrega confirmada.";
    return "Pedido cancelado.";
}

function filtrarHistoricoDuplicado<T extends { descricao: string }>(historico: T[]) {
    const descricoes = new Set<string>();

    return historico.filter((item) => {
        if (descricoes.has(item.descricao)) {
            return false;
        }

        descricoes.add(item.descricao);
        return true;
    });
}

export async function obterAcompanhamentoPedido(pedidoId: number, clienteAutenticadoId: number) {
    const pedido = await prisma.pedido.findUnique({
        where: {
            id: pedidoId
        },
        include: {
            cliente: true,
            itens: {
                orderBy: {
                    id: "asc"
                }
            },
            pagamentos: {
                orderBy: {
                    id: "asc"
                }
            },
            historico: {
                orderBy: {
                    criadoEm: "asc"
                }
            },
            solicitacoesPosVenda: { orderBy: { id: "desc" }, take: 3 }
        }
    });

    if (!pedido || pedido.clienteId !== clienteAutenticadoId) {
        return {
            mensagemErro: "Pedido nao encontrado",
            statusHttp: 404
        };
    }

    const pagamentoAprovado = pedido.pagamentos.find((pagamento) => pagamento.status === "aprovado" || pagamento.status === "reembolsado");
    const mercadoPago = await resumoMercadoPago(pedido.id);
    const envioPausadoPorCancelamento = pedido.solicitacoesPosVenda.some(item => item.tipo === "cancelamento" && item.status !== "encerrada");
    const devolucaoPixPendente = pedido.status === "cancelado" && !mercadoPago.iniciada &&
        pagamentoAprovado?.status === "aprovado" && pagamentoAprovado.metodo === "pix" && !pagamentoAprovado.mercadoPagoId;
    const mensagemReembolso = pagamentoAprovado?.pixDevolucaoId
        ? (pedido.status === "cancelado" ? "Pedido cancelado. Pix devolvido." : "Pix devolvido.")
        : pagamentoAprovado?.status === "reembolsado" ? "Pedido cancelado. Pagamento de teste reembolsado." : null;
    const acompanhamento = {
        mercadoPago,
        pedidoId: pedido.id,
        status: pedido.status,
        mensagem: mensagemReembolso ?? (devolucaoPixPendente ? "Pedido cancelado. Devolução do Pix pendente." : mercadoPago.revisao
            ? "Pagamento em revisao. Fale com a loja antes de continuar." : pedido.freteAmbiente === "local" && pedido.status === "enviado"
                ? (pedido.freteServicoId === "retirada" ? "Pedido pronto para retirada." : "Seu pedido saiu para entrega.")
                : obterMensagemAcompanhamento(pedido.status)),
        devolucaoPixPendente,
        ...obterDadosPixManual(pagamentoAprovado || mercadoPago.iniciada ? undefined : { ...pedido, envioPausadoPorCancelamento }),
        rastreio: (pedido.status === "enviado" || pedido.status === "entregue") && pedido.transportadora && pedido.codigoRastreio
            ? { transportadora: pedido.transportadora, codigo: pedido.codigoRastreio }
            : null,
        cliente: {
            id: pedido.cliente.id,
            nome: pedido.cliente.nome
        },
        pagamento: pagamentoAprovado
            ? {
                status: pagamentoAprovado.status,
                metodo: pagamentoAprovado.metodo,
                valor: Number(pagamentoAprovado.valor),
                criadoEm: pagamentoAprovado.criadoEm.toISOString()
            }
            : {
                status: mercadoPago.revisao ? "em_revisao" : "pendente",
                metodo: null,
                valor: Number(pedido.total),
                criadoEm: null
            },
        itens: pedido.itens.map((item) => {
            return {
                produtoId: item.produtoId,
                nomeProduto: item.nomeProduto,
                quantidade: item.quantidade,
                precoUnitario: Number(item.precoUnitario),
                subtotal: Number(item.subtotal)
            };
        }),
        historico: filtrarHistoricoDuplicado(pedido.historico).map((item) => {
            return {
                status: item.status,
                descricao: item.descricao,
                criadoEm: item.criadoEm.toISOString()
            };
        }),
        solicitacoesPosVenda: pedido.solicitacoesPosVenda.map(item => ({
            id: item.id, tipo: item.tipo, descricao: item.descricao, status: item.status,
            orientacao: item.status === "em_atendimento" ? item.orientacao : null,
            resolucao: item.resolucao, criadoEm: item.criadoEm.toISOString()
        })),
        total: Number(pedido.total),
        subtotalProdutos: Number(pedido.subtotalProdutos),
        freteValor: Number(pedido.freteValor),
        ...(pedido.freteAmbiente === "local" ? { freteServicoId: pedido.freteServicoId, whatsappLoja: env.LOJA_WHATSAPP } : {}),
        freteServico: pedido.freteServico,
        freteTransportadora: pedido.freteTransportadora,
        fretePrazoDias: pedido.fretePrazoDias,
        freteAmbiente: pedido.freteAmbiente,
        tipoEnvio: pedido.tipoEnvio,
        clienteCienteTaxasImportacao: pedido.clienteCienteTaxasImportacao,
        criadoEm: pedido.criadoEm.toISOString()
    };

    if (pedido.observacao !== null) {
        return {
            acompanhamento: {
                ...acompanhamento,
                observacao: pedido.observacao
            }
        };
    }

    return {
        acompanhamento
    };
}
