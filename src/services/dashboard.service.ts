import { prisma } from "../lib/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { obterPrazoPixManual, filtroDevolucaoPixPendente, filtroPixManualReembolsado, PRAZO_PIX_MANUAL_MS, selecionarPixManualAprovado } from "./pix.service.js";

export async function obterResumoDashboard() {
    const agora = Date.now();
    const revisarPagamento: Prisma.PedidoWhereInput = { OR: [
        { cobrancaMercadoPago: { is: null }, criadoEm: { lte: new Date(agora - PRAZO_PIX_MANUAL_MS) } },
        { cobrancaMercadoPago: { isNot: null }, criadoEm: { lte: new Date(agora - 86400000) } }
    ] };
    const precisaPosVenda: Prisma.PedidoWhereInput = { OR: [
        { solicitacoesPosVenda: { some: { status: { not: "encerrada" } } } },
        filtroDevolucaoPixPendente
    ] };
    const precisaPagamento: Prisma.PedidoWhereInput = { status: "pendente", NOT: precisaPosVenda };
    const prontoParaEnvio: Prisma.PedidoWhereInput = { status: "pago", cobrancaMercadoPago: { is: null }, NOT: precisaPosVenda };
    const precisaRastreio: Prisma.PedidoWhereInput = { ...prontoParaEnvio, AND: [
        { OR: [{ freteAmbiente: null }, { freteAmbiente: { not: "local" } }] },
        { OR: [{ transportadora: null }, { codigoRastreio: null }] }
    ] };
    const precisaEnvio: Prisma.PedidoWhereInput = { ...prontoParaEnvio, OR: [
        { freteAmbiente: "local" }, { transportadora: { not: null }, codigoRastreio: { not: null } }
    ] };
    const incluirClientePedido = {
        cobrancaMercadoPago: { select: { revisao: true } },
        solicitacoesPosVenda: { where: { status: { not: "encerrada" } }, select: { id: true, tipo: true, status: true }, take: 1 },
        pagamentos: selecionarPixManualAprovado,
        cliente: {
            select: { id: true, nome: true, telefone: true }
        }
    };
    const [
        totalProdutos,
        produtosComEstoqueBaixo,
        totalClientes,
        totalPedidos,
        pedidosPendentes,
        pedidosPagos,
        pedidosEnviados,
        pedidosEntregues,
        pedidosAguardandoPagamento,
        pedidosAguardandoRastreio,
        pedidosProntosParaEnvio,
        pedidosPosVenda,
        pedidosComAcaoTotal,
        faturamentoConfirmado,
        totalPagamentos,
        pagamentosAprovados,
        totalSolicitacoes,
        solicitacoesAbertas,
        pedidosRecentes,
        pedidosComAcao,
        produtosEstoqueBaixoLista
    ] = await Promise.all([
        prisma.produto.count(),
        prisma.produto.count({
            where: {
                estoque: {
                    lte: 5
                }
            }
        }),
        prisma.cliente.count(),
        prisma.pedido.count(),
        prisma.pedido.count({
            where: {
                status: "pendente"
            }
        }),
        prisma.pedido.count({
            where: {
                status: "pago"
            }
        }),
        prisma.pedido.count({
            where: {
                status: "enviado"
            }
        }),
        prisma.pedido.count({ where: { status: "entregue" } }),
        prisma.pedido.count({ where: precisaPagamento }),
        prisma.pedido.count({ where: precisaRastreio }),
        prisma.pedido.count({ where: precisaEnvio }),
        prisma.pedido.count({ where: precisaPosVenda }),
        prisma.pedido.count({ where: { OR: [precisaPosVenda, precisaPagamento, prontoParaEnvio] } }),
        prisma.pedido.aggregate({
            _sum: {
                total: true
            },
            where: {
                status: {
                    in: ["pago", "enviado", "entregue"]
                },
                pagamentos: { none: filtroPixManualReembolsado }
            }
        }),
        prisma.pagamento.count(),
        prisma.pagamento.count({
            where: {
                status: "aprovado"
            }
        }),
        prisma.solicitacaoProduto.count(),
        prisma.solicitacaoProduto.count({
            where: {
                status: {
                    in: ["recebida", "em_analise", "cotada"]
                }
            }
        }),
        prisma.pedido.findMany({
            take: 5,
            include: {
                cliente: {
                    select: {
                        id: true,
                        nome: true,
                        telefone: true
                    }
                }
            },
            orderBy: {
                criadoEm: "desc"
            }
        }),
        Promise.all([
            prisma.pedido.findMany({ take: 3, where: precisaPosVenda, include: incluirClientePedido, orderBy: { criadoEm: "asc" } }),
            prisma.pedido.findMany({ take: 2, where: { ...precisaPagamento, AND: revisarPagamento }, include: incluirClientePedido, orderBy: { criadoEm: "asc" } }),
            prisma.pedido.findMany({ take: 2, where: precisaRastreio, include: incluirClientePedido, orderBy: { criadoEm: "asc" } }),
            prisma.pedido.findMany({ take: 2, where: precisaEnvio, include: incluirClientePedido, orderBy: { criadoEm: "asc" } }),
            prisma.pedido.findMany({ take: 2, where: { ...precisaPagamento, AND: { NOT: revisarPagamento } }, include: incluirClientePedido, orderBy: { criadoEm: "asc" } })
        ]).then(grupos => [...new Map(grupos.flat().map(pedido => [pedido.id, pedido])).values()]),
        prisma.produto.findMany({
            take: 5,
            where: {
                estoque: {
                    lte: 5
                }
            },
            orderBy: [
                {
                    estoque: "asc"
                },
                {
                    nome: "asc"
                }
            ],
            select: {
                id: true,
                nome: true,
                preco: true,
                estoque: true,
                publicadoNaLoja: true
            }
        })
    ]);

    return {
        produtos: {
            total: totalProdutos,
            estoqueBaixo: produtosComEstoqueBaixo
        },
        clientes: {
            total: totalClientes
        },
        pedidos: {
            total: totalPedidos,
            pendentes: pedidosPendentes,
            pagos: pedidosPagos,
            enviados: pedidosEnviados,
            entregues: pedidosEntregues,
            acoes: {
                total: pedidosComAcaoTotal,
                pix: pedidosAguardandoPagamento,
                rastreio: pedidosAguardandoRastreio,
                envio: pedidosProntosParaEnvio,
                pos_venda: pedidosPosVenda
            },
            faturamentoConfirmado: Number(faturamentoConfirmado._sum.total ?? 0)
        },
        pagamentos: {
            total: totalPagamentos,
            aprovados: pagamentosAprovados
        },
        solicitacoes: {
            total: totalSolicitacoes,
            abertas: solicitacoesAbertas
        },
        pedidosRecentes: pedidosRecentes.map((pedido) => {
            return {
                id: pedido.id,
                cliente: {
                    id: pedido.cliente.id,
                    nome: pedido.cliente.nome,
                    telefone: pedido.cliente.telefone
                },
                total: Number(pedido.total),
                status: pedido.status,
                criadoEm: pedido.criadoEm.toISOString()
            };
        }),
        pedidosComAcao: pedidosComAcao.map((pedido) => {
            return {
                id: pedido.id,
                cliente: {
                    id: pedido.cliente.id,
                    nome: pedido.cliente.nome,
                    telefone: pedido.cliente.telefone
                },
                total: Number(pedido.total),
                status: pedido.status,
                pixPrazo: pedido.cobrancaMercadoPago ? null : obterPrazoPixManual(pedido, agora),
                pagamentoMercadoPagoIniciado: pedido.cobrancaMercadoPago !== null,
                pagamentoMercadoPagoEmRevisao: pedido.cobrancaMercadoPago?.revisao ?? false,
                posVendaPendente: pedido.solicitacoesPosVenda.length > 0,
                tipoPosVenda: pedido.solicitacoesPosVenda[0]?.tipo,
                statusPosVenda: pedido.solicitacoesPosVenda[0]?.status,
                devolucaoPixPendente: pedido.status === "cancelado" && pedido.cobrancaMercadoPago === null && pedido.pagamentos.length > 0,
                transportadora: pedido.transportadora,
                freteAmbiente: pedido.freteAmbiente,
                freteServicoId: pedido.freteServicoId,
                codigoRastreio: pedido.codigoRastreio,
                criadoEm: pedido.criadoEm.toISOString()
            };
        }),
        produtosEstoqueBaixo: produtosEstoqueBaixoLista.map((produto) => {
            return {
                id: produto.id,
                nome: produto.nome,
                preco: Number(produto.preco),
                estoque: produto.estoque,
                publicadoNaLoja: produto.publicadoNaLoja
            };
        })
    };
}
