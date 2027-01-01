import { createHash } from "node:crypto";
import type { DadosCriacaoCliente } from "./clientes.service.js";
import type { Prisma, StatusPedido, TipoEnvioPedido } from "../../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import { env } from "../config/env.js";
import { validarCotacaoFrete, ErroFrete } from "./fretes.service.js";
import { bloquearPedido, bloquearProduto } from "../utils/bloqueios.js";
import { normalizarTelefoneCliente, telefonePertenceAOutroCliente } from "../utils/telefone-cliente.js";
import { filtroPixManualReembolsado, obterPrazoPixManual, selecionarPixManualAprovado } from "./pix.service.js";

export type { StatusPedido } from "../../generated/prisma/client.js";

export type ItemPedidoEntrada = {
    produtoId: number;
    quantidade: number;
};

type FiltrosPedidos = {
    clienteId?: number | undefined;
    status?: StatusPedido | undefined;
    busca?: string | undefined;
};

type ItemPedidoResposta = {
    produtoId: number;
    nomeProduto: string;
    quantidade: number;
    precoUnitario: number;
    subtotal: number;
};

type EnderecoEntregaResposta = {
    cpf?: string;
    nome: string;
    telefone: string;
    email?: string;
    cep?: string;
    endereco: string;
    numero?: string;
    complemento?: string;
    bairro?: string;
    cidade?: string;
    estado?: string;
    referencia?: string;
};

type ClientePedidoResposta = {
    id: number;
    nome: string;
    telefone: string;
};

type HistoricoPedidoResposta = {
    id: number;
    status: StatusPedido;
    descricao: string;
    criadoEm: string;
};

export type PedidoResposta = {
    subtotalProdutos: number;
    freteValor: number;
    freteServicoId: string | null;
    freteServico: string | null;
    freteTransportadora: string | null;
    fretePrazoDias: number | null;
    freteAmbiente: string | null;
    tipoEnvio: TipoEnvioPedido;
    clienteCienteTaxasImportacao: boolean;

    id: number;
    clienteId: number;
    cliente?: ClientePedidoResposta;
    itens: ItemPedidoResposta[];
    historico?: HistoricoPedidoResposta[];
    total: number;
    status: StatusPedido;
    pagamentoMercadoPagoIniciado?: boolean;
    pagamentoMercadoPagoEmRevisao?: boolean;
    pixManualReembolsado?: boolean;
    devolucaoPixPendente?: boolean;
    posVendaPendente?: boolean;
    tipoPosVenda?: string;
    statusPosVenda?: string;
    envioPausadoPorCancelamento?: boolean;
    observacao?: string;
    enderecoEntrega?: EnderecoEntregaResposta;
    transportadora: string | null;
    codigoRastreio: string | null;
    criadoEm: string;
};

type PedidoComItens = {
    subtotalProdutos: unknown;
    freteValor: unknown;
    freteServicoId: string | null;
    freteServico: string | null;
    freteTransportadora: string | null;
    fretePrazoDias: number | null;
    freteAmbiente: string | null;
    tipoEnvio: TipoEnvioPedido;
    clienteCienteTaxasImportacao: boolean;

    id: number;
    clienteId: number;
    total: unknown;
    status: StatusPedido;
    cobrancaMercadoPago?: { revisao: boolean } | null;
    _count?: { pagamentos: number };
    pagamentos?: Array<{ id: number }>;
    solicitacoesPosVenda?: Array<{ tipo: string; status: string }>;
    observacao: string | null;
    entregaCpf: string | null;
    entregaNome: string | null;
    entregaTelefone: string | null;
    entregaEmail: string | null;
    entregaCep: string | null;
    entregaEndereco: string | null;
    entregaNumero: string | null;
    entregaComplemento: string | null;
    entregaBairro: string | null;
    entregaCidade: string | null;
    entregaEstado: string | null;
    entregaReferencia: string | null;
    transportadora: string | null;
    codigoRastreio: string | null;
    criadoEm: Date;
    cliente?: ClientePedidoResposta;
    itens: Array<{
        produtoId: number;
        nomeProduto: string;
        quantidade: number;
        precoUnitario: unknown;
        subtotal: unknown;
    }>;
    historico?: Array<{
        id: number;
        status: StatusPedido;
        descricao: string;
        criadoEm: Date;
    }>;
};

type ResultadoCriacaoPedido = {
    reutilizado?: boolean;
    statusHttp?: number;
    pedido?: PedidoResposta;
    mensagemErro?: string;
};

type OpcoesCriacaoPedido = {
    freteToken?: string | undefined;
    freteInternacionalValor?: number | undefined;
    freteManualValor?: number | undefined;
    permitirProdutoInterno?: boolean;
    tipoEnvio?: TipoEnvioPedido | undefined;
    clienteCienteTaxasImportacao?: boolean | undefined;
};

type ResultadoAtualizacaoStatusPedido = {
    pedido?: PedidoResposta;
    mensagemErro?: string;
};

function obterDescricaoHistoricoStatus(status: StatusPedido) {
    if (status === "pendente") {
        return "Pedido voltou para pendente.";
    }

    if (status === "pago") {
        return "Pedido marcado como pago.";
    }

    if (status === "enviado") {
        return "Pedido marcado como enviado.";
    }

    return "Pedido cancelado. Estoque devolvido.";
}

function adicionarCampoOpcional(
    endereco: EnderecoEntregaResposta,
    campo: Exclude<keyof EnderecoEntregaResposta, "nome" | "telefone" | "endereco">,
    valor: string | null
) {
    if (valor !== null) {
        endereco[campo] = valor;
    }
}

function formatarEnderecoEntrega(pedido: PedidoComItens) {
    if (!pedido.entregaNome || !pedido.entregaTelefone || !pedido.entregaEndereco) {
        return undefined;
    }

    const endereco: EnderecoEntregaResposta = {
        nome: pedido.entregaNome,
        telefone: pedido.entregaTelefone,
        endereco: pedido.entregaEndereco
    };

    adicionarCampoOpcional(endereco, "cpf", pedido.entregaCpf);
    adicionarCampoOpcional(endereco, "email", pedido.entregaEmail);
    adicionarCampoOpcional(endereco, "cep", pedido.entregaCep);
    adicionarCampoOpcional(endereco, "numero", pedido.entregaNumero);
    adicionarCampoOpcional(endereco, "complemento", pedido.entregaComplemento);
    adicionarCampoOpcional(endereco, "bairro", pedido.entregaBairro);
    adicionarCampoOpcional(endereco, "cidade", pedido.entregaCidade);
    adicionarCampoOpcional(endereco, "estado", pedido.entregaEstado);
    adicionarCampoOpcional(endereco, "referencia", pedido.entregaReferencia);

    return endereco;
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

function clienteTemEnderecoCompleto(cliente: {
    cep: string | null;
    endereco: string | null;
    numero: string | null;
    bairro: string | null;
    cidade: string | null;
    estado: string | null;
}) {
    return Boolean(
        cliente.cep &&
        cliente.endereco &&
        cliente.numero &&
        cliente.bairro &&
        cliente.cidade &&
        cliente.estado
    );
}

function envioPausadoPorCancelamento(pedido: Pick<PedidoComItens, "status" | "solicitacoesPosVenda">) {
    return (pedido.status === "pendente" || pedido.status === "pago") &&
        (pedido.solicitacoesPosVenda?.some(item => item.tipo === "cancelamento") ?? false);
}

function formatarPedido(pedido: PedidoComItens): PedidoResposta {
    const resposta: PedidoResposta = {
        id: pedido.id,
        clienteId: pedido.clienteId,
        itens: pedido.itens.map((item) => {
            return {
                produtoId: item.produtoId,
                nomeProduto: item.nomeProduto,
                quantidade: item.quantidade,
                precoUnitario: Number(item.precoUnitario),
                subtotal: Number(item.subtotal)
            };
        }),
        total: Number(pedido.total),
        subtotalProdutos: Number(pedido.subtotalProdutos),
        freteValor: Number(pedido.freteValor),
        freteServicoId: pedido.freteServicoId,
        ...(pedido.freteAmbiente === "local" ? { whatsappLoja: env.LOJA_WHATSAPP } : {}),
        freteServico: pedido.freteServico,
        freteTransportadora: pedido.freteTransportadora,
        fretePrazoDias: pedido.fretePrazoDias,
        freteAmbiente: pedido.freteAmbiente,
        tipoEnvio: pedido.tipoEnvio,
        clienteCienteTaxasImportacao: pedido.clienteCienteTaxasImportacao,
        status: pedido.status,
        ...(pedido.cobrancaMercadoPago !== undefined ? {
            pagamentoMercadoPagoIniciado: pedido.cobrancaMercadoPago !== null,
            pagamentoMercadoPagoEmRevisao: pedido.cobrancaMercadoPago?.revisao ?? false
        } : {}),
        ...(pedido._count !== undefined ? { pixManualReembolsado: pedido._count.pagamentos > 0 } : {}),
        ...(pedido.pagamentos ? {
            devolucaoPixPendente: pedido.status === "cancelado" && pedido.cobrancaMercadoPago === null && pedido.pagamentos.length > 0
        } : {}),
        ...(pedido.solicitacoesPosVenda !== undefined ? {
            posVendaPendente: pedido.solicitacoesPosVenda.length > 0,
            ...(pedido.solicitacoesPosVenda[0] ? {
                tipoPosVenda: pedido.solicitacoesPosVenda[0].tipo,
                statusPosVenda: pedido.solicitacoesPosVenda[0].status
            } : {}),
            envioPausadoPorCancelamento: envioPausadoPorCancelamento(pedido)
        } : {}),
        transportadora: pedido.transportadora,
        codigoRastreio: pedido.codigoRastreio,
        criadoEm: pedido.criadoEm.toISOString()
    };

    if (pedido.observacao !== null) {
        resposta.observacao = pedido.observacao;
    }

    if (pedido.cliente !== undefined) {
        resposta.cliente = pedido.cliente;
    }

    const enderecoEntrega = formatarEnderecoEntrega(pedido);

    if (enderecoEntrega !== undefined) {
        resposta.enderecoEntrega = enderecoEntrega;
    }

    if (pedido.historico !== undefined) {
        resposta.historico = filtrarHistoricoDuplicado(pedido.historico).map((item) => {
            return {
                id: item.id,
                status: item.status,
                descricao: item.descricao,
                criadoEm: item.criadoEm.toISOString()
            };
        });
    }

    return resposta;
}

function normalizarTexto(valor: string | null | undefined) {
    return String(valor ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

function normalizarDigitos(valor: string | null | undefined) {
    return String(valor ?? "").replace(/\D/g, "");
}

function textoContem(campo: string | null | undefined, busca: string) {
    return normalizarTexto(campo).includes(busca);
}

function digitosContem(campo: string | null | undefined, busca: string) {
    return normalizarDigitos(campo).includes(busca);
}

function pedidoConfereBusca(pedido: PedidoResposta, busca: string | undefined) {
    const buscaTratada = busca?.trim();

    if (!buscaTratada) {
        return true;
    }

    if (buscaTratada.startsWith("#")) {
        const buscaId = normalizarDigitos(buscaTratada);

        return buscaId ? String(pedido.id).startsWith(buscaId) : true;
    }

    const buscaTexto = normalizarTexto(buscaTratada);
    const buscaDigitos = normalizarDigitos(buscaTratada);
    const camposTexto = [
        String(pedido.id),
        pedido.status,
        pedido.cliente?.nome,
        pedido.enderecoEntrega?.nome,
        pedido.observacao,
        ...pedido.itens.map((item) => item.nomeProduto)
    ];

    if (camposTexto.some((campo) => textoContem(campo, buscaTexto))) {
        return true;
    }

    if (!buscaDigitos) {
        return false;
    }

    return [
        String(pedido.id),
        pedido.cliente?.telefone,
        pedido.enderecoEntrega?.telefone
    ].some((campo) => digitosContem(campo, buscaDigitos));
}

function agruparItensPorProduto(itensEntrada: ItemPedidoEntrada[]) {
    const quantidadesPorProduto = new Map<number, number>();

    for (const item of itensEntrada) {
        const quantidadeAtual = quantidadesPorProduto.get(item.produtoId) ?? 0;
        quantidadesPorProduto.set(item.produtoId, quantidadeAtual + item.quantidade);
    }

    return Array.from(quantidadesPorProduto.entries()).map(([produtoId, quantidade]) => {
        return {
            produtoId,
            quantidade
        };
    });
}

const includeItensPedido = {
    cobrancaMercadoPago: {
        select: { revisao: true }
    },
    solicitacoesPosVenda: {
        where: { status: { not: "encerrada" } },
        select: { tipo: true, status: true }
    },
    itens: {
        orderBy: {
            id: "asc"
        }
    },
    cliente: {
        select: {
            id: true,
            nome: true,
            telefone: true
        }
    }
} as const;

const includePedidoCompleto = {
    ...includeItensPedido,
    pagamentos: selecionarPixManualAprovado,
    historico: {
        orderBy: {
            criadoEm: "asc"
        }
    }
} as const;

type DadosCriacaoPedido = {
    subtotalProdutos: number;
    freteValor: number;
    freteServicoId: string | null;
    freteServico: string | null;
    freteTransportadora: string | null;
    fretePrazoDias: number | null;
    freteAmbiente: string | null;
    tipoEnvio: TipoEnvioPedido;
    clienteCienteTaxasImportacao: boolean;

    clienteId: number;
    total: number;
    observacao?: string;
    entregaCpf: string | null;
    entregaNome: string;
    entregaTelefone: string;
    entregaEmail: string | null;
    entregaCep: string | null;
    entregaEndereco: string;
    entregaNumero: string | null;
    entregaComplemento: string | null;
    entregaBairro: string | null;
    entregaCidade: string | null;
    entregaEstado: string | null;
    entregaReferencia: string | null;
    itens: {
        create: Array<{
            produtoId: number;
            nomeProduto: string;
            quantidade: number;
            precoUnitario: number;
            subtotal: number;
        }>;
    };
};

export async function obterTodosPedidos() {
    const pedidos = await prisma.pedido.findMany({
        include: includeItensPedido,
        orderBy: {
            id: "asc"
        }
    });

    return pedidos.map(formatarPedido);
}

export async function obterPedidosFiltrados(filtros: FiltrosPedidos) {
    const opcoesConsulta = {
        include: {
            ...includeItensPedido,
            pagamentos: selecionarPixManualAprovado,
            _count: {
                select: { pagamentos: { where: filtroPixManualReembolsado } }
            }
        },
        orderBy: {
            id: "asc"
        }
    } as const;

    const pedidos = await prisma.pedido.findMany({
        ...opcoesConsulta,
        where: {
            ...(filtros.status ? { status: filtros.status } : {}),
            ...(filtros.clienteId !== undefined ? { clienteId: filtros.clienteId } : {})
        }
    });

    return pedidos.map(formatarPedido)
        .map(pedido => ({ ...pedido, pixPrazo: obterPrazoPixManual(pedido) }))
        .filter((pedido) => pedidoConfereBusca(pedido, filtros.busca));
}


export async function obterPedidoPorId(id: number) {
    const pedido = await prisma.pedido.findUnique({
        where: {
            id
        },
        include: includePedidoCompleto
    });

    if (!pedido) {
        return undefined;
    }

    const resposta = formatarPedido(pedido);
    return {
        ...resposta,
        itens: resposta.itens.map((item, i) => ({
            ...item,
            itemId: pedido.itens[i]!.id,
            quantidadeReposta: pedido.itens[i]!.quantidadeReposta,
            estoqueConferidoEm: pedido.itens[i]!.estoqueConferidoEm
        }))
    };
}

export async function obterPedidosPorClienteId(clienteId: number) {
    const pedidos = await prisma.pedido.findMany({
        where: {
            clienteId
        },
        include: includeItensPedido,
        orderBy: {
            id: "asc"
        }
    });

    return pedidos.map(formatarPedido);
}

export async function criarPedido(
    clienteId: number,
    itensEntrada: ItemPedidoEntrada[],
    observacao: string | undefined,
    opcoes: OpcoesCriacaoPedido = {}
): Promise<ResultadoCriacaoPedido> {
    return prisma.$transaction(tx => criarPedidoNaTransacao(tx, clienteId, itensEntrada, observacao, opcoes));
}

class ErroCheckout extends Error {
    constructor(mensagem: string, readonly statusHttp = 400) { super(mensagem); }
}

export async function obterPedidoDaTentativa(clienteId: number, checkoutChave: string) {
    const pedido = await prisma.pedido.findUnique({
        where: { clienteId_checkoutChave: { clienteId, checkoutChave } }, include: includeItensPedido
    });
    return pedido ? formatarPedido(pedido) : null;
}

export async function criarPedidoDaConta(
    clienteId: number,
    dadosCliente: DadosCriacaoCliente,
    itens: ItemPedidoEntrada[],
    observacao: string | undefined,
    freteToken: string,
    checkoutChave: string,
    enderecoEntrega: "principal" | "outro" = "principal"
): Promise<ResultadoCriacaoPedido> {
    try {
        return await prisma.$transaction(async tx => {
            // O identificador vem da sessao validada no servidor, nunca do formulario.
            const telefoneAtual = await tx.cliente.findUnique({ where: { id: clienteId }, select: { telefone: true } });
            if (enderecoEntrega === "principal" && telefoneAtual
                && normalizarTelefoneCliente(telefoneAtual.telefone) !== normalizarTelefoneCliente(dadosCliente.telefone)
                && await telefonePertenceAOutroCliente(tx, dadosCliente.telefone, clienteId)) {
                throw new ErroCheckout("Este telefone ja pertence a outro cadastro. Confira o numero ou fale com o atendimento.", 409);
            }
            await tx.$queryRaw`SELECT id FROM "Cliente" WHERE id = ${clienteId} FOR UPDATE`;
            const conta = await tx.contaCliente.findUnique({ where: { clienteId } });
            if (!conta?.senhaHash) throw new ErroCheckout("Entre na sua conta para continuar");
            const checkoutHash = createHash("sha256").update(JSON.stringify({
                dadosCliente, itens: agruparItensPorProduto(itens).sort((a, b) => a.produtoId - b.produtoId),
                observacao: observacao ?? null, freteToken, enderecoEntrega
            })).digest("hex");
            // O bloqueio do cliente serializa tentativas simultâneas. A consulta vem antes
            // das alterações e da validação do frete, que pode ter expirado após a compra.
            const existente = await tx.pedido.findUnique({
                where: { clienteId_checkoutChave: { clienteId, checkoutChave } }, include: includeItensPedido
            });
            if (existente) {
                if (existente.checkoutHash !== checkoutHash) throw new ErroCheckout("Esta tentativa já criou um pedido. Consulte Meus pedidos antes de comprar novamente.", 409);
                return { pedido: formatarPedido(existente), reutilizado: true };
            }
            const cadastro = await tx.cliente.findUniqueOrThrow({ where: { id: clienteId } });
            if (cadastro.cpf && cadastro.cpf !== dadosCliente.cpf) {
                throw new ErroCheckout("O CPF deve ser o mesmo da sua conta. Para corrigir o cadastro, fale com o atendimento.");
            }
            if (enderecoEntrega === "principal") await tx.cliente.update({ where: { id: clienteId }, data: {
                ...dadosCliente, telefone: normalizarTelefoneCliente(dadosCliente.telefone), email: conta.email,
                complemento: dadosCliente.complemento ?? null, referencia: dadosCliente.referencia ?? null
            } });
            // Outro destino pertence apenas ao pedido. Completa CPF legado sem trocar o endereco principal.
            if (enderecoEntrega === "outro" && !cadastro.cpf && dadosCliente.cpf) await tx.cliente.update({ where: { id: clienteId }, data: { cpf: dadosCliente.cpf } });
            const resultado = await criarPedidoNaTransacao(tx, clienteId, itens, observacao, {
                freteToken, tipoEnvio: "nacional", permitirProdutoInterno: false
            }, enderecoEntrega === "outro" ? { ...dadosCliente, email: conta.email } : undefined);
            // Uma falha de frete/estoque tambem desfaz a atualizacao do endereco.
            if (resultado.mensagemErro) throw new ErroCheckout(resultado.mensagemErro);
            await tx.pedido.update({ where: { id: resultado.pedido!.id }, data: { checkoutChave, checkoutHash } });
            return { ...resultado, reutilizado: false };
        });
    } catch (erro) {
        if (erro instanceof ErroCheckout) return { mensagemErro: erro.message, statusHttp: erro.statusHttp };
        if (typeof erro === "object" && erro !== null && "code" in erro && erro.code === "P2002") {
            return { mensagemErro: "Este CPF ja possui outro cadastro. Fale com o atendimento para conferir sua conta." };
        }
        throw erro;
    }
}

async function criarPedidoNaTransacao(
    tx: Prisma.TransactionClient,
    clienteId: number,
    itensEntrada: ItemPedidoEntrada[],
    observacao: string | undefined,
    opcoes: OpcoesCriacaoPedido,
    entrega?: DadosCriacaoCliente
): Promise<ResultadoCriacaoPedido> {
    const cadastro = await tx.cliente.findUnique({
        where: {
            id: clienteId
        }
    });

    if (!cadastro) {
        return {
            mensagemErro: "Cliente nao encontrado"
        };
    }
    const cliente = entrega ? { ...cadastro, ...entrega, complemento: entrega.complemento ?? null, referencia: entrega.referencia ?? null } : cadastro;

    if (!clienteTemEnderecoCompleto(cliente)) {
        return {
            mensagemErro: "Complete o endereco do cliente antes de criar o pedido"
        };
    }

    const tipoEnvio = opcoes.tipoEnvio ?? "nacional";

    // Sempre bloqueia produtos na mesma ordem para evitar esperas circulares.
    const itensAgrupados = agruparItensPorProduto(itensEntrada).sort((a, b) => a.produtoId - b.produtoId);

    const produtosDoPedido = [];

    for (const item of itensAgrupados) {
        await bloquearProduto(tx, item.produtoId);
        const produto = await tx.produto.findUnique({
            where: {
                id: item.produtoId
            }
        });

        if (!produto) {
            return {
                mensagemErro: `Produto ${item.produtoId} nao encontrado`
            };
        }

        if (!produto.publicadoNaLoja && opcoes.permitirProdutoInterno !== true) {
            return {
                mensagemErro: `Produto ${produto.nome} nao esta disponivel na loja`
            };
        }

        if (tipoEnvio === "nacional" && produto.estoque < item.quantidade) {
            return {
                mensagemErro: `Estoque insuficiente para o produto ${produto.nome}`
            };
        }

        produtosDoPedido.push({
            produto,
            quantidade: item.quantidade
        });
    }

    const itens = produtosDoPedido.map(({ produto, quantidade }) => {
        const precoUnitario = Number(produto.preco);
        const subtotal = Number((precoUnitario * quantidade).toFixed(2));

        return {
            produtoId: produto.id,
            nomeProduto: produto.nome,
            quantidade,
            precoUnitario,
            subtotal
        };
    });

    const subtotalProdutos = Number(
        itens.reduce((soma, item) => soma + item.subtotal, 0).toFixed(2)
    );
    if (tipoEnvio === "internacional_direto" && opcoes.permitirProdutoInterno !== true) {
        return {
            mensagemErro: "Envio internacional direto so pode ser criado pelo admin"
        };
    }

    if (tipoEnvio === "internacional_direto" && opcoes.clienteCienteTaxasImportacao !== true) {
        return {
            mensagemErro: "Confirme que o cliente esta ciente das taxas de importacao"
        };
    }

    let frete = {
        valor: 0,
        servicoId: null as string | null,
        servico: null as string | null,
        transportadora: null as string | null,
        prazoDias: null as number | null,
        ambiente: null as string | null
    };

    if (tipoEnvio === "nacional" && opcoes.freteToken) {
        try {
            const freteValidado = validarCotacaoFrete(opcoes.freteToken, produtosDoPedido, cliente.cep!);
            frete = {
                valor: freteValidado.valor,
                servicoId: freteValidado.servicoId,
                servico: freteValidado.servico,
                transportadora: freteValidado.transportadora,
                prazoDias: freteValidado.prazoDias,
                ambiente: freteValidado.ambiente
            };
        } catch (erro) {
            if (erro instanceof ErroFrete) return { mensagemErro: erro.message };
            throw erro;
        }
    } else if (tipoEnvio === "nacional" && opcoes.permitirProdutoInterno === true && opcoes.freteManualValor !== undefined) {
        if (!Number.isFinite(opcoes.freteManualValor) || opcoes.freteManualValor < 0) {
            return {
                mensagemErro: "Frete manual deve ser um numero maior ou igual a zero"
            };
        }

        frete = {
            valor: Number(opcoes.freteManualValor.toFixed(2)),
            servicoId: null,
            servico: "Frete combinado",
            transportadora: "Entrega combinada",
            prazoDias: null,
            ambiente: "manual"
        };
    } else if (tipoEnvio === "nacional") {
        return {
            mensagemErro: "Calcule e selecione o frete ou informe um frete manual combinado"
        };
    } else if (opcoes.freteInternacionalValor !== undefined) {
        if (!Number.isFinite(opcoes.freteInternacionalValor) || opcoes.freteInternacionalValor < 0) {
            return {
                mensagemErro: "Frete internacional deve ser um numero maior ou igual a zero"
            };
        }

        frete = {
            valor: Number(opcoes.freteInternacionalValor.toFixed(2)),
            servicoId: null,
            servico: "Frete internacional",
            transportadora: "Envio direto do Japao",
            prazoDias: null,
            ambiente: "manual"
        };
    }

    const total = Number((subtotalProdutos + frete.valor).toFixed(2));

    if (tipoEnvio === "nacional") {
        for (const item of itens) {
            await tx.produto.update({
                where: {
                    id: item.produtoId
                },
                data: {
                    estoque: {
                        decrement: item.quantidade
                    }
                }
            });
        }
    }

    const dadosPedido: DadosCriacaoPedido = {
        subtotalProdutos,
        freteValor: frete.valor,
        freteServicoId: frete.servicoId,
        freteServico: frete.servico,
        freteTransportadora: frete.transportadora,
        fretePrazoDias: frete.prazoDias,
        freteAmbiente: frete.ambiente,
        tipoEnvio,
        clienteCienteTaxasImportacao: tipoEnvio === "internacional_direto",
        clienteId,
        total,
        entregaCpf: cliente.cpf,
        entregaNome: cliente.nome,
        entregaTelefone: cliente.telefone,
        entregaEmail: cliente.email,
        entregaCep: cliente.cep,
        entregaEndereco: cliente.endereco,
        entregaNumero: cliente.numero,
        entregaComplemento: cliente.complemento,
        entregaBairro: cliente.bairro,
        entregaCidade: cliente.cidade,
        entregaEstado: cliente.estado,
        entregaReferencia: cliente.referencia,
        itens: {
            create: itens.map((item) => {
                return {
                    produtoId: item.produtoId,
                    nomeProduto: item.nomeProduto,
                    quantidade: item.quantidade,
                    precoUnitario: item.precoUnitario,
                    subtotal: item.subtotal
                };
            })
        }
    };

    if (observacao !== undefined) {
        dadosPedido.observacao = observacao;
    }

    const novoPedido = await tx.pedido.create({
        data: { ...dadosPedido, emailsEtapa: { create: { etapa: "pendente" } } },
        include: includeItensPedido
    });

    await tx.historicoPedido.create({
        data: {
            pedidoId: novoPedido.id,
            status: "pendente",
            descricao: "Pedido criado."
        }
    });

    return {
        pedido: formatarPedido(novoPedido)
    };
}

export async function atualizarStatusPedidoPorId(
    id: number,
    status: StatusPedido,
    cancelamentoMpConfirmado = false
): Promise<ResultadoAtualizacaoStatusPedido> {
    return await prisma.$transaction(async (tx) => {
        await bloquearPedido(tx, id);
        const pedido = await tx.pedido.findUnique({
            where: {
                id
            },
            include: includeItensPedido
        });

        if (!pedido) {
            return {
                mensagemErro: "Pedido nao encontrado"
            };
        }

        if (status === "entregue" || pedido.status === "entregue") {
            return { mensagemErro: "A entrega só pode ser confirmada pelo cliente e não pode ser desfeita." };
        }
        if (status === "pago") {
            return { mensagemErro: "Use a confirmacao de recebimento do Pix para registrar o pagamento" };
        }

        const cobrancaMp = await tx.cobrancaMercadoPago.findUnique({ where: { pedidoId: id } });
        if (cobrancaMp && status === "enviado") return { mensagemErro: "Pagamento Mercado Pago de TESTE: nao enviar mercadoria real." };
        if (cobrancaMp && status === "cancelado" && (!cancelamentoMpConfirmado || cobrancaMp.revisao ||
            !["canceled", "failed"].includes(cobrancaMp.status) ||
            await tx.pagamento.count({ where: { pedidoId: id } }) > 0))
            return { mensagemErro: "O cancelamento Mercado Pago exige confirmar que nenhuma cobranca foi paga." };

        // Repetir cancelamento ou envio nao repete estoque nem historico.
        if (pedido.status === status) return { pedido: formatarPedido(pedido) };

        if (pedido.status === "cancelado") {
            return { mensagemErro: "Pedido cancelado nao pode mudar de status" };
        }
        if (pedido.status === "enviado") {
            return { mensagemErro: "Pedido enviado nao pode voltar de etapa nem ser cancelado por este fluxo" };
        }
        if (status === "pendente") {
            return { mensagemErro: "Pedido nao pode voltar para pendente" };
        }

        if (status === "enviado") {
            if (envioPausadoPorCancelamento(pedido)) {
                return { mensagemErro: "Envio pausado. Atenda a solicitação de cancelamento antes de prosseguir." };
            }
            if (pedido.status !== "pago") {
                return {
                    mensagemErro: "Pedido precisa estar pago antes de ser enviado"
                };
            }

            const pagamento = await tx.pagamento.findFirst({ where: { pedidoId: id, status: "aprovado" } });
            if (!pagamento) {
                return { mensagemErro: "Pedido precisa ter pagamento registrado antes de ser enviado" };
            }

            if (pedido.freteAmbiente !== "local" && (!pedido.transportadora || !pedido.codigoRastreio)) {
                return {
                    mensagemErro: "Informe o rastreio antes de marcar o pedido como enviado"
                };
            }
        }

        if (status === "cancelado" && pedido.tipoEnvio === "nacional") {
            const itensOrdenados = [...pedido.itens].sort((a, b) => a.produtoId - b.produtoId);
            for (const item of itensOrdenados) {
                await tx.produto.update({
                    where: {
                        id: item.produtoId
                    },
                    data: {
                        estoque: {
                            increment: item.quantidade
                        }
                    }
                });
            }
        }

        const pedidoAtualizado = await tx.pedido.update({
            where: {
                id
            },
            data: {
                status,
                emailsEtapa: { create: { etapa: status } }
            },
            include: includeItensPedido
        });

        await tx.historicoPedido.create({
            data: {
                pedidoId: id,
                status,
                descricao: status === "enviado" && pedido.freteAmbiente === "local"
                    ? (pedido.freteServicoId === "retirada" ? "Pedido disponível para retirada agendada." : "Pedido saiu para entrega local.")
                    : obterDescricaoHistoricoStatus(status)
            }
        });

        return {
            pedido: formatarPedido(pedidoAtualizado)
        };
    });
}

export async function atualizarRastreioPedidoPorId(
    id: number,
    transportadora: string,
    codigoRastreio: string
): Promise<ResultadoAtualizacaoStatusPedido> {
    return await prisma.$transaction(async (tx) => {
        await bloquearPedido(tx, id);
        const pedido = await tx.pedido.findUnique({
            where: { id },
            include: includeItensPedido
        });
        if (!pedido) return { mensagemErro: "Pedido nao encontrado" };
        if (pedido.freteAmbiente === "local") return { mensagemErro: "Esta modalidade dispensa rastreio." };
        if (pedido.status !== "pago" && pedido.status !== "enviado") {
            return { mensagemErro: "Rastreio so pode ser informado para pedidos pagos ou enviados" };
        }
        if (pedido.transportadora === transportadora && pedido.codigoRastreio === codigoRastreio) {
            return { pedido: formatarPedido(pedido) };
        }
        const pedidoAtualizado = await tx.pedido.update({
            where: { id },
            data: { transportadora, codigoRastreio },
            include: includeItensPedido
        });
        await tx.historicoPedido.create({
            data: {
                pedidoId: id,
                status: pedidoAtualizado.status,
                descricao: "Rastreio informado: " + transportadora + " - " + codigoRastreio + "."
            }
        });
        return { pedido: formatarPedido(pedidoAtualizado) };
    });
}
