import { contaApi, exigirContaNaPagina, urlLoginPara } from "./conta-api.js";
import { lerUltimoPedido, salvarUltimoPedido, montarAtalhoUltimoPedido } from "./pedido-sessao.js";
import { aplicarConfiguracaoPublica } from "./configuracao.js";
import { criarQuadroPagamento } from "./pagamento.js";

void aplicarConfiguracaoPublica("Acompanhamento");
const contaAcompanhamento = await exigirContaNaPagina("acompanhamento").catch(erro => {
    document.querySelector("#tracking-feedback").textContent = erro.message;
    return null;
});

const trackingForm = document.querySelector("#tracking-form");
const pedidoIdInput = document.querySelector("#pedido-id");
const trackingResult = document.querySelector("#tracking-result");
const trackingFeedback = document.querySelector("#tracking-feedback");
let consultaAcompanhamento = 0;
function atualizarAtalhoPedido() {
    montarAtalhoUltimoPedido(document.querySelector("#ultimo-pedido"), () => {
        consultaAcompanhamento++;
        pedidoIdInput.value = "";
        trackingResult.replaceChildren();
        trackingResult.classList.add("hidden");
        document.querySelector("#ultimo-pedido-detalhes").classList.add("hidden");
        setFeedback("Atalho removido. Seu pedido continua registrado na loja.");
    });
    document.querySelector("#ultimo-pedido-detalhes").classList.toggle("hidden", document.querySelector("#ultimo-pedido").classList.contains("hidden"));
}

const etapas = [
    {
        status: "pendente",
        titulo: "Recebido"
    },
    {
        status: "pago",
        titulo: "Pagamento"
    },
    {
        status: "enviado",
        titulo: "Enviado"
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

function criarEtapa(etapa, indice, indiceAtual, pedidoCancelado) {
    const item = document.createElement("article");
    item.className = "tracking-step";

    if (pedidoCancelado) {
        item.classList.add("muted");
    } else if (indice <= indiceAtual) {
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

function renderizarPedido(pedido) {
    const indiceAtual = obterIndiceStatus(pedido.status);
    const pedidoCancelado = pedido.status === "cancelado";

    trackingResult.classList.remove("hidden");
    trackingResult.replaceChildren();

    const resumo = document.createElement("section");
    resumo.className = "tracking-summary";

    const titulo = document.createElement("div");
    const numero = document.createElement("p"); numero.className = "eyebrow"; numero.textContent = "Pedido #" + pedido.pedidoId;
    const mensagem = document.createElement("h2"); mensagem.textContent = pedido.mensagem;
    const meta = document.createElement("p"); meta.className = "tracking-meta";
    meta.textContent = "Criado em " + formatarData(pedido.criadoEm) + " · " + pedido.cliente.nome;
    titulo.append(numero, mensagem, meta);

    const total = document.createElement("strong");
    total.className = "tracking-total";
    total.textContent = formatarMoeda(pedido.total);

    resumo.append(titulo, total);

    const status = document.createElement("section");
    status.className = "tracking-steps";
    status.replaceChildren(...etapas.map((etapa, indice) => {
        return criarEtapa(etapa, indice, indiceAtual, pedidoCancelado);
    }));

    if (pedidoCancelado) {
        const cancelado = document.createElement("article");
        cancelado.className = "tracking-canceled";
        cancelado.textContent = "Pedido cancelado";
        status.append(cancelado);
    }

    const detalhes = document.createElement("section");
    detalhes.className = "tracking-details";

    const pagamento = document.createElement("article");
    pagamento.className = "tracking-card";
    const rotuloPagamento = document.createElement("p"); rotuloPagamento.className = "eyebrow"; rotuloPagamento.textContent = "Pagamento";
    const tituloPagamento = document.createElement("h3");
    tituloPagamento.textContent = pedido.pagamento.status === "aprovado" ? "Pagamento confirmado" : pedidoCancelado ? "Pedido cancelado" : "Aguardando confirmação";
    const metodoPagamento = document.createElement("p");
    metodoPagamento.textContent = pedido.pagamento.metodo ? "Forma de pagamento: " + pedido.pagamento.metodo : pedidoCancelado ? "Consulte a loja se precisar de ajuda com o pagamento." : "A loja confirmará o recebimento do pagamento.";
    pagamento.append(rotuloPagamento, tituloPagamento, metodoPagamento);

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
    const quadroPix = criarQuadroPagamento(pedido);
    if (quadroPix) { quadroPix.classList.add("tracking-pix"); detalhes.append(quadroPix); }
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
        const prazo = pedido.fretePrazoDias == null ? "" : " - " + pedido.fretePrazoDias + " dias uteis apos postagem";
        descricao.textContent = pedido.freteTransportadora + " / " + pedido.freteServico + " - " + formatarMoeda(pedido.freteValor) + prazo + (pedido.freteAmbiente === "sandbox" ? " (SIMULACAO)" : "");
        frete.append(titulo, descricao); detalhes.append(frete);
    }


    if (pedido.status === "enviado") {
        const envio = document.createElement("article");
        envio.className = "tracking-card tracking-shipment";
        const tituloEnvio = document.createElement("h3");
        tituloEnvio.textContent = "Rastreio do envio";
        const transportadora = document.createElement("p");
        const codigo = document.createElement("p");
        codigo.className = "tracking-code";
        const orientacao = document.createElement("p");
        if (pedido.rastreio) {
            transportadora.textContent = "Transportadora: " + pedido.rastreio.transportadora;
            codigo.textContent = pedido.rastreio.codigo;
            orientacao.textContent = "Use este código no site da transportadora para consultar a entrega.";
            const linkRastreio = criarLinkRastreio(pedido.rastreio);
            envio.append(tituloEnvio, transportadora, codigo, orientacao);

            if (linkRastreio) {
                envio.append(linkRastreio);
            }
        } else {
            orientacao.textContent = "O código de rastreio ainda não foi informado. Consulte novamente mais tarde.";
            envio.append(tituloEnvio, transportadora, codigo, orientacao);
        }
        detalhes.prepend(envio);
    }

    if (Array.isArray(pedido.historico) && pedido.historico.length > 0) {
        const historico = document.createElement("article");
        historico.className = "tracking-card tracking-history";
        const tituloHistorico = document.createElement("div");
        tituloHistorico.innerHTML = `
            <p class="eyebrow">Historico</p>
            <h3>Linha do tempo</h3>
        `;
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

    trackingResult.append(resumo, status, detalhes);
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
        salvarUltimoPedido(pedidoId);
        atualizarAtalhoPedido();
        setFeedback("Pedido encontrado.", "success");
    } catch (erro) {
        if (consulta === consultaAcompanhamento) {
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
const ultimoPedido = lerUltimoPedido();
if (contaAcompanhamento) {
    trackingForm.classList.remove("hidden");
    atualizarAtalhoPedido();
}
// Um link para outro pedido prevalece sobre o atalho salvo.
if (contaAcompanhamento && (pedidoUrl !== null || ultimoPedido)) {
    pedidoIdInput.value = pedidoUrl ?? String(ultimoPedido.id);
    trackingForm.requestSubmit();
}

// Ao voltar da aba do Mercado Pago, consulta novamente o pedido.
document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || !contaAcompanhamento || !pedidoIdInput.value) return;
    const pedidoId = Number(pedidoIdInput.value);
    if (Number.isSafeInteger(pedidoId) && pedidoId > 0) void buscarPedido(pedidoId);
});
