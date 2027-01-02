import { CHAVE_RASCUNHO_CHECKOUT, limparRascunhoCheckout, criarTentativaCheckout } from "./checkout-tentativa.js";
import { instalarBuscaCep, camposEnderecoConta, enderecoCompleto, validarCamposEndereco } from "./endereco.js";
import { contaApi, obterContaCliente } from "./conta-api.js";
import { aplicarConfiguracaoPublica } from "./configuracao.js";
import { criarQuadroPagamento } from "./pagamento.js";

void aplicarConfiguracaoPublica("Carrinho").then(config => {
    if (config.pagamento?.mercadoPagoTeste) {
        document.querySelector("#metodo-pagamento").textContent = "Mercado Pago · ambiente de teste";
        document.querySelector("#pagamento-orientacao").textContent = "Após criar o pedido, abra o Mercado Pago para testar com cartão de teste.";
    }
});

let contaClienteAtual = null;
let tentativaCheckout = null;
async function carregarContaCheckout() {
    contaClienteAtual = await obterContaCliente();
    const linkConta = document.querySelector("#checkout-conta-link");
    linkConta.hidden = !contaClienteAtual;
    if (contaClienteAtual) {
        const nome = (contaClienteAtual.cliente.nome ?? "").trim().split(/\s+/)[0];
        linkConta.textContent = nome || "Minha conta";
        linkConta.setAttribute("aria-label", "Minha conta · " + contaClienteAtual.cliente.nome);
    }
    salvarEnderecoButton.hidden = !contaClienteAtual;
    if (contaClienteAtual) {
        tentativaCheckout = criarTentativaCheckout(contaClienteAtual.cliente.id, apiFetch);
        for (const campo of ["nome","cpf","telefone","email","cep","endereco","numero","complemento","bairro","cidade","estado","referencia"]) {
            checkoutForm.elements[campo].value = contaClienteAtual.cliente[campo] ?? "";
        }
        checkoutForm.elements.email.value = contaClienteAtual.emailLogin;
        checkoutForm.elements.email.readOnly = true;
        checkoutForm.elements.cpf.readOnly = !!contaClienteAtual.cliente.cpf;
        document.querySelector("#checkout-contato").open = !contaClienteAtual.cliente.cpf;
        buscaEndereco.sincronizar();
        configurarDestinoEntrega();
    }
}

const checkoutForm = document.querySelector("#checkout-form");
const cartItems = document.querySelector("#cart-items");
const cartTotal = document.querySelector("#cart-total");
const paymentTotal = document.querySelector("#payment-total");
const paymentEntrega = document.querySelector("#payment-entrega");
const calcularFreteButton = document.querySelector("#calcular-frete");
const listaFretes = document.querySelector("#frete-opcoes");
const freteFeedback = document.querySelector("#frete-feedback");
let freteOpcoes = [];
let freteConsulta = 0;
let freteSubtotal;
let freteErro = "";
let checkoutInicializado = false;
let enviandoPedido = false;
function obterFreteSelecionado() { return freteOpcoes.find(f => f.token === listaFretes.querySelector("input:checked")?.value); }
function invalidarFrete() {
    freteConsulta++;
    freteOpcoes = [];
    freteSubtotal = undefined;
    freteErro = "";
    listaFretes.replaceChildren();
    listaFretes.hidden = true;
    document.querySelector("#consultar-entrega").hidden = true;
    calcularFreteButton.disabled = false;
    calcularFreteButton.textContent = "Calcular frete";
    freteFeedback.textContent = "";
    atualizarTotais();
    salvarRascunho();
}
const clearCartButton = document.querySelector("#clear-cart");
const feedback = document.querySelector("#store-feedback");
const orderNumber = document.querySelector("#order-number");
const orderStatus = document.querySelector("#order-status");
const trackingLink = document.querySelector("#tracking-link");
const stepTabs = Array.from(document.querySelectorAll("[data-step-target]"));
const stepPanels = Array.from(document.querySelectorAll("[data-step]"));

const cepInput = checkoutForm.elements.cep;
const buscaEndereco = instalarBuscaCep(checkoutForm, document.querySelector("#cep-feedback"), () => {
    atualizarResumoEndereco();
    salvarRascunho();
});
cepInput.addEventListener("input", invalidarFrete);
cepInput.addEventListener("change", invalidarFrete);

let enderecoAlternativo = {};
let enderecoPrincipal = {};
const destinoEntrega = document.querySelector("#endereco-entrega");
const avisoEndereco = document.querySelector("#endereco-entrega-aviso");
const camposEntrega = document.querySelector("#checkout-endereco-campos");
const resumoEndereco = document.querySelector("#checkout-endereco-resumo");
const salvarEnderecoButton = document.querySelector("#salvar-endereco-checkout");
const enderecoFeedback = document.querySelector("#endereco-checkout-feedback");
let destinoAnterior = "principal";

function lerEnderecoEntrega() {
    return Object.fromEntries(camposEnderecoConta.map(campo => [campo, checkoutForm.elements[campo].value.trim()]));
}

function preencherEndereco(dados) {
    for (const campo of camposEnderecoConta) {
        checkoutForm.elements[campo].value = typeof dados?.[campo] === "string" ? dados[campo] : "";
    }
    buscaEndereco.sincronizar();
}

function formatarEndereco(dados) {
    const cep = dados.cep.replace(/^(\d{5})(\d{3})$/, "$1-$2");
    return [dados.endereco + ", " + dados.numero, dados.complemento, dados.bairro,
        dados.cidade + " / " + dados.estado.toUpperCase(), "CEP " + cep].filter(Boolean).join(" · ");
}

function atualizarResumoEndereco() {
    const dados = lerEnderecoEntrega();
    resumoEndereco.hidden = !enderecoCompleto(dados);
    resumoEndereco.textContent = resumoEndereco.hidden ? "" : formatarEndereco(dados);
}

function configurarDestinoEntrega() {
    destinoEntrega.value = "principal";
    enderecoPrincipal = lerEnderecoEntrega();
    const completo = enderecoCompleto(enderecoPrincipal);
    camposEntrega.open = !completo;
    avisoEndereco.textContent = completo ? "" : "Salve o endereço na sua conta para usá-lo em próximas compras.";
    atualizarResumoEndereco();
}
function feedbackEndereco(texto, tipo = "") {
    enderecoFeedback.hidden = !texto;
    enderecoFeedback.textContent = texto;
    enderecoFeedback.className = `feedback ${tipo}`.trim();
}

salvarEnderecoButton.addEventListener("click", async () => {
    if (!contaClienteAtual || checkoutForm.inert || !validarEntrega()) return;
    const dados = lerEnderecoEntrega();
    const erros = validarCamposEndereco(dados);
    const primeiroCampo = Object.keys(erros)[0];
    if (primeiroCampo) {
        feedbackEndereco(erros[primeiroCampo], "error");
        checkoutForm.elements[primeiroCampo].focus();
        return;
    }

    if (destinoEntrega.value === "outro") {
        enderecoAlternativo = dados;
        feedbackEndereco("Endereço selecionado para este pedido.", "success");
    } else {
        checkoutForm.inert = true;
        feedbackEndereco("Salvando endereço…");
        try {
            const resposta = await contaApi("/conta/endereco", dados);
            contaClienteAtual.cliente = resposta.cliente;
            preencherEndereco(resposta.cliente);
            enderecoPrincipal = lerEnderecoEntrega();
            avisoEndereco.textContent = "";
            feedbackEndereco("Endereço salvo na sua conta.", "success");
        } catch (erro) {
            feedbackEndereco(erro.message, "error");
            return;
        } finally {
            checkoutForm.inert = false;
        }
    }
    camposEntrega.open = false;
    atualizarResumoEndereco();
    salvarRascunho();
    calcularFreteButton.focus();
});

camposEntrega.addEventListener("input", atualizarResumoEndereco);
camposEntrega.addEventListener("input", () => feedbackEndereco(""));
camposEntrega.addEventListener("change", atualizarResumoEndereco);
destinoEntrega.addEventListener("change", () => {
    if (!contaClienteAtual) return;
    if (destinoAnterior === "outro") enderecoAlternativo = lerEnderecoEntrega();
    if (destinoAnterior === "principal") enderecoPrincipal = lerEnderecoEntrega();
    const outro = destinoEntrega.value === "outro";
    const origem = outro ? enderecoAlternativo : enderecoPrincipal;
    preencherEndereco(origem); invalidarFrete();
    const completo = enderecoCompleto(origem);
    camposEntrega.open = outro || !completo;
    avisoEndereco.textContent = outro ? "Este endereço vale apenas para este pedido." :
        completo ? "" : "Salve o endereço na sua conta para usá-lo em próximas compras.";
    atualizarResumoEndereco();
    destinoAnterior = destinoEntrega.value;
    salvarEnderecoButton.textContent = outro ? "Usar este endereço" : "Salvar endereço";
    feedbackEndereco("");
});

const CHAVE_CARRINHO = "lojaJapaoCarrinho";
const ORDEM_ETAPAS = ["resumo", "entrega", "pagamento", "acompanhamento"];

let carrinho = carregarCarrinho();
let pedidoCriado = undefined;
let etapaAtual = "resumo";

function chaveDaCotacao() {
    return JSON.stringify([
        cepInput.value.replace(/\D/g, ""),
        ...Array.from(carrinho.values(), ({ produto, quantidade }) => [
            produto.id, quantidade, produto.entregaLocal, Number(produto.preco), Number(produto.pesoKg),
            produto.alturaCm, produto.larguraCm, produto.comprimentoCm
        ]).sort((a, b) => a[0] - b[0])
    ]);
}

function salvarRascunho() {
    if (!checkoutInicializado) return;
    try {
        if (!contaClienteAtual || !carrinho.size || pedidoCriado) {
            limparRascunhoCheckout();
            return;
        }
        const outro = destinoEntrega.value === "outro";
        const principal = outro ? enderecoPrincipal : lerEnderecoEntrega();
        const principalEditado = camposEnderecoConta.some(campo => principal[campo] !== (contaClienteAtual.cliente[campo] ?? ""));
        sessionStorage.setItem(CHAVE_RASCUNHO_CHECKOUT, JSON.stringify({
            clienteId: contaClienteAtual.cliente.id,
            etapa: etapaAtual,
            destino: destinoEntrega.value,
            editorAberto: camposEntrega.open,
            principal: principalEditado ? principal : null,
            alternativo: outro ? lerEnderecoEntrega() : enderecoAlternativo,
            observacao: checkoutForm.elements.observacao.value,
            cotacao: freteOpcoes.length ? {
                chave: chaveDaCotacao(), subtotal: freteSubtotal,
                opcoes: freteOpcoes, selecionada: obterFreteSelecionado()?.token
            } : null
        }));
    } catch { /* o carrinho continua funcionando sem rascunho */ }
}

function restaurarRascunho(restaurarCotacao = true) {
    let rascunho;
    try { rascunho = JSON.parse(sessionStorage.getItem(CHAVE_RASCUNHO_CHECKOUT) ?? "null"); }
    catch { return; }
    if (!contaClienteAtual || !carrinho.size || rascunho?.clienteId !== contaClienteAtual.cliente.id) return;

    enderecoPrincipal = rascunho.principal ?? enderecoPrincipal;
    enderecoAlternativo = rascunho.alternativo ?? {};
    const outro = rascunho.destino === "outro";
    destinoAnterior = destinoEntrega.value = outro ? "outro" : "principal";
    preencherEndereco(outro ? enderecoAlternativo : enderecoPrincipal);
    camposEntrega.open = rascunho.editorAberto === true || !enderecoCompleto(lerEnderecoEntrega());
    salvarEnderecoButton.textContent = outro ? "Usar este endereço" : "Salvar endereço";
    avisoEndereco.textContent = outro ? "Este endereço vale apenas para este pedido." :
        enderecoCompleto(contaClienteAtual.cliente) ? "" : "Salve o endereço na sua conta para usá-lo em próximas compras.";
    atualizarResumoEndereco();
    if (typeof rascunho.observacao === "string") checkoutForm.elements.observacao.value = rascunho.observacao;

    if (itemSemEntrega()) return;
    const cotacao = rascunho.cotacao;
    if (restaurarCotacao && cotacao?.chave === chaveDaCotacao() && Array.isArray(cotacao.opcoes)) {
        const validas = cotacao.opcoes.filter(opcao => opcao?.expiraEm > Date.now());
        if (validas.length) {
            exibirOpcoesFrete(validas, cotacao.subtotal, cotacao.selecionada);
        }
    }
    if (rascunho.etapa === "pagamento") {
        if (obterFreteSelecionado() && enderecoCompleto(lerEnderecoEntrega())) definirEtapa("pagamento");
        else {
            definirEtapa("entrega");
            freteFeedback.textContent = "Calcule e escolha o frete novamente para continuar.";
        }
    } else if (rascunho.etapa === "entrega") definirEtapa("entrega");
}

function formatarMoeda(valor) {
    return Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function setFeedback(mensagem, tipo = "") {
    feedback.textContent = mensagem;
    feedback.className = `feedback ${tipo}`.trim();
}

function obterTexto(formData, campo) {
    return String(formData.get(campo) ?? "").trim();
}

function obterTextoOpcional(formData, campo) {
    const texto = obterTexto(formData, campo);

    return texto === "" ? undefined : texto;
}

function carregarCarrinho() {
    try {
        const itens = JSON.parse(localStorage.getItem(CHAVE_CARRINHO) ?? "[]");

        if (!Array.isArray(itens)) {
            return new Map();
        }

        return new Map(
            itens
                .filter((item) => item?.produto?.id && Number.isInteger(item.quantidade) && item.quantidade > 0)
                .map((item) => [item.produto.id, item])
        );
    } catch {
        return new Map();
    }
}

function salvarCarrinho() {
    localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(Array.from(carrinho.values())));
}

async function apiFetch(caminho, opcoes = {}) {
    const headers = {
        ...(opcoes.body ? { "Content-Type": "application/json" } : {}),
        ...opcoes.headers
    };

    const resposta = await fetch(caminho, {
        ...opcoes,
        headers
    });

    const conteudo = await resposta.json().catch(() => undefined);

    if (!resposta.ok) {
        const erro = new Error(conteudo?.mensagem ?? "Nao foi possivel concluir a acao");
        erro.status = resposta.status;
        throw erro;
    }

    return conteudo;
}

function calcularTotal() {
    return Array.from(carrinho.values()).reduce((total, item) => {
        return total + Number(item.produto.preco) * item.quantidade;
    }, 0);
}

function sincronizarCarrinhoComProdutos(produtos) {
    let mudou = false;

    for (const [produtoId, item] of carrinho) {
        const produtoAtualizado = produtos.find((produto) => produto.id === produtoId);

        if (!produtoAtualizado || produtoAtualizado.estoque <= 0 || produtoAtualizado.tipoEnvio === "internacional_direto") {
            carrinho.delete(produtoId);
            mudou = true;
            continue;
        }

        const quantidade = Math.min(item.quantidade, produtoAtualizado.estoque);

        carrinho.set(produtoId, { produto: produtoAtualizado, quantidade });
        if (quantidade !== item.quantidade || item.produto.preco !== produtoAtualizado.preco) mudou = true;
    }

    if (mudou) {
        salvarCarrinho();
        setFeedback("Carrinho atualizado com o estoque atual.", "success");
    }
}

function definirEtapa(etapa) {
    etapaAtual = etapa;
    if (etapa === "pagamento") atualizarRevisaoPedido();

    stepPanels.forEach((panel) => {
        panel.classList.toggle("active", panel.dataset.step === etapa);
    });

    stepTabs.forEach((tab) => {
        const target = tab.dataset.stepTarget;
        const atual = target === etapa;
        tab.classList.toggle("active", atual);
        if (atual) tab.setAttribute("aria-current", "step");
        else tab.removeAttribute("aria-current");
        tab.disabled = pedidoCriado ? target !== "acompanhamento" : target === "acompanhamento";
    });
    salvarRascunho();
}

function etapaIndice(etapa) {
    return ORDEM_ETAPAS.indexOf(etapa);
}

function itemSemEntrega() {
    return Array.from(carrinho.values()).find(item => !item.produto.entregaLocal && item.produto.medidasEnvioPendentes?.length > 0);
}

function validarCarrinho() {
    const pendente = itemSemEntrega();
    if (pendente) {
        definirEtapa("resumo");
        setFeedback("Entrega indisponível para " + pendente.produto.nome + ". Remova o item para continuar.", "error");
        return false;
    }
    if (carrinho.size > 0) {
        return true;
    }

    definirEtapa("resumo");
    setFeedback("Adicione ao menos um produto ao carrinho.", "error");

    return false;
}

function validarEntrega() {
    if (buscaEndereco.buscando) {
        definirEtapa("entrega");
        feedbackEndereco("Aguarde a busca do endereço terminar.");
        return false;
    }
    const entrega = document.querySelector('[data-step="entrega"]');
    const campoInvalido = Array.from(entrega.querySelectorAll("input, select, textarea")).find((campo) => {
        return !campo.checkValidity();
    });

    if (!campoInvalido) {
        return true;
    }

    definirEtapa("entrega");
    campoInvalido.closest("details").open = true;
    setTimeout(() => campoInvalido.reportValidity());

    return false;
}

function validarFrete() {
    const frete = obterFreteSelecionado();
    if (frete && frete.expiraEm > Date.now()) {
        return true;
    }

    definirEtapa("entrega");
    if (frete) invalidarFrete();
    freteFeedback.textContent = frete ? "A cotação venceu. Calcule o frete novamente." :
        freteErro || (freteOpcoes.length ? "Selecione uma opção de entrega para continuar." : "Calcule e escolha o frete para continuar.");
    if (!calcularFreteButton.disabled) {
        setTimeout(() => (listaFretes.querySelector("input") ?? calcularFreteButton).focus());
    }
    return false;
}

function podeIrParaEtapa(etapa) {
    if (etapa === "acompanhamento") {
        return Boolean(pedidoCriado);
    }
    if (etapaIndice(etapa) >= etapaIndice("entrega") && !validarCarrinho()) {
        return false;
    }

    if (etapa !== "resumo" && !contaClienteAtual) {
        location.assign("/loja/conta?voltar=entrega");
        return false;
    }
    if (etapa === "pagamento" && (!validarEntrega() || !validarFrete())) {
        return false;
    }

    return true;
}

function navegarEtapa(etapa) {
    if (podeIrParaEtapa(etapa)) {
        definirEtapa(etapa);
        document.querySelector('[data-step="' + etapa + '"] h2')?.focus();
        setFeedback("");
    }
}

function contatoEntrega(id, telefone, mensagem) {
    const link = document.querySelector(id);
    link.hidden = !/^[1-9]\d{9,10}$/.test(telefone ?? "");
    if (!link.hidden) link.href = "https://wa.me/55" + telefone + "?text=" + encodeURIComponent(mensagem);
}

function prazoFrete(frete) {
    if (frete.ambiente === "local") return frete.servicoId === "retirada"
        ? "Agende pelo WhatsApp."
        : "Raio estimado pelo CEP. Horário a combinar.";
    return frete.prazoDias + (frete.prazoDias === 1 ? " dia útil" : " dias úteis");
}

function atualizarRevisaoPedido() {
    const itens = Array.from(carrinho.values(), ({produto, quantidade}) => {
        const linha = document.createElement("li");
        const nome = document.createElement("span");
        nome.textContent = quantidade + " × " + produto.nome;
        const valor = document.createElement("strong");
        valor.textContent = formatarMoeda(Number(produto.preco) * quantidade);
        linha.append(criarMiniaturaProduto(produto), nome, valor);
        return linha;
    });
    document.querySelector("#payment-items").replaceChildren(...itens);
    const endereco = lerEnderecoEntrega();
    document.querySelector("#payment-address").textContent = formatarEndereco(endereco)
        + (endereco.referencia ? " · Referência: " + endereco.referencia : "");
    const frete = obterFreteSelecionado();
    if (frete.ambiente === "local") {
        if (frete.servicoId === "retirada") document.querySelector("#payment-address").textContent = "Retirada na loja";
        paymentEntrega.textContent = frete.servico + " · " + prazoFrete(frete);
        return;
    }
    paymentEntrega.textContent = frete.transportadora + " · " + frete.servico + " · "
        + prazoFrete(frete) + " após a postagem" + (frete.ambiente === "sandbox" ? " (simulação)" : "");
}

function atualizarTotais() {
    const subtotal = freteSubtotal ?? calcularTotal();
    const frete = obterFreteSelecionado();
    cartTotal.textContent = formatarMoeda(calcularTotal());
    document.querySelector("#frete-subtotal").textContent = formatarMoeda(subtotal);
    document.querySelector("#frete-valor").textContent = frete ? formatarMoeda(frete.valor) : "A calcular";
    const total = frete ? formatarMoeda(subtotal + frete.valor) : "Selecione a entrega";
    document.querySelector("#frete-total").textContent = total;
    paymentTotal.textContent = total;
    document.querySelector("#payment-subtotal").textContent = formatarMoeda(subtotal);
    document.querySelector("#payment-shipping").textContent = frete ? formatarMoeda(frete.valor) : "A calcular";
}

function alterarQuantidade(produtoId, novaQuantidade) {
    const item = carrinho.get(produtoId);

    if (!item) {
        return;
    }

    if (novaQuantidade <= 0) {
        carrinho.delete(produtoId);
    } else {
        carrinho.set(produtoId, {
            ...item,
            quantidade: Math.min(novaQuantidade, item.produto.estoque)
        });
    }

    salvarCarrinho();
    renderizarCarrinho();
}

function criarMiniaturaProduto(produto) {
    const caixa = document.createElement("div");
    caixa.className = "checkout-item-image";
    caixa.setAttribute("aria-hidden", "true");
    const mostrarIniciais = () => { caixa.textContent = produto.nome.slice(0, 2).toUpperCase(); };
    if (produto.imagemUrl) {
        const imagem = document.createElement("img");
        imagem.alt = "";
        imagem.addEventListener("error", mostrarIniciais, { once: true });
        imagem.src = produto.imagemUrl;
        caixa.append(imagem);
    } else {
        mostrarIniciais();
    }
    return caixa;
}

function criarLinhaCarrinho(item) {
    const { produto, quantidade } = item;
    const linha = document.createElement("article");
    linha.className = "cart-item checkout-cart-item";

    const imagemBox = criarMiniaturaProduto(produto);

    const info = document.createElement("div");

    const titulo = document.createElement("p");
    titulo.className = "cart-item-title";
    titulo.textContent = produto.nome;

    const detalhe = document.createElement("p");
    detalhe.className = "cart-item-detail";
    detalhe.textContent = `${formatarMoeda(produto.preco)} cada`;

    const semEntrega = !produto.entregaLocal && produto.medidasEnvioPendentes?.length > 0;
    detalhe.hidden = quantidade === 1 && !semEntrega;
    info.append(titulo, detalhe);
    if (semEntrega) {
        const remover = document.createElement("button");
        remover.type = "button";
        remover.className = "ghost-button";
        remover.textContent = "Remover item";
        remover.setAttribute("aria-label", "Remover " + produto.nome);
        remover.addEventListener("click", () => {
            alterarQuantidade(produto.id, 0);
            setFeedback("");
        });
        detalhe.textContent = quantidade + " un. · Entrega indisponível";
        info.append(remover);
    }

    const controles = document.createElement("div");
    controles.className = "quantity-controls";

    const diminuir = document.createElement("button");
    diminuir.type = "button";
    diminuir.className = "ghost-button square-button";
    diminuir.textContent = "−";
    diminuir.setAttribute("aria-label", (quantidade === 1 ? "Remover " : "Diminuir quantidade de ") + produto.nome);
    diminuir.addEventListener("click", () => alterarQuantidade(produto.id, quantidade - 1));

    const quantidadeTexto = document.createElement("strong");
    quantidadeTexto.textContent = String(quantidade);

    const aumentar = document.createElement("button");
    aumentar.type = "button";
    aumentar.className = "ghost-button square-button";
    aumentar.textContent = "+";
    aumentar.setAttribute("aria-label", "Aumentar quantidade de " + produto.nome);
    aumentar.disabled = quantidade >= produto.estoque;
    aumentar.addEventListener("click", () => alterarQuantidade(produto.id, quantidade + 1));

    controles.append(diminuir, quantidadeTexto, aumentar);

    const subtotal = document.createElement("strong");
    subtotal.className = "cart-subtotal";
    subtotal.textContent = formatarMoeda(Number(produto.preco) * quantidade);

    if (semEntrega) controles.classList.toggle("hidden", true);
    linha.append(imagemBox, info, controles, subtotal);

    return linha;
}

function renderizarCarrinho() {
    invalidarFrete();
    const itens = Array.from(carrinho.values());
    const botaoAvancar = document.querySelector('[data-next-step="entrega"]');

    if (itens.length === 0) {
        cartItems.innerHTML = `<div class="empty-state">Seu carrinho está vazio.</div>`;
    } else {
        cartItems.replaceChildren(...itens.map(criarLinhaCarrinho));
    }

    const vazio = itens.length === 0;
    botaoAvancar.disabled = Boolean(itemSemEntrega());
    botaoAvancar.hidden = clearCartButton.hidden = vazio;
    botaoAvancar.textContent = contaClienteAtual ? "Continuar para entrega" : "Entrar ou criar conta";
    document.querySelector("#empty-cart-link").hidden = !vazio;
    const dica = document.querySelector("#cart-hint");
    dica.hidden = vazio;
    dica.textContent = botaoAvancar.disabled ? "Remova os itens com entrega indisponível para continuar." :
        contaClienteAtual ? "Escolha como receber na próxima etapa." :
        "Entre para calcular o frete. Seus produtos ficam guardados no carrinho.";

    atualizarTotais();
}

function renderizarPedidoCriado(pedido) {
    paymentTotal.textContent = formatarMoeda(pedido.total);
    orderNumber.textContent = `Pedido #${pedido.id}`;
    const status = pedido.envioPausadoPorCancelamento ? "Cancelamento em análise" :
        pedido.status === "pendente" ? "Aguardando pagamento" : pedido.status;
    const entrega = pedido.freteAmbiente === "local" ? pedido.freteServico :
        pedido.freteTransportadora + " / " + pedido.freteServico + ": " + pedido.fretePrazoDias + " dias úteis após a postagem." +
        (pedido.freteAmbiente === "sandbox" ? " SIMULACAO DE FRETE." : "");
    orderStatus.textContent = status + " · Produtos " + formatarMoeda(pedido.subtotalProdutos) + " + frete " +
        formatarMoeda(pedido.freteValor) + " = " + formatarMoeda(pedido.total) + " · " + entrega;
    contatoEntrega("#agendar-retirada", pedido.freteServicoId === "retirada" ? pedido.whatsappLoja : null,
        "Olá! Gostaria de combinar a retirada do pedido #" + pedido.id + ".");
    const quadroPix = pedido.envioPausadoPorCancelamento ? null : criarQuadroPagamento(pedido);
    document.querySelector("#order-pix").replaceChildren(...(quadroPix ? [quadroPix] : []));
    trackingLink.href = `/loja/acompanhamento?pedido=${pedido.id}`;
    trackingLink.textContent = `Acompanhar pedido #${pedido.id}`;
}

async function carregarProdutos() {
    const itens = await Promise.all(Array.from(carrinho.keys(), async id => {
        try {
            return await apiFetch("/produtos/" + encodeURIComponent(id));
        } catch (erro) {
            if (erro.status === 404) return null;
            throw erro;
        }
    }));
    sincronizarCarrinhoComProdutos(itens.filter(Boolean));
    renderizarCarrinho();
}

calcularFreteButton.addEventListener("click", async () => {
    if (!contaClienteAtual || !validarCarrinho() || !validarEntrega()) return;
    invalidarFrete();
    const consulta = freteConsulta;
    calcularFreteButton.disabled = true;
    freteFeedback.textContent = "Consultando opções de entrega…";
    try {
        const resposta = await apiFetch("/fretes/cotacao", {method:"POST",body:JSON.stringify({cep:cepInput.value,itens:Array.from(carrinho.values()).map(i=>({produtoId:i.produto.id,quantidade:i.quantidade}))})});
        if (consulta !== freteConsulta) return;
        if (Math.round(calcularTotal() * 100) !== Math.round(resposta.subtotalProdutos * 100)) {
            throw new Error("O valor dos produtos mudou. Atualize a página e confira o carrinho antes de continuar.");
        }
        exibirOpcoesFrete(resposta.opcoes, resposta.subtotalProdutos);
        salvarRascunho();
    } catch (erro) {
        if (consulta === freteConsulta) {
            freteErro = erro.message;
            freteFeedback.textContent = freteErro;
        }
    } finally {
        if (consulta === freteConsulta) calcularFreteButton.disabled = false;
    }
});
function exibirOpcoesFrete(opcoes, subtotal, selecionada) {
    freteOpcoes = opcoes;
    freteSubtotal = subtotal;
    listaFretes.replaceChildren(...opcoes.map(frete => {
        const opcao = document.createElement("label");
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "frete";
        radio.value = frete.token;
        radio.checked = frete.token === selecionada;
        const servico = document.createElement("span");
        servico.textContent = frete.ambiente === "local" ? frete.servico : frete.transportadora + " · " + frete.servico;
        const prazo = document.createElement("small");
        prazo.textContent = prazoFrete(frete)
            + (frete.ambiente === "sandbox" ? " (simulação)" : "");
        const preco = document.createElement("strong");
        preco.textContent = frete.servicoId === "retirada" ? "Grátis" : formatarMoeda(frete.valor);
        opcao.append(radio, servico, preco, prazo);
        return opcao;
    }));
    listaFretes.hidden = false;
    calcularFreteButton.textContent = "Recalcular";
    const retirada = opcoes.find(opcao => opcao.servicoId === "retirada");
    const consultar = retirada && opcoes.length === 1;
    freteFeedback.textContent = consultar
        ? retirada.motivoConsulta === "fora_do_raio"
            ? "Este CEP fica além de 10 km. Consulte a entrega pelo WhatsApp ou escolha a retirada gratuita."
            : "Não foi possível calcular a distância. Tente novamente, consulte a entrega pelo WhatsApp ou escolha a retirada gratuita."
        : retirada ? ""
        : "Escolha uma opção. O prazo começa após a postagem.";
    contatoEntrega("#consultar-entrega", consultar ? retirada.whatsapp : null,
        "Olá! Gostaria de consultar a entrega para o CEP " + cepInput.value + ".");
    atualizarTotais();
}
listaFretes.addEventListener("change", () => {
    atualizarTotais();
    salvarRascunho();
});
checkoutForm.addEventListener("input", salvarRascunho);
checkoutForm.addEventListener("change", salvarRascunho);

function mostrarPedidoCheckout(pedido) {
    pedidoCriado = pedido;
    renderizarPedidoCriado(pedido);
    definirEtapa("acompanhamento");
    setTimeout(() => orderNumber.focus());
}

function concluirPedidoCheckout(pedido) {
    pedidoCriado = pedido;
    carrinho.clear();
    let carrinhoSalvo = true;
    try { salvarCarrinho(); } catch { carrinhoSalvo = false; }
    renderizarCarrinho();
    checkoutForm.reset();
    mostrarPedidoCheckout(pedido);
    const mensagem = pedido.envioPausadoPorCancelamento ? "Acompanhe a solicitação de cancelamento antes de pagar." :
        pedido.status === "pendente" ? "Aguardando pagamento. Confira as instrucoes abaixo." : "Confira o status atualizado no acompanhamento.";
    setFeedback(`Pedido ${pedido.id} ${pedido.reutilizado ? "recuperado" : "criado"}. ${mensagem}` +
        (!carrinhoSalvo ? " Anote o numero do pedido: o navegador nao conseguiu atualizar o carrinho. Nao refaca a compra." : ""), "success");
    if (carrinhoSalvo) tentativaCheckout.concluir();
}

function confirmarCriacaoPedido(frete) {
    const dialogo = document.querySelector("#confirmar-pedido");
    const retirada = frete.servicoId === "retirada";
    document.querySelector("#confirmar-entrega").textContent = retirada ? "Retirada gratuita na loja" :
        [frete.ambiente === "local" ? "" : frete.transportadora, frete.servico, formatarMoeda(frete.valor)].filter(Boolean).join(" · ");
    document.querySelector("#confirmar-endereco").textContent = retirada
        ? "Combine o horário pelo WhatsApp." : formatarEndereco(lerEnderecoEntrega());
    document.querySelector("#confirmar-total").textContent = paymentTotal.textContent;
    dialogo.returnValue = "";
    return new Promise(resolve => {
        dialogo.onclose = () => resolve(dialogo.returnValue === "confirmar");
        dialogo.showModal();
    });
}

async function finalizarPedido(evento) {
    evento.preventDefault();
    if (!contaClienteAtual) { setFeedback("Entre na sua conta para finalizar a compra.", "error"); document.querySelector("#checkout-conta-link").focus(); return; }

    if (enviandoPedido || pedidoCriado) return;
    enviandoPedido = true;
    checkoutForm.inert = true;
    try {
        const existente = await tentativaCheckout.recuperar();
        if (existente) { concluirPedidoCheckout(existente); return; }
        if (!validarCarrinho() || !validarEntrega() || !validarFrete()) {
            return;
        }

        const frete = obterFreteSelecionado();
        if (!await confirmarCriacaoPedido(frete)) {
            checkoutForm.inert = false;
            document.querySelector("#revisar-pedido").focus();
            return;
        }
        if (!validarFrete()) return;
        const itensPedido = Array.from(carrinho.values()).map(i=>({produtoId:i.produto.id,quantidade:i.quantidade}));
        const formData = new FormData(checkoutForm);
        const telefonePedido = obterTexto(formData, "telefone");

        setFeedback("Enviando pedido...");

        const pedido = await tentativaCheckout.enviar({
                cliente: {
                    nome: obterTexto(formData, "nome"),
                    cpf: obterTexto(formData, "cpf"),
                    telefone: telefonePedido,
                    email: obterTextoOpcional(formData, "email"),
                    cep: obterTexto(formData, "cep"),
                    endereco: obterTexto(formData, "endereco"),
                    numero: obterTexto(formData, "numero"),
                    complemento: obterTextoOpcional(formData, "complemento"),
                    bairro: obterTexto(formData, "bairro"),
                    cidade: obterTexto(formData, "cidade"),
                    estado: obterTexto(formData, "estado").toUpperCase(),
                    referencia: obterTextoOpcional(formData, "referencia")
                },
                observacao: obterTextoOpcional(formData, "observacao"),
                freteToken: frete.token,
                enderecoEntrega: destinoEntrega.value,
                itens: itensPedido
        });

        concluirPedidoCheckout(pedido);
    } catch (erro) {
        setFeedback(erro.message, "error");
    } finally {
        enviandoPedido = false;
        checkoutForm.inert = false;
    }
}

stepTabs.forEach((tab) => {
    tab.addEventListener("click", () => navegarEtapa(tab.dataset.stepTarget));
});

document.querySelectorAll("[data-next-step]").forEach((button) => {
    button.addEventListener("click", () => navegarEtapa(button.dataset.nextStep));
});

document.querySelectorAll("[data-previous-step]").forEach((button) => {
    button.addEventListener("click", () => navegarEtapa(button.dataset.previousStep));
});

clearCartButton.addEventListener("click", () => {
    carrinho.clear();
    salvarCarrinho();
    renderizarCarrinho();
    setFeedback("Carrinho limpo.");
});

checkoutForm.addEventListener("submit", (evento) => {
    if (etapaAtual === "pagamento") {
        void finalizarPedido(evento);
    } else {
        evento.preventDefault();
    }
});

checkoutForm.inert = true;
try {
    await carregarContaCheckout();
    const recuperado = tentativaCheckout ? await tentativaCheckout.recuperar() : null;
    const concluido = !recuperado && !carrinho.size ? await tentativaCheckout?.recuperarConcluido() : null;
    if (recuperado) concluirPedidoCheckout(recuperado);
    else if (concluido) mostrarPedidoCheckout(concluido);
    else {
        await carregarProdutos();
        restaurarRascunho();
        if (location.hash === "#entrega" && contaClienteAtual) {
            history.replaceState(history.state, "", location.pathname + location.search);
            if (carrinho.size && !itemSemEntrega() && etapaAtual === "resumo") definirEtapa("entrega");
        }
    }
    checkoutInicializado = true;
    salvarRascunho();
} catch (erro) {
    renderizarCarrinho();
    restaurarRascunho(false);
    setFeedback(erro.message, "error");
} finally {
    checkoutForm.inert = false;
    checkoutInicializado = true;
}
