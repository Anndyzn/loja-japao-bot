import { prisma } from "../lib/prisma.js";
import { PRAZO_PIX_MANUAL_MS } from "./pix.service.js";

export async function obterResumoDashboard() {
    const limiteRevisaoPagamento = new Date(Date.now() - PRAZO_PIX_MANUAL_MS);
    const incluirClientePedido = {
        cobrancaMercadoPago: { select: { revisao: true } },
        solicitacoesPosVenda: { where: { status: { not: "encerrada" } }, select: { id: true }, take: 1 },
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
        prisma.pedido.count({
            where: {
                status: "pago",
                cobrancaMercadoPago: { is: null },
                OR: [
                    {
                        transportadora: null
                    },
                    {
                        codigoRastreio: null
                    }
                ]
            }
        }),
        prisma.pedido.count({
            where: {
                status: "pago",
                cobrancaMercadoPago: { is: null },
                transportadora: {
                    not: null
                },
                codigoRastreio: {
                    not: null
                }
            }
        }),
        prisma.pedido.count({ where: { solicitacoesPosVenda: { some: { status: { not: "encerrada" } } } } }),
        prisma.pedido.count({ where: { OR: [
            { solicitacoesPosVenda: { some: { status: { not: "encerrada" } } } },
            { status: "pendente" },
            { status: "pago", cobrancaMercadoPago: { is: null } }
        ] } }),
        prisma.pedido.aggregate({
            _sum: {
                total: true
            },
            where: {
                status: {
                    in: ["pago", "enviado"]
                }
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
            prisma.pedido.findMany({ take: 3, where: { solicitacoesPosVenda: { some: { status: { not: "encerrada" } } } }, include: incluirClientePedido, orderBy: { criadoEm: "asc" } }),
            prisma.pedido.findMany({ take: 2, where: { status: "pendente", criadoEm: { lte: limiteRevisaoPagamento } }, include: incluirClientePedido, orderBy: { criadoEm: "asc" } }),
            prisma.pedido.findMany({ take: 2, where: { status: "pago", cobrancaMercadoPago: { is: null }, OR: [{ transportadora: null }, { codigoRastreio: null }] }, include: incluirClientePedido, orderBy: { criadoEm: "asc" } }),
            prisma.pedido.findMany({ take: 2, where: { status: "pago", cobrancaMercadoPago: { is: null }, transportadora: { not: null }, codigoRastreio: { not: null } }, include: incluirClientePedido, orderBy: { criadoEm: "asc" } }),
            prisma.pedido.findMany({ take: 2, where: { status: "pendente", criadoEm: { gt: limiteRevisaoPagamento } }, include: incluirClientePedido, orderBy: { criadoEm: "asc" } })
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
            acoes: {
                total: pedidosComAcaoTotal,
                pix: pedidosPendentes,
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
                pagamentoMercadoPagoIniciado: pedido.cobrancaMercadoPago !== null,
                pagamentoMercadoPagoEmRevisao: pedido.cobrancaMercadoPago?.revisao ?? false,
                posVendaPendente: pedido.solicitacoesPosVenda.length > 0,
                transportadora: pedido.transportadora,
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
