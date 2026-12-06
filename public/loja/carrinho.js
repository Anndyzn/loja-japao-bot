import { criarTentativaCheckout } from "./checkout-tentativa.js";
import { instalarBuscaCep, camposEnderecoConta, enderecoCompleto } from "./endereco.js";
import { obterContaCliente } from "./conta-api.js";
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
    const aviso = document.querySelector("#checkout-conta-aviso");
    aviso.textContent = contaClienteAtual ? "Comprando como " + contaClienteAtual.cliente.nome : "Entre ou crie sua conta para finalizar. Seus produtos continuam no carrinho.";
    const linkConta = document.querySelector("#checkout-conta-link");
    linkConta.textContent = contaClienteAtual ? "Minha conta" : "Entrar ou criar conta";
    linkConta.href = contaClienteAtual ? "/loja/conta" : "/loja/conta?voltar=carrinho";
    if (contaClienteAtual) {
        tentativaCheckout = criarTentativaCheckout(contaClienteAtual.cliente.id, apiFetch);
        for (const campo of ["nome","cpf","telefone","email","cep","endereco","numero","complemento","bairro","cidade","estado","referencia"]) {
            checkoutForm.elements[campo].value = contaClienteAtual.cliente[campo] ?? "";
        }
        checkoutForm.elements.email.value = contaClienteAtual.emailLogin;
        checkoutForm.elements.email.readOnly = true;
        checkoutForm.elements.cpf.readOnly = !!contaClienteAtual.cliente.cpf;
        buscaEndereco.sincronizar();
        configurarDestinoEntrega();
    }
}

const checkoutForm = document.querySelector("#checkout-form");
const cartItems = document.querySelector("#cart-items");
const cartTotal = document.querySelector("#cart-total");
const checkoutTotal = document.querySelector("#checkout-total");
const paymentTotal = document.querySelector("#payment-total");
const paymentEntrega = document.querySelector("#payment-entrega");
const calcularFreteButton = document.querySelector("#calcular-frete");
const freteSelect = document.querySelector("#frete-opcoes");
const freteFeedback = document.querySelector("#frete-feedback");
let freteOpcoes = [];
let freteConsulta = 0;
let freteSubtotal;
let freteErro = "";
let enviandoPedido = false;
function obterFreteSelecionado() { return freteOpcoes.find(f => f.token === freteSelect.value); }
function invalidarFrete() {
    freteConsulta++;
    freteOpcoes = [];
    freteSubtotal = undefined;
    freteErro = "";
    freteSelect.replaceChildren(new Option("Calcule o frete", ""));
    freteSelect.disabled = true;
    calcularFreteButton.disabled = false;
    freteFeedback.textContent = "Calcule o frete para ver as opções.";
    atualizarTotais();
}
const clearCartButton = document.querySelector("#clear-cart");
const feedback = document.querySelector("#store-feedback");
const orderNumber = document.querySelector("#order-number");
const orderStatus = document.querySelector("#order-status");
const trackingLink = document.querySelector("#tracking-link");
const stepTabs = Array.from(document.querySelectorAll("[data-step-target]"));
const stepPanels = Array.from(document.querySelectorAll("[data-step]"));

const cepInput = checkoutForm.elements.cep;
const buscaEndereco = instalarBuscaCep(checkoutForm, document.querySelector("#cep-feedback"));
cepInput.addEventListener("input", invalidarFrete);
cepInput.addEventListener("change", invalidarFrete);

let enderecoAlternativo = {};
let enderecoPrincipal = {};
const destinoEntrega = document.querySelector("#endereco-entrega");
const avisoEndereco = document.querySelector("#endereco-entrega-aviso");
const camposEntrega = document.querySelector("#checkout-endereco-campos");
const resumoEndereco = document.querySelector("#checkout-endereco-resumo");
let destinoAnterior = "principal";

function lerEnderecoEntrega() {
    return Object.fromEntries(camposEnderecoConta.map(campo => [campo, checkoutForm.elements[campo].value.trim()]));
}

function atualizarResumoEndereco() {
    const dados = lerEnderecoEntrega();
    const completo = enderecoCompleto(dados);
    resumoEndereco.hidden = !completo;
    resumoEndereco.textContent = completo
        ? [dados.endereco + ", " + dados.numero, dados.complemento, dados.bairro, dados.cidade + " / " + dados.estado, "CEP " + dados.cep].filter(Boolean).join(" · ")
        : "";
}

function configurarDestinoEntrega() {
    destinoEntrega.value = "principal";
    enderecoPrincipal = { ...contaClienteAtual.cliente };
    const completo = enderecoCompleto(enderecoPrincipal);
    camposEntrega.open = !completo;
    avisoEndereco.textContent = completo ? "" : "Preencha o endereço. Ele será salvo ao concluir a compra.";
    atualizarResumoEndereco();
}
camposEntrega.addEventListener("input", atualizarResumoEndereco);
camposEntrega.addEventListener("change", atualizarResumoEndereco);
destinoEntrega.addEventListener("change", () => {
    if (!contaClienteAtual) return;
    if (destinoAnterior === "outro") enderecoAlternativo = lerEnderecoEntrega();
    if (destinoAnterior === "principal") enderecoPrincipal = lerEnderecoEntrega();
    const outro = destinoEntrega.value === "outro";
    const origem = outro ? enderecoAlternativo : enderecoPrincipal;
    for (const campo of camposEnderecoConta) checkoutForm.elements[campo].value = origem[campo] ?? "";
    buscaEndereco.sincronizar(); invalidarFrete();
    const completo = enderecoCompleto(origem);
    camposEntrega.open = outro || !completo;
    avisoEndereco.textContent = outro ? "Este endereço vale apenas para este pedido." :
        completo ? "" : "Preencha o endereço. Ele será salvo ao concluir a compra.";
    atualizarResumoEndereco();
    destinoAnterior = destinoEntrega.value;
});

const CHAVE_CARRINHO = "lojaJapaoCarrinho";
const ORDEM_ETAPAS = ["resumo", "entrega", "pagamento", "acompanhamento"];

let carrinho = carregarCarrinho();
let pedidoCriado = undefined;
let etapaAtual = "resumo";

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

        if (quantidade !== item.quantidade || item.produto.preco !== produtoAtualizado.preco) {
            carrinho.set(produtoId, {
                produto: produtoAtualizado,
                quantidade
            });
            mudou = true;
        }
    }

    if (mudou) {
        salvarCarrinho();
        setFeedback("Carrinho atualizado com o estoque atual.", "success");
    }
}

function definirEtapa(etapa) {
    etapaAtual = etapa;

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
}

function etapaIndice(etapa) {
    return ORDEM_ETAPAS.indexOf(etapa);
}

function validarCarrinho() {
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
        mostrarFeedbackCep("Aguarde a busca do endereço terminar.");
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
    camposEntrega.open = true;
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
        setTimeout(() => (freteSelect.disabled ? calcularFreteButton : freteSelect).focus());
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

function atualizarTotais() {
    const subtotal = freteSubtotal ?? calcularTotal();
    const frete = obterFreteSelecionado();
    cartTotal.textContent = formatarMoeda(calcularTotal());
    document.querySelector("#frete-subtotal").textContent = formatarMoeda(subtotal);
    document.querySelector("#frete-valor").textContent = frete ? formatarMoeda(frete.valor) : "A calcular";
    checkoutTotal.textContent = frete ? formatarMoeda(subtotal + frete.valor) : formatarMoeda(subtotal) + " + frete";
    const total = frete ? formatarMoeda(subtotal + frete.valor) : "Selecione a entrega";
    document.querySelector("#frete-total").textContent = total;
    paymentTotal.textContent = total;
    paymentEntrega.textContent = frete ? frete.transportadora + " / " + frete.servico + " · frete " + formatarMoeda(frete.valor) : "";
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

function criarLinhaCarrinho(item) {
    const { produto, quantidade } = item;
    const linha = document.createElement("article");
    linha.className = "cart-item checkout-cart-item";

    const imagemBox = document.createElement("div");
    imagemBox.className = "checkout-item-image";

    if (produto.imagemUrl) {
        const imagem = document.createElement("img");
        imagem.src = produto.imagemUrl;
        imagem.alt = produto.nome;
        imagemBox.append(imagem);
    } else {
        imagemBox.textContent = produto.nome.slice(0, 2).toUpperCase();
    }

    const info = document.createElement("div");

    const titulo = document.createElement("p");
    titulo.className = "cart-item-title";
    titulo.textContent = produto.nome;

    const detalhe = document.createElement("p");
    detalhe.className = "cart-item-detail";
    detalhe.textContent = `${formatarMoeda(produto.preco)} cada`;

    info.append(titulo, detalhe);

    const controles = document.createElement("div");
    controles.className = "quantity-controls";

    const diminuir = document.createElement("button");
    diminuir.type = "button";
    diminuir.className = "ghost-button square-button";
    diminuir.textContent = "-";
    diminuir.addEventListener("click", () => alterarQuantidade(produto.id, quantidade - 1));

    const quantidadeTexto = document.createElement("strong");
    quantidadeTexto.textContent = String(quantidade);

    const aumentar = document.createElement("button");
    aumentar.type = "button";
    aumentar.className = "ghost-button square-button";
    aumentar.textContent = "+";
    aumentar.disabled = quantidade >= produto.estoque;
    aumentar.addEventListener("click", () => alterarQuantidade(produto.id, quantidade + 1));

    controles.append(diminuir, quantidadeTexto, aumentar);

    const subtotal = document.createElement("strong");
    subtotal.className = "cart-subtotal";
    subtotal.textContent = formatarMoeda(Number(produto.preco) * quantidade);

    linha.append(imagemBox, info, controles, subtotal);

    return linha;
}

function renderizarCarrinho() {
    invalidarFrete();
    const itens = Array.from(carrinho.values());
    const botaoAvancar = document.querySelector('[data-next-step="entrega"]');

    if (itens.length === 0) {
        cartItems.innerHTML = `<div class="empty-state">Seu carrinho esta vazio.</div>`;
    } else {
        cartItems.replaceChildren(...itens.map(criarLinhaCarrinho));
    }

    if (botaoAvancar) {
        botaoAvancar.disabled = itens.length === 0;
    }

    atualizarTotais();
}

function renderizarPedidoCriado(pedido) {
    checkoutTotal.textContent = formatarMoeda(pedido.total);
    paymentTotal.textContent = formatarMoeda(pedido.total);
    orderNumber.textContent = `Pedido #${pedido.id}`;
    const status = pedido.status === "pendente" ? "Aguardando pagamento" : pedido.status;
    orderStatus.textContent = `${status} - produtos ${formatarMoeda(pedido.subtotalProdutos)} + frete ${formatarMoeda(pedido.freteValor)} = ${formatarMoeda(pedido.total)}. ${pedido.freteTransportadora} / ${pedido.freteServico}: ${pedido.fretePrazoDias} dias uteis apos postagem.${pedido.freteAmbiente === "sandbox" ? " SIMULACAO DE FRETE." : ""}`;
    const quadroPix = criarQuadroPagamento(pedido);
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
    if (!validarCarrinho() || !validarEntrega()) return;
    invalidarFrete();
    const consulta = freteConsulta;
    calcularFreteButton.disabled = true;
    freteFeedback.textContent = "Consultando opções de entrega…";
    try {
        const resposta = await apiFetch("/fretes/cotacao", {method:"POST",body:JSON.stringify({cep:cepInput.value,itens:Array.from(carrinho.values()).map(i=>({produtoId:i.produto.id,quantidade:i.quantidade}))})});
        if (consulta !== freteConsulta) return;
        freteOpcoes = resposta.opcoes;
        freteSubtotal = resposta.subtotalProdutos;
        freteSelect.replaceChildren(new Option("Selecione a entrega", ""), ...freteOpcoes.map(f=>new Option(f.transportadora + " / " + f.servico + " - " + formatarMoeda(f.valor) + " - " + f.prazoDias + " dias uteis apos postagem" + (f.ambiente === "sandbox" ? " (SIMULACAO)" : ""), f.token)));
        freteSelect.disabled = false;
        freteFeedback.textContent = "Escolha uma opção. O prazo começa após a postagem.";
        atualizarTotais();
    } catch (erro) {
        if (consulta === freteConsulta) {
            freteErro = erro.message;
            freteFeedback.textContent = freteErro;
        }
    } finally {
        if (consulta === freteConsulta) calcularFreteButton.disabled = false;
    }
});
freteSelect.addEventListener("change", atualizarTotais);

function concluirPedidoCheckout(pedido) {
    pedidoCriado = pedido;
    carrinho.clear();
    let carrinhoSalvo = true;
    try { salvarCarrinho(); } catch { carrinhoSalvo = false; }
    renderizarCarrinho();
    checkoutForm.reset();
    renderizarPedidoCriado(pedido);
    definirEtapa("acompanhamento");
    setTimeout(() => orderNumber.focus());
    setFeedback(`Pedido ${pedido.id} ${pedido.reutilizado ? "recuperado" : "criado"}. ${pedido.status === "pendente" ? "Aguardando pagamento. Confira as instrucoes abaixo." : "Confira o status atualizado no acompanhamento."}` +
        (!carrinhoSalvo ? " Anote o numero do pedido: o navegador nao conseguiu atualizar o carrinho. Nao refaca a compra." : ""), "success");
    if (carrinhoSalvo) tentativaCheckout.concluir();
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

try {
    await carregarContaCheckout();
    const recuperado = tentativaCheckout ? await tentativaCheckout.recuperar() : null;
    if (recuperado) concluirPedidoCheckout(recuperado);
    else await carregarProdutos();
} catch (erro) {
    renderizarCarrinho();
    setFeedback(erro.message, "error");
}

if (!pedidoCriado) definirEtapa("resumo");
