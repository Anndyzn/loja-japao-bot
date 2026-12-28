import { randomUUID } from "node:crypto";
import { prisma } from "../lib/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { bloquearPedido } from "../utils/bloqueios.js";
import { env } from "../config/env.js";
import { ErroMercadoPago, configuracaoMp, centavos, moedaMp, requisitarMp, solicitarCancelamentoOrderMp, solicitarReembolsoTotalOrderMp, reembolsoTotalConfirmado, validarOrder, validarUrlCheckout, avaliarOrder } from "./mercado-pago-api.js";
import { atualizarStatusPedidoPorId } from "./pedidos.service.js";

export async function resumoMercadoPago(pedidoId: number) {
    const [tentativa, encerradas] = await Promise.all([
        prisma.cobrancaMercadoPago.findUnique({ where: { pedidoId } }),
        prisma.cobrancaMercadoPagoEncerrada.count({ where: { pedidoId } })
    ]);
    return {
        disponivel: !!env.MERCADO_PAGO, teste: true, iniciada: !!tentativa,
        linkCriado: !!(tentativa?.orderId && tentativa.checkoutUrl),
        status: tentativa?.status ?? null, revisao: tentativa?.revisao ?? false,
        podeTentarNovamente: encerradas < 2
    };
}
// Consulta sob demanda para o admin. Exibe apenas estados e valores, sem dados do cartao.
export async function listarTentativasMp(pedidoId: number) {
    configuracaoMp();
    const [ativa, encerradas] = await Promise.all([
        prisma.cobrancaMercadoPago.findUnique({ where: { pedidoId } }),
        prisma.cobrancaMercadoPagoEncerrada.findMany({ where: { pedidoId }, orderBy: { criadoEm: "asc" } })
    ]);
    if (!ativa) throw new ErroMercadoPago("Nenhuma cobranca do Mercado Pago neste pedido.", 404);
    const tentativas = [...encerradas, ativa];
    const resultado = [];
    for (const [indice, tentativa] of tentativas.entries()) {
        if (!tentativa.orderId) {
            resultado.push({ numero: indice + 1, atual: indice === tentativas.length - 1,
                status: tentativa.status, statusDetalhe: null, totalPago: null, transacoes: [], linkPendente: true });
            continue;
        }
        const order = await requisitarMp("/" + tentativa.orderId);
        validarOrder(order, tentativa.chave, tentativa.total, tentativa.vendedorId, tentativa.orderId);
        if (order.transactions?.payments !== undefined && !Array.isArray(order.transactions.payments))
            throw new ErroMercadoPago("Resposta de pagamentos invalida do Mercado Pago.", 502);
        resultado.push({
            numero: indice + 1, atual: indice === tentativas.length - 1,
            orderId: tentativa.orderId, status: order.status, statusDetalhe: order.status_detail ?? null,
            totalPago: order.total_paid_amount === undefined ? null : centavos(order.total_paid_amount) / 100,
            transacoes: (order.transactions?.payments ?? []).map(p => ({
                status: p.status, statusDetalhe: p.status_detail,
                valorPago: p.paid_amount === undefined ? null : centavos(p.paid_amount) / 100
            })), linkPendente: false
        });
    }
    return { revisao: ativa.revisao, tentativas: resultado };
}
export async function cancelarPedidoNaoPagoMp(pedidoId: number) {
    configuracaoMp();
    const pedido = await prisma.pedido.findUnique({ where: { id: pedidoId }, include: { pagamentos: true } });
    const ativa = await prisma.cobrancaMercadoPago.findUnique({ where: { pedidoId } });
    if (!pedido || !ativa) throw new ErroMercadoPago("Pedido Mercado Pago nao encontrado.", 404);
    if (pedido.status !== "pendente" || pedido.pagamentos.length || ativa.revisao)
        throw new ErroMercadoPago("Pedido pago ou em revisao nao pode ser cancelado por este fluxo.", 409);
    const diagnostico = await listarTentativasMp(pedidoId);
    if (diagnostico.tentativas.some(t => t.linkPendente || t.totalPago !== 0 ||
        (t.atual ? !["created", "action_required", "failed", "canceled"].includes(t.status) :
            !["failed", "canceled"].includes(t.status)) ||
        t.transacoes.some(p => p.status === "processed" || (p.valorPago !== null && p.valorPago > 0))))
        throw new ErroMercadoPago("Ha cobranca em andamento ou valor pago. Confira as tentativas antes de cancelar.", 409);
    const atual = diagnostico.tentativas.at(-1)!;
    if (["created", "action_required"].includes(atual.status))
        await solicitarCancelamentoOrderMp(ativa.orderId!);
    // Nao confiar apenas na resposta do cancelamento: consultar a order novamente.
    const verificacao = await requisitarMp("/" + ativa.orderId);
    validarOrder(verificacao, ativa.chave, ativa.total, ativa.vendedorId, ativa.orderId);
    if (!["canceled", "failed"].includes(verificacao.status) || centavos(verificacao.total_paid_amount ?? "0.00") !== 0 ||
        avaliarOrder(verificacao).revisao)
        throw new ErroMercadoPago("Mercado Pago nao confirmou uma cobranca sem pagamento. Pedido preservado.", 409);
    await consultarPagamentoMp(pedidoId);
    const resultado = await atualizarStatusPedidoPorId(pedidoId, "cancelado", true);
    if (resultado.mensagemErro) throw new ErroMercadoPago(resultado.mensagemErro, 409);
    return { mensagem: "Pedido cancelado apos confirmar ausencia de pagamento no Mercado Pago.", pedido: resultado.pedido };
}
// Somente sandbox: um reembolso total exige uma solicitacao aberta e pedido ainda nao enviado.
// A chave fica persistida antes do POST para permitir repetir a mesma operacao apos timeout.
export async function reembolsarPedidoTesteMp(pedidoId: number, solicitacaoId: number) {
    configuracaoMp();
    const preparado = await prisma.$transaction(async tx => {
        await bloquearPedido(tx, pedidoId);
        const pedido = await tx.pedido.findUnique({ where: { id: pedidoId }, include: { pagamentos: true } });
        const tentativa = await tx.cobrancaMercadoPago.findUnique({ where: { pedidoId } });
        const solicitacao = await tx.solicitacaoPosVenda.findFirst({ where: { id: solicitacaoId, pedidoId } });
        if (!pedido || !tentativa?.orderId || !solicitacao) throw new ErroMercadoPago("Pedido ou solicitacao nao encontrado.", 404);
        if (pedido.status !== "pago" || solicitacao.status === "encerrada" || solicitacao.tipo !== "cancelamento" || tentativa.revisao)
            throw new ErroMercadoPago("Reembolso indisponivel: confira o pedido e a cobranca.", 409);
        const pagamento = pedido.pagamentos.find(p => p.mercadoPagoId && p.status === "aprovado");
        if (pedido.pagamentos.length !== 1 || !pagamento?.mercadoPagoId || centavos(pagamento.valor) !== centavos(pedido.total))
            throw new ErroMercadoPago("O pagamento precisa ser conferido antes do reembolso.", 409);
        const anterior = await tx.reembolsoMercadoPago.findUnique({ where: { pedidoId } });
        if (anterior && (anterior.orderId !== tentativa.orderId || anterior.solicitacaoId !== solicitacaoId))
            throw new ErroMercadoPago("Ja existe outro reembolso registrado neste pedido.", 409);
        if (!anterior) {
            // Consultar antes de criar o registro: uma cobranca ja em revisao nao pode
            // deixar a solicitacao presa como se um reembolso tivesse sido enviado.
            const order = await requisitarMp("/" + tentativa.orderId);
            validarOrder(order, tentativa.chave, pedido.total, tentativa.vendedorId, tentativa.orderId);
            if (order.status !== "processed" || avaliarOrder(order).revisao ||
                avaliarOrder(order).pagamentoId !== pagamento.mercadoPagoId)
                throw new ErroMercadoPago("Cobranca em revisao ou reembolso ja iniciado. Confira no Mercado Pago; nenhum reembolso foi enviado.", 409);
        }
        const registro = anterior ?? await tx.reembolsoMercadoPago.create({ data: {
            pedidoId, solicitacaoId, chave: randomUUID(), orderId: tentativa.orderId
        } });
        return { registro, tentativa, total: pedido.total, pagamentoId: pagamento.mercadoPagoId };
    });
    const { registro, tentativa, total, pagamentoId } = preparado;
    const consultar = async () => {
        const order = await requisitarMp("/" + registro.orderId);
        validarOrder(order, tentativa.chave, total, tentativa.vendedorId, registro.orderId);
        return order;
    };
    const antes = await consultar();
    if (!reembolsoTotalConfirmado(antes, total, pagamentoId)) {
        if (antes.status !== "processed" || avaliarOrder(antes).revisao ||
            avaliarOrder(antes).pagamentoId !== pagamentoId)
            throw new ErroMercadoPago("Cobranca em revisao ou reembolso parcial. Confira no Mercado Pago; nenhum novo reembolso foi enviado.", 409);
        await solicitarReembolsoTotalOrderMp(registro.orderId, registro.chave);
    }
    const resultado = await consultarPagamentoMp(pedidoId);
    if (resultado.status !== "cancelado")
        return { mensagem: "Reembolso solicitado. Aguarde a confirmacao do Mercado Pago antes de encerrar o atendimento.", confirmado: false };
    return { mensagem: "Reembolso de TESTE confirmado pelo Mercado Pago. Nao enviar mercadoria real.", confirmado: true };
}

async function concluirReembolsoTotalMp(tx: Prisma.TransactionClient, pedidoId: number, order: import("./mercado-pago-api.js").OrderMp,
    reembolso: { pedidoId: number; solicitacaoId: number; confirmadoEm: Date | null },
    pedido: { status: "pendente" | "pago" | "enviado" | "entregue" | "cancelado"; tipoEnvio: "nacional" | "internacional_direto"; total: Prisma.Decimal }, pagamentoId: string) {
    if (reembolso.confirmadoEm) return;
    if (pedido.status !== "pago") throw new ErroMercadoPago("Reembolso confirmado, mas o pedido precisa de revisao manual.", 409);
    if (!reembolsoTotalConfirmado(order, pedido.total, pagamentoId))
        throw new ErroMercadoPago("Reembolso ainda nao confirmado pelo Mercado Pago.", 409);
    if (pedido.tipoEnvio === "nacional") {
        const itens = await tx.itemPedido.findMany({ where: { pedidoId }, orderBy: { produtoId: "asc" } });
        for (const item of itens) await tx.produto.update({ where: { id: item.produtoId }, data: { estoque: { increment: item.quantidade } } });
    }
    await tx.pagamento.updateMany({ where: { pedidoId, mercadoPagoId: pagamentoId }, data: { status: "reembolsado" } });
    await tx.pedido.update({ where: { id: pedidoId }, data: { status: "cancelado" } });
    await tx.cobrancaMercadoPago.update({ where: { pedidoId }, data: { status: "refunded", revisao: false, atualizadaRemotoEm: new Date(order.last_updated_date) } });
    await tx.reembolsoMercadoPago.update({ where: { pedidoId }, data: { status: "confirmado", confirmadoEm: new Date() } });
    await tx.solicitacaoPosVenda.update({ where: { id: reembolso.solicitacaoId }, data: {
        status: "encerrada", resolucao: "Reembolso total de TESTE confirmado pelo Mercado Pago. Pedido cancelado."
    } });
    await historico(tx, pedidoId, "cancelado", "Reembolso total de TESTE confirmado pelo Mercado Pago." +
        (pedido.tipoEnvio === "nacional" ? " Estoque devolvido." : " Pedido sem estoque local." ) + " Nao enviar mercadoria real.");
}
export async function iniciarPagamentoMp(pedidoId: number, clienteId: number) {
    const config = configuracaoMp();
    // Persiste chave e corpo ANTES da chamada externa. Um timeout nao cria uma nova tentativa.
    const tentativa = await prisma.$transaction(async tx => {
        await bloquearPedido(tx, pedidoId);
        const pedido = await tx.pedido.findUnique({ where: { id: pedidoId }, include: {
            itens: true, pagamentos: true,
            solicitacoesPosVenda: { where: { tipo: "cancelamento", status: { not: "encerrada" } }, select: { id: true }, take: 1 }
        } });
        if (!pedido || pedido.clienteId !== clienteId) throw new ErroMercadoPago("Pedido nao encontrado.", 404);
        if (pedido.status !== "pendente" || pedido.pagamentos.length) throw new ErroMercadoPago("Este pedido nao esta disponivel para pagamento.", 409);
        if (pedido.solicitacoesPosVenda.length) throw new ErroMercadoPago("Aguarde a resposta da loja sobre o cancelamento antes de pagar.", 409);
        const existente = await tx.cobrancaMercadoPago.findUnique({ where: { pedidoId } });
        if (existente?.revisao) throw new ErroMercadoPago("Pagamento em revisao. Fale com a loja antes de tentar novamente.", 409);
        if (existente && !["failed", "canceled"].includes(existente.status)) return existente;
        if (existente) {
            if (!existente.orderId) throw new ErroMercadoPago("A tentativa anterior ainda esta sendo preparada.", 409);
            // O status local pode estar atrasado; confirmar o encerramento diretamente no provedor.
            const anterior = await requisitarMp("/" + existente.orderId);
            validarOrder(anterior, existente.chave, pedido.total, existente.vendedorId, existente.orderId);
            if (!["failed", "canceled"].includes(anterior.status) || avaliarOrder(anterior).revisao ||
                centavos(anterior.total_paid_amount) !== 0)
                throw new ErroMercadoPago("A cobranca anterior ainda exige verificacao. Consulte o pagamento antes de tentar novamente.", 409);
            const anteriores = await tx.cobrancaMercadoPagoEncerrada.count({ where: { pedidoId } });
            if (anteriores >= 2) throw new ErroMercadoPago("Limite de tentativas atingido. Fale com a loja.", 409);
            await tx.cobrancaMercadoPagoEncerrada.create({ data: {
                pedidoId, chave: existente.chave, orderId: existente.orderId,
                vendedorId: existente.vendedorId, checkoutUrl: existente.checkoutUrl,
                total: existente.total, requisicao: existente.requisicao as Prisma.InputJsonValue, status: anterior.status,
                revisao: false, atualizadaRemotoEm: new Date(anterior.last_updated_date),
                criadoEm: existente.criadoEm
            } });
        }
        if (centavos(pedido.total) <= 0) throw new ErroMercadoPago("O total do pedido deve ser maior que zero.");
        const chave = randomUUID();
        const itens = pedido.itens.map(i => ({ title: i.nomeProduto, quantity: i.quantidade, unit_price: moedaMp(i.precoUnitario) }));
        if (centavos(pedido.freteValor) > 0) itens.push({ title: "Frete", quantity: 1, unit_price: moedaMp(pedido.freteValor) });
        if (itens.reduce((soma, i) => soma + centavos(i.unit_price) * i.quantity, 0) !== centavos(pedido.total))
            throw new ErroMercadoPago("Os valores do pedido precisam ser revisados pela loja.", 409);
        const retorno = config.origem ? config.origem + "/loja/acompanhamento?pedido=" + pedidoId : null;
        const corpo = {
            type: "online", processing_mode: "manual", capture_mode: "automatic_async",
            total_amount: moedaMp(pedido.total), external_reference: chave, expiration_time: "P1D", items: itens,
            // O comprador informa seus dados na pagina do MP. Nao enviar e-mail real para simular pagamento.
            config: {
                payment_method: { not_allowed_types: ["ticket", "debit_card", "prepaid_card", "atm", "account_money", "digital_currency"], max_installments: 1 },
                online: { retries: { allowed: false }, ...(retorno ? { success_url: retorno, failure_url: retorno, pending_url: retorno, auto_return: "all" } : {}) }
            }
        };
        if (existente) {
            await historico(tx, pedidoId, "pendente", "Nova tentativa de pagamento de TESTE apos cobranca encerrada no Mercado Pago.");
            return tx.cobrancaMercadoPago.update({ where: { pedidoId }, data: {
                chave, orderId: null, vendedorId: null, checkoutUrl: null,
                total: pedido.total, requisicao: corpo, status: "created", revisao: false,
                atualizadaRemotoEm: null, criadoEm: new Date()
            } });
        }
        return tx.cobrancaMercadoPago.create({ data: { pedidoId, chave, total: pedido.total, requisicao: corpo } });
    });
    if (tentativa.revisao || ["canceled", "refunded", "failed", "processed"].includes(tentativa.status))
        throw new ErroMercadoPago("Esta tentativa ja foi encerrada ou precisa de revisao. Consulte o acompanhamento.", 409);
    if (tentativa.checkoutUrl && tentativa.orderId)
        return { url: validarUrlCheckout(tentativa.checkoutUrl, tentativa.orderId) };
    const order = await requisitarMp("", tentativa.requisicao, tentativa.chave);
    validarOrder(order, tentativa.chave, tentativa.total);
    const url = validarUrlCheckout(order.checkout_url, order.id);
    const revisaoAposCriar = await prisma.$transaction(async tx => {
        await bloquearPedido(tx, pedidoId);
        const atual = await tx.cobrancaMercadoPago.findUniqueOrThrow({ where: { pedidoId } });
        if (atual.chave !== tentativa.chave)
            throw new ErroMercadoPago("Tentativa de pagamento divergente.", 409);
        if (atual.orderId && atual.orderId !== order.id) throw new ErroMercadoPago("Tentativa de pagamento divergente.", 409);
        // Nao retroceder o status se um webhook ja atualizou a mesma tentativa.
        await tx.cobrancaMercadoPago.update({ where: { pedidoId }, data: {
            orderId: order.id, vendedorId: String(order.user_id), checkoutUrl: url
        } });
        return atual.revisao;
    });
    // Guardar a order mesmo que uma notificacao antiga tenha iniciado revisao durante o POST.
    if (revisaoAposCriar) throw new ErroMercadoPago("Pagamento em revisao. Fale com a loja antes de tentar novamente.", 409);
    return { url };
}

// Um webhook da tentativa antiga pode chegar depois da criacao da nova cobranca.
// Nunca o confundir com a tentativa ativa; uma aprovacao tardia bloqueia novas acoes.
export async function consultarTentativaEncerradaMp(orderId: string) {
    configuracaoMp();
    return prisma.$transaction(async tx => {
        const encerrada = await tx.cobrancaMercadoPagoEncerrada.findUnique({ where: { orderId } });
        if (!encerrada) throw new ErroMercadoPago("Cobranca nao encontrada.", 404);
        await bloquearPedido(tx, encerrada.pedidoId);
        const order = await requisitarMp("/" + encerrada.orderId);
        validarOrder(order, encerrada.chave, encerrada.total, encerrada.vendedorId, encerrada.orderId);
        const atualizadaEm = new Date(order.last_updated_date);
        if (encerrada.atualizadaRemotoEm && atualizadaEm < encerrada.atualizadaRemotoEm)
            return { pedidoId: encerrada.pedidoId, status: "ignorado" };
        const revisao = avaliarOrder(order).revisao || !["failed", "canceled"].includes(order.status) ||
            centavos(order.total_paid_amount) !== 0;
        await tx.cobrancaMercadoPagoEncerrada.update({ where: { id: encerrada.id }, data: {
            status: order.status, revisao: encerrada.revisao || revisao, atualizadaRemotoEm: atualizadaEm
        } });
        if (revisao) {
            const ativa = await tx.cobrancaMercadoPago.findUniqueOrThrow({ where: { pedidoId: encerrada.pedidoId } });
            await tx.pagamento.updateMany({ where: { pedidoId: encerrada.pedidoId, mercadoPagoId: { not: null } },
                data: { status: "em_revisao" } });
            if (!ativa.revisao) {
                await tx.cobrancaMercadoPago.update({ where: { pedidoId: encerrada.pedidoId }, data: { revisao: true } });
                const pedido = await tx.pedido.findUniqueOrThrow({ where: { id: encerrada.pedidoId } });
                await historico(tx, encerrada.pedidoId, pedido.status,
                    "Pagamento de TESTE da tentativa anterior requer revisao. Nao enviar mercadoria real.");
            }
        }
        return { pedidoId: encerrada.pedidoId, status: revisao ? "revisao" : "encerrada" };
    }, { timeout: 15000, maxWait: 3000 });
}
export async function consultarPagamentoMp(pedidoId: number, clienteId?: number) {
    configuracaoMp();
    // Serializa consultas concorrentes, inclusive webhook e cliente, para nao aplicar estados fora de ordem.
    return prisma.$transaction(async tx => {
        await bloquearPedido(tx, pedidoId);
        const pedido = await tx.pedido.findUnique({ where: { id: pedidoId }, include: { pagamentos: true } });
        if (!pedido || (clienteId !== undefined && pedido.clienteId !== clienteId)) throw new ErroMercadoPago("Pedido nao encontrado.", 404);
        const tentativa = await tx.cobrancaMercadoPago.findUnique({ where: { pedidoId } });
        if (!tentativa?.orderId) throw new ErroMercadoPago("O link de pagamento ainda nao foi criado.", 409);
        const reembolso = await tx.reembolsoMercadoPago.findUnique({ where: { pedidoId } });
        if (reembolso?.confirmadoEm) {
            if (pedido.status !== "cancelado" || pedido.pagamentos.length !== 1 ||
                pedido.pagamentos[0]?.status !== "reembolsado" || tentativa.status !== "refunded")
                throw new ErroMercadoPago("Estado do reembolso divergente. Confira no Mercado Pago.", 409);
            return { mensagem: "Pagamento de teste reembolsado.", status: "cancelado" };
        }
        const order = await requisitarMp("/" + tentativa.orderId);
        validarOrder(order, tentativa.chave, pedido.total, tentativa.vendedorId, tentativa.orderId);
        if (reembolso && order.status === "refunded") {
            const pagamento = pedido.pagamentos.find(p => p.mercadoPagoId && p.status === "aprovado");
            if (!pagamento?.mercadoPagoId || !reembolsoTotalConfirmado(order, pedido.total, pagamento.mercadoPagoId))
                throw new ErroMercadoPago("Reembolso com dados divergentes. Confira no Mercado Pago.", 409);
            await concluirReembolsoTotalMp(tx, pedidoId, order, reembolso, pedido, pagamento.mercadoPagoId);
            return { mensagem: "Pagamento de teste reembolsado.", status: "cancelado" };
        }
        if (reembolso && order.transactions?.refunds?.length)
            return { mensagem: "Reembolso em processamento ou revisao no Mercado Pago.", status: pedido.status };
        const atualizadaEm = new Date(order.last_updated_date);
        if (tentativa.atualizadaRemotoEm && atualizadaEm < tentativa.atualizadaRemotoEm)
            return { mensagem: "Aguardando atualizacao do Mercado Pago.", status: pedido.status };
        const avaliacao = avaliarOrder(order);
        // Uma revisao financeira nunca e desfeita automaticamente.
        const revisao = tentativa.revisao || avaliacao.revisao ||
            (!!avaliacao.pagamentoId && (pedido.status === "cancelado" ||
                pedido.pagamentos.some(p => p.mercadoPagoId !== avaliacao.pagamentoId))) ||
            (pedido.pagamentos.some(p => p.mercadoPagoId) && !avaliacao.pagamentoId);
        await tx.cobrancaMercadoPago.update({ where: { pedidoId }, data: {
            status: order.status, revisao, atualizadaRemotoEm: atualizadaEm
        } });
        if (revisao) {
            await tx.pagamento.updateMany({ where: { pedidoId, mercadoPagoId: { not: null } }, data: { status: "em_revisao" } });
            if (!tentativa.revisao) await historico(tx, pedidoId, pedido.status,
                "Mercado Pago (teste): pagamento precisa de revisao. Confira reembolso, contestacao ou divergencia antes do envio.");
            return { mensagem: "Pagamento em revisao pela loja. Nao pague novamente.", status: pedido.status };
        }
        if (avaliacao.pagamentoId && avaliacao.metodo) {
            const existente = pedido.pagamentos.find(p => p.mercadoPagoId === avaliacao.pagamentoId);
            if (!existente) {
                await tx.pagamento.create({ data: { pedidoId, valor: pedido.total, metodo: avaliacao.metodo, mercadoPagoId: avaliacao.pagamentoId } });
                await tx.pedido.update({ where: { id: pedidoId }, data: { status: "pago" } });
                await historico(tx, pedidoId, "pago", "Pagamento de TESTE confirmado pela API do Mercado Pago via " + avaliacao.metodo + ". Nao enviar mercadoria real.");
            }
            return { mensagem: "Pagamento de teste confirmado.", status: (pedido.status === "enviado" || pedido.status === "entregue") ? pedido.status : "pago" };
        }
        return { mensagem: order.status === "failed" ? "Pagamento recusado. Nenhum pagamento foi confirmado." :
            order.status === "canceled" ? "Cobranca cancelada ou expirada." : "Pagamento ainda nao confirmado pelo Mercado Pago.", status: pedido.status };
    }, { timeout: 15000, maxWait: 3000 });
}
async function historico(tx: Prisma.TransactionClient, pedidoId: number, status: "pendente" | "pago" | "enviado" | "entregue" | "cancelado", descricao: string) {
    await tx.historicoPedido.create({ data: { pedidoId, status, descricao } });
}
