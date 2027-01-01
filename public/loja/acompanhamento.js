import { contaApi, exigirContaNaPagina, urlLoginPara } from "./conta-api.js";
import { aplicarConfiguracaoPublica } from "./configuracao.js";
import { criarQuadroPagamento } from "./pagamento.js";

void aplicarConfiguracaoPublica("Acompanhamento");
const contaAcompanhamento = await exigirContaNaPagina("acompanhamento").catch(erro => {
    document.querySelector("#tracking-feedback").textContent = erro.message;
    return null;
});

const trackingForm = document.querySelector("#tracking-form");
const trackingBusca = document.querySelector("#tracking-busca");
const pedidoIdInput = document.querySelector("#pedido-id");
const trackingResult = document.querySelector("#tracking-result");
const trackingFeedback = document.querySelector("#tracking-feedback");
let consultaAcompanhamento = 0;

const etapas = [
    {
        status: "pendente",
        titulo: "Pedido feito"
    },
    {
        status: "pago",
        titulo: "Pagamento"
    },
    {
        status: "enviado",
        titulo: "Enviado"
    },
    {
        status: "entregue",
        titulo: "Entregue"
    }
];

function formatarMoeda(valor) {
    return Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function formatarData(valor) {
    return new Date(valor).toLocaleString("pt-BR");
}

function normalizarDigitos(valor) {
    return String(valor ?? "").replace(/\D/g, "");
}

function normalizarTexto(texto) {
    return String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

function criarLinkRastreio(rastreio) {
    if (!rastreio) {
        return undefined;
    }

    const transportadora = normalizarTexto(rastreio.transportadora);

    if (!transportadora.includes("correios")) {
        return undefined;
    }

    const link = document.createElement("a");
    link.className = "hero-button tracking-link";
    link.href = "https://rastreamento.correios.com.br/app/index.php?objeto=" + encodeURIComponent(rastreio.codigo);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Abrir rastreamento";

    return link;
}

function setFeedback(mensagem, tipo = "") {
    trackingFeedback.textContent = mensagem;
    trackingFeedback.className = `feedback ${tipo}`.trim();
}

async function apiFetch(caminho) {
    const resposta = await fetch(caminho);
    const conteudo = await resposta.json().catch(() => undefined);

    if (!resposta.ok) {
        const erro = new Error(conteudo?.mensagem ?? "Nao foi possivel buscar o pedido");
        erro.status = resposta.status;
        throw erro;
    }

    return conteudo;
}

function obterIndiceStatus(status) {
    if (status === "cancelado") {
        return -1;
    }

    return etapas.findIndex((etapa) => etapa.status === status);
}

function criarEtapa(etapa, indice, indiceAtual) {
    const item = document.createElement("article");
    item.className = "tracking-step";

    if (indice <= indiceAtual) {
        item.classList.add("done");
    }

    const marcador = document.createElement("span");
    marcador.className = "tracking-marker";
    marcador.textContent = String(indice + 1);

    const titulo = document.createElement("strong");
    titulo.textContent = etapa.titulo;

    item.append(marcador, titulo);

    return item;
}

function criarItemPedido(item) {
    const linha = document.createElement("article");
    linha.className = "tracking-item";

    const info = document.createElement("div");

    const nome = document.createElement("p");
    nome.className = "cart-item-title";
    nome.textContent = item.nomeProduto;

    const detalhe = document.createElement("p");
    detalhe.className = "cart-item-detail";
    detalhe.textContent = `${item.quantidade} x ${formatarMoeda(item.precoUnitario)}`;

    info.append(nome, detalhe);

    const subtotal = document.createElement("strong");
    subtotal.textContent = formatarMoeda(item.subtotal);

    linha.append(info, subtotal);

    return linha;
}

function criarLinhaValor(rotulo, valor, destaque = false) {
    const linha = document.createElement("p");
    linha.className = destaque ? "tracking-value-row tracking-value-total" : "tracking-value-row";

    const texto = document.createElement("span");
    texto.textContent = rotulo;

    const preco = document.createElement("strong");
    preco.textContent = formatarMoeda(valor);

    linha.append(texto, preco);
    return linha;
}

function criarResumoValoresPedido(pedido) {
    const valores = document.createElement("article");
    valores.className = "tracking-card tracking-values-card";

    const titulo = document.createElement("div");
    titulo.innerHTML = `
        <p class="eyebrow">Valores</p>
        <h3>Resumo financeiro</h3>
    `;

    const lista = document.createElement("div");
    lista.className = "tracking-values-list";
    const freteRotulo = pedido.tipoEnvio === "internacional_direto" ? "Frete internacional" : "Frete";

    lista.append(
        criarLinhaValor("Produtos", pedido.subtotalProdutos),
        criarLinhaValor(freteRotulo, pedido.freteValor),
        criarLinhaValor("Total do pedido", pedido.total, true)
    );

    valores.append(titulo, lista);

    if (pedido.tipoEnvio === "internacional_direto") {
        const aviso = document.createElement("p");
        aviso.className = "tracking-note";
        aviso.textContent = "Taxas de importacao, se cobradas, nao entram nesse total e ficam por conta do cliente.";
        valores.append(aviso);
    }

    return valores;
}

function criarProximaOrientacao(pedido, cancelamentoEmAberto, devolucaoEmAberto) {
    const quadro = document.createElement("section");
    quadro.className = "tracking-next-step";
    const titulo = document.createElement("h3");
    titulo.textContent = "O que acontece agora?";
    const descricao = document.createElement("p");
    const atendimento = pedido.solicitacoesPosVenda?.find(item => item.status !== "encerrada");
    if ((cancelamentoEmAberto || devolucaoEmAberto) && atendimento?.orientacao) {
        titulo.textContent = "A loja enviou uma orientação";
        descricao.textContent = "Confira a mensagem em Atendimento do pedido, logo abaixo.";
    } else if (cancelamentoEmAberto) {
        titulo.textContent = atendimento?.status === "em_atendimento" ? "A loja está analisando o cancelamento" : "Aguardando a loja";
        descricao.textContent = pedido.status === "pendente"
            ? "Aguarde a resposta da loja antes de pagar. Se já pagou, acompanhe a confirmação aqui."
            : "Acompanhe a resposta em Atendimento do pedido, logo abaixo.";
    } else if (devolucaoEmAberto) {
        titulo.textContent = atendimento?.status === "em_atendimento" ? "A loja está analisando a devolução" : "Aguardando a loja";
        descricao.textContent = "Acompanhe a resposta da loja na seção Atendimento do pedido.";
    } else if (pedido.devolucaoPixPendente) {
        descricao.textContent = "Acompanhe aqui a confirmação da devolução do Pix pela loja.";
    } else if (pedido.status === "cancelado") {
        descricao.textContent = "Se precisar de ajuda, envie uma solicitação nesta página.";
    } else if (pedido.status === "entregue") {
        titulo.textContent = "Pedido entregue";
        descricao.textContent = "Para solicitar uma devolução ou relatar um problema, abra o atendimento abaixo.";
    } else if (pedido.status === "pago") {
        descricao.textContent = pedido.freteServicoId === "retirada" ? "Combine o horário da retirada pelo WhatsApp."
            : pedido.freteAmbiente === "local" ? "Avisaremos quando o pedido sair para entrega."
            : "O rastreio aparecerá aqui após a postagem.";
    } else if (pedido.mercadoPago?.revisao) {
        descricao.textContent = "O pagamento esta em revisao. Fale com a loja antes de tentar pagar novamente.";
    } else if (pedido.mercadoPago?.iniciada && !pedido.mercadoPago?.disponivel) {
        descricao.textContent = "A consulta ao pagamento esta indisponivel no momento. Nao faca outro pagamento; fale com a loja se precisar de ajuda.";
    } else if (pedido.mercadoPago?.disponivel) {
        descricao.textContent = "Use o botao de pagamento abaixo. Depois, volte a esta pagina para conferir a confirmacao.";
    } else if (pedido.pixPrazo?.vencido) {
        descricao.textContent = "A loja vai revisar este pedido. Se já pagou, aguarde a conferência. Antes de pagar fora do prazo, fale com a loja.";
    } else {
        descricao.textContent = "Confira o valor e a chave Pix abaixo. Depois de pagar, aguarde a confirmacao da loja nesta pagina.";
    }
    quadro.append(titulo, descricao);
    return quadro;
}

function adicionarContatoEntrega(quadro, pedido) {
    if (pedido.freteAmbiente === "local" && ["pendente", "pago", "enviado"].includes(pedido.status) && /^[1-9]\d{9,10}$/.test(pedido.whatsappLoja)) {
        const link = document.createElement("a");
        link.className = "contato-entrega";
        const modalidade = pedido.freteServicoId === "retirada" ? "retirada" : "entrega";
        link.textContent = "Combinar " + modalidade + " pelo WhatsApp";
        link.href = "https://wa.me/55" + pedido.whatsappLoja + "?text=" +
            encodeURIComponent("Olá! Quero combinar a " + modalidade + " do pedido #" + pedido.pedidoId + ".");
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        quadro.append(link);
    }
}

function criarAtendimentoPedido(pedido, solicitacoes, historico = false) {
    const secao = document.createElement("details");
    secao.className = historico ? "tracking-disclosure tracking-archive" : "tracking-disclosure tracking-help";
    secao.open = !historico && solicitacoes.length > 0;
    const titulo = document.createElement("summary");
    titulo.textContent = historico ? "Histórico de atendimento" :
        solicitacoes.length ? "Atendimento do pedido" : "Preciso de ajuda com o pedido";
    const conteudo = document.createElement("div");
    conteudo.className = "tracking-help-content";
    secao.append(titulo, conteudo);
    const tipos = { cancelamento: "Cancelamento", devolucao: "Devolução", problema: "Problema com o pedido" };
    const estados = { aberta: "Recebida", em_atendimento: "Em atendimento", encerrada: "Atendimento encerrado" };
    for (const item of solicitacoes) {
        const linha = document.createElement("p");
        linha.textContent = (tipos[item.tipo] || item.tipo) + " · " + (estados[item.status] || item.status) + " · " + formatarData(item.criadoEm);
        conteudo.append(linha);
        if (item.orientacao) {
            const orientacao = document.createElement("div");
            orientacao.className = "tracking-next-step";
            const tituloOrientacao = document.createElement("strong");
            tituloOrientacao.textContent = "Orientação da loja";
            const texto = document.createElement("p");
            texto.textContent = item.orientacao;
            texto.style.whiteSpace = "pre-wrap";
            texto.style.overflowWrap = "anywhere";
            orientacao.append(tituloOrientacao, texto);
            conteudo.append(orientacao);
        }
        if (item.resolucao) {
            const resposta = document.createElement("p");
            resposta.textContent = "Resposta da loja: " + item.resolucao;
            conteudo.append(resposta);
        }
    }
    if (historico || solicitacoes.length) return secao;
    const form = document.createElement("form");
    form.className = "tracking-help-form";
    const rotuloTipo = document.createElement("label");
    rotuloTipo.textContent = "O que aconteceu?";
    const tipo = document.createElement("select");
    tipo.required = true;

    function mostrarOpcoes(tipoDesistencia) {
        const opcoes = [];
        if (tipoDesistencia) opcoes.push(new Option(tipos[tipoDesistencia], tipoDesistencia));
        opcoes.push(new Option("Relatar um problema", "problema"));
        tipo.replaceChildren(...opcoes);
    }
    rotuloTipo.append(tipo);
    const rotuloMensagem = document.createElement("label");
    rotuloMensagem.textContent = "Mensagem (opcional)";
    const mensagem = document.createElement("textarea");
    mensagem.maxLength = 500; mensagem.rows = 3; mensagem.placeholder = "Se quiser, explique o motivo.";
    rotuloMensagem.append(mensagem);
    const enviar = document.createElement("button");
    enviar.type = "submit"; enviar.className = "hero-button"; enviar.textContent = "Enviar solicitação";
    const aviso = document.createElement("p"); aviso.setAttribute("role", "status");
    const pixDevolvido = pedido.pagamento?.status === "reembolsado" && pedido.pagamento.metodo === "pix";
    if (pedido.status === "enviado" && !pixDevolvido) {
        const rotuloRecebimento = document.createElement("label");
        rotuloRecebimento.textContent = "Você já recebeu o produto?";
        const recebimento = document.createElement("select");
        recebimento.required = true;
        recebimento.append(
            new Option("Selecione", ""),
            new Option("Ainda não recebi", "nao"),
            new Option("Já recebi", "sim")
        );
        rotuloTipo.hidden = tipo.disabled = enviar.disabled = true;
        recebimento.addEventListener("change", () => {
            const semResposta = !recebimento.value;
            rotuloTipo.hidden = tipo.disabled = enviar.disabled = semResposta;
            if (!semResposta) mostrarOpcoes(recebimento.value === "sim" ? "devolucao" : "cancelamento");
        });
        rotuloRecebimento.append(recebimento);
        form.append(rotuloRecebimento);
    } else {
        mostrarOpcoes(pedido.status === "cancelado" || pixDevolvido ? null :
            pedido.status === "entregue" ? "devolucao" : "cancelamento");
    }
    form.append(rotuloTipo, rotuloMensagem, enviar, aviso);
    form.addEventListener("submit", async evento => {
        evento.preventDefault();
        if (form.inert || tipo.disabled || !tipo.value) return;
        form.inert = true;
        enviar.disabled = true;
        aviso.textContent = "Enviando...";
        try {
            await contaApi("/pedidos/" + pedido.pedidoId + "/pos-venda", { tipo: tipo.value, descricao: mensagem.value });
            aviso.textContent = "Solicitação recebida.";
            await buscarPedido(pedido.pedidoId);
            trackingResult.querySelector(".tracking-help summary")?.focus();
        } catch (erro) {
            aviso.textContent = erro.message;
            form.inert = false;
            enviar.disabled = false;
        }
    });
    conteudo.append(form);
    return secao;
}

function renderizarPedido(pedido) {
    const indiceAtual = obterIndiceStatus(pedido.status);
    const pedidoCancelado = pedido.status === "cancelado";
    const solicitacoes = Array.isArray(pedido.solicitacoesPosVenda) ? pedido.solicitacoesPosVenda : [];
    const atendimento = solicitacoes.find(item => item.status !== "encerrada");
    const emAtendimento = atendimento?.status === "em_atendimento";
    const cancelamentoEmAberto = !pedidoCancelado && pedido.pagamento.status !== "reembolsado" &&
        solicitacoes.some(item => item.tipo === "cancelamento" && item.status !== "encerrada");
    const pagamentoReembolsado = pedido.pagamento.status === "reembolsado";
    const devolucaoEmAberto = ["enviado", "entregue"].includes(pedido.status) && !pagamentoReembolsado &&
        solicitacoes.some(item => item.tipo === "devolucao" && item.status !== "encerrada");

    trackingResult.classList.remove("hidden");
    trackingResult.replaceChildren();

    const resumo = document.createElement("section");
    resumo.className = "tracking-summary";

    const titulo = document.createElement("div");
    const numero = document.createElement("p"); numero.className = "eyebrow"; numero.textContent = "Pedido #" + pedido.pedidoId;
    const mensagem = document.createElement("h2");
    mensagem.textContent = pedido.mensagem;
    if (cancelamentoEmAberto) mensagem.textContent = emAtendimento ? "Cancelamento em atendimento" : "Cancelamento solicitado";
    if (devolucaoEmAberto) mensagem.textContent = emAtendimento ? "Devolução em atendimento" : "Devolução solicitada";
    mensagem.tabIndex = -1;
    const meta = document.createElement("p"); meta.className = "tracking-meta";
    meta.textContent = "Criado em " + formatarData(pedido.criadoEm) + " · " + pedido.cliente.nome;
    titulo.append(numero, mensagem, meta);

    const total = document.createElement("strong");
    total.className = "tracking-total";
    const rotuloTotal = document.createElement("small");
    rotuloTotal.textContent = pagamentoReembolsado ? "Valor devolvido" : "Total do pedido";
    total.append(rotuloTotal, formatarMoeda(pagamentoReembolsado ? pedido.pagamento.valor : pedido.total));

    resumo.append(titulo, total);

    const detalhesRecolhiveis = document.createElement("details");
    detalhesRecolhiveis.className = "tracking-disclosure tracking-order-details";
    detalhesRecolhiveis.open = false;
    const rotuloDetalhes = document.createElement("summary");
    rotuloDetalhes.textContent = "Detalhes do pedido";
    const detalhes = document.createElement("section");
    detalhes.className = "tracking-details";
    detalhesRecolhiveis.append(rotuloDetalhes, detalhes);

    const pagamento = document.createElement("article");
    pagamento.className = "tracking-card";
    const rotuloPagamento = document.createElement("p"); rotuloPagamento.className = "eyebrow"; rotuloPagamento.textContent = "Pagamento";
    const tituloPagamento = document.createElement("h3");
    tituloPagamento.textContent = pedido.pagamento.status === "reembolsado" ? "Pagamento reembolsado" :
        pedido.devolucaoPixPendente ? "Devolução do Pix pendente" :
        pedido.pagamento.status === "aprovado" ? "Pagamento confirmado" : pedidoCancelado ? "Pedido cancelado" : "Aguardando confirmação";
    const metodoPagamento = document.createElement("p");
    metodoPagamento.textContent = pedido.pagamento.metodo ? "Forma de pagamento: " + pedido.pagamento.metodo : pedidoCancelado ? "Consulte a loja se precisar de ajuda com o pagamento." : "A loja confirmará o recebimento do pagamento.";
    pagamento.append(rotuloPagamento, tituloPagamento, metodoPagamento);
    if (pedido.pagamento.status === "reembolsado") {
        const valorDevolvido = document.createElement("p");
        valorDevolvido.textContent = "Valor devolvido: " + formatarMoeda(pedido.pagamento.valor);
        pagamento.append(valorDevolvido);
    }

    const itens = document.createElement("article");
    itens.className = "tracking-card";

    const itensTitulo = document.createElement("div");
    itensTitulo.innerHTML = `
        <p class="eyebrow">Itens</p>
        <h3>Resumo do pedido</h3>
    `;

    const itensLista = document.createElement("div");
    itensLista.className = "tracking-items";
    itensLista.replaceChildren(...pedido.itens.map(criarItemPedido));

    itens.append(itensTitulo, itensLista);
    const quadroPix = cancelamentoEmAberto || pagamentoReembolsado ? null : criarQuadroPagamento(pedido);
    let painelProximo = null;
    if (pagamentoReembolsado) {
        detalhes.append(pagamento);
    } else if (quadroPix) {
        quadroPix.classList.add("tracking-pix");
        if (pedido.status === "pendente") painelProximo = quadroPix;
        else detalhes.append(quadroPix);
    }
    else detalhes.append(pagamento);
    detalhes.append(criarResumoValoresPedido(pedido), itens);
    if (pedido.tipoEnvio === "internacional_direto") {
        const importacao = document.createElement("article");
        importacao.className = "tracking-card";
        const titulo = document.createElement("h3");
        titulo.textContent = "Envio internacional direto";
        const descricao = document.createElement("p");
        descricao.textContent = "Este pedido sera enviado direto do Japao. Impostos, despacho postal ou taxas de importacao, se cobrados, sao responsabilidade do cliente.";
        importacao.append(titulo, descricao);
        detalhes.append(importacao);
    }

    if (pedido.freteServico) {
        const frete = document.createElement("article");
        frete.className = "tracking-card";
        const titulo = document.createElement("h3"); titulo.textContent = "Entrega contratada";
        const descricao = document.createElement("p");
        const prazo = pedido.fretePrazoDias == null ? "" : " - " + pedido.fretePrazoDias + " dias úteis após a postagem";
        descricao.textContent = pedido.freteTransportadora + " / " + pedido.freteServico + " - " + formatarMoeda(pedido.freteValor) + prazo + (pedido.freteAmbiente === "sandbox" ? " (SIMULACAO)" : "");
        frete.append(titulo, descricao); detalhes.append(frete);
    }
    if (["enviado", "entregue"].includes(pedido.status)) {
        const envio = document.createElement("article");
        envio.className = "tracking-card tracking-shipment";
        const tituloEnvio = document.createElement("h3");
        tituloEnvio.textContent = "Rastreio do envio";
        const transportadora = document.createElement("p");
        const codigo = document.createElement("p");
        codigo.className = "tracking-code";
        const orientacao = document.createElement("p");
        if (pedido.freteAmbiente === "local") {
            tituloEnvio.textContent = pedido.freteServico;
            envio.append(tituloEnvio);
        } else if (pedido.rastreio?.codigo) {
            transportadora.textContent = pedido.rastreio.transportadora;
            codigo.textContent = pedido.rastreio.codigo;
            orientacao.textContent = "Use este código no site da transportadora para consultar a entrega.";
            const linkRastreio = criarLinkRastreio(pedido.rastreio);
            envio.append(tituloEnvio, transportadora, codigo);

            if (linkRastreio) {
                envio.append(linkRastreio);
            } else {
                envio.append(orientacao);
            }
        } else {
            orientacao.textContent = "O código de rastreio ainda não foi informado. Consulte novamente mais tarde.";
            envio.append(tituloEnvio, orientacao);
        }
        if (pedido.status === "enviado" && !pagamentoReembolsado && !devolucaoEmAberto && !cancelamentoEmAberto) {
            const confirmar = document.createElement("button");
            confirmar.type = "button";
            confirmar.className = "hero-button";
            confirmar.textContent = "Confirmar recebimento";
            const aviso = document.createElement("p");
            aviso.setAttribute("role", "status");
            confirmar.addEventListener("click", async () => {
                if (confirmar.disabled || !window.confirm("Você já recebeu o pedido #" + pedido.pedidoId + "? A confirmação é definitiva. Você ainda poderá solicitar uma devolução.")) return;
                confirmar.disabled = true;
                aviso.textContent = "Confirmando recebimento…";
                try {
                    await contaApi("/pedidos/" + pedido.pedidoId + "/recebimento", {});
                    if (confirmar.isConnected) await buscarPedido(pedido.pedidoId);
                } catch (erro) {
                    aviso.textContent = erro.message;
                    confirmar.disabled = false;
                }
            });
            envio.append(confirmar, aviso);
        }
        if (pedido.status === "entregue" || devolucaoEmAberto || (pedido.status === "enviado" && cancelamentoEmAberto) || pagamentoReembolsado) detalhes.append(envio);
        else painelProximo = envio;
    }

    if (Array.isArray(pedido.historico) && pedido.historico.length > 0) {
        const historico = document.createElement("details");
        historico.className = "tracking-card tracking-history";
        const tituloHistorico = document.createElement("summary");
        tituloHistorico.textContent = "Histórico do pedido (" + pedido.historico.length + ")";
        const listaHistorico = document.createElement("div");
        listaHistorico.className = "tracking-history-list";

        listaHistorico.replaceChildren(...pedido.historico.map((evento) => {
            const linha = document.createElement("p");
            linha.textContent = `${formatarData(evento.criadoEm)} - ${evento.descricao}`;
            return linha;
        }));

        historico.append(tituloHistorico, listaHistorico);
        detalhes.append(historico);
    }

    const abertas = solicitacoes.filter(item => item.status !== "encerrada");
    const encerradas = solicitacoes.filter(item => item.status === "encerrada");
    trackingResult.append(resumo);
    if (!pagamentoReembolsado) {
        if (!pedidoCancelado) {
            const status = document.createElement("section");
            status.className = "tracking-steps";
            status.append(...etapas.map((etapa, indice) => criarEtapa(etapa.status === "enviado" && pedido.freteServicoId === "retirada" ? { ...etapa, titulo: "Pronto" } : etapa, indice, indiceAtual)));
            trackingResult.append(status);
        }
        trackingResult.append(painelProximo ?? criarProximaOrientacao(pedido, cancelamentoEmAberto, devolucaoEmAberto));
        if (!cancelamentoEmAberto && !devolucaoEmAberto && !pagamentoReembolsado) adicionarContatoEntrega(trackingResult, pedido);
    }
    if (abertas.length) trackingResult.append(criarAtendimentoPedido(pedido, abertas));
    trackingResult.append(detalhesRecolhiveis);
    if (encerradas.length) trackingResult.append(criarAtendimentoPedido(pedido, encerradas, true));
    if (!abertas.length) trackingResult.append(criarAtendimentoPedido(pedido, []));
}

async function buscarPedido(pedidoId) {
    const consulta = ++consultaAcompanhamento;
    setFeedback("Buscando pedido...");
    trackingResult.classList.add("hidden");

    try {
        let pedido = await apiFetch(`/pedidos/${pedidoId}/acompanhamento`);
        if (pedido.mercadoPago?.disponivel && pedido.mercadoPago.linkCriado) {
            try {
                await contaApi("/mercado-pago/pedidos/" + pedidoId + "/consultar", {});
                pedido = await apiFetch(`/pedidos/${pedidoId}/acompanhamento`);
            } catch { /* O botao Verificar pagamento permite tentar novamente sem esconder o pedido. */ }
        }
        if (consulta !== consultaAcompanhamento) return;
        renderizarPedido(pedido);
        const focoNaBusca = trackingBusca.contains(document.activeElement);
        trackingBusca.open = false;
        trackingBusca.querySelector("summary").textContent = "Buscar outro pedido";
        if (focoNaBusca) trackingResult.querySelector("h2")?.focus();
        setFeedback("");
    } catch (erro) {
        if (consulta === consultaAcompanhamento) {
            trackingBusca.open = true;
            setFeedback(erro.message, "error");
            if (erro.status === 401) location.assign(urlLoginPara("acompanhamento", "pedido=" + pedidoId));
        }
    }
}

trackingForm.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (!contaAcompanhamento) return;

    const pedidoId = Number(pedidoIdInput.value);

    if (!Number.isInteger(pedidoId) || pedidoId <= 0) {
        setFeedback("Informe um numero de pedido valido.", "error");
        return;
    }

    try {
        await buscarPedido(pedidoId);
    } catch (erro) {
        setFeedback(erro.message, "error");
    }
});

const pedidoUrl = new URLSearchParams(window.location.search).get("pedido");
if (contaAcompanhamento) {
    trackingBusca.classList.remove("hidden");
}
if (contaAcompanhamento && pedidoUrl !== null) {
    pedidoIdInput.value = pedidoUrl;
    trackingForm.requestSubmit();
}

// Ao voltar da aba do Mercado Pago, consulta novamente o pedido.
document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || !contaAcompanhamento || !pedidoIdInput.value) return;
    const pedidoId = Number(pedidoIdInput.value);
    if (Number.isSafeInteger(pedidoId) && pedidoId > 0) void buscarPedido(pedidoId);
});
