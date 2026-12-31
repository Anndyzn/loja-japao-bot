import { obterContaCliente } from "./conta-api.js";
import { aplicarConfiguracaoPublica } from "./configuracao.js";

const productsGrid = document.querySelector("#products-grid");
const detailPage = document.querySelector("#produto-detalhe");
const detailMedia = document.querySelector("#detail-media");
const detailThumbnails = document.querySelector("#detail-thumbnails");
const detailName = document.querySelector("#detail-name");
const detailCategory = document.querySelector("#detail-category");
const detailPrice = document.querySelector("#detail-price");
const detailStock = document.querySelector("#detail-stock");
const detailDescription = document.querySelector("#detail-description");
const detailQuantity = document.querySelector("#detail-quantity");
const detailAdd = document.querySelector("#detail-add");
const detailPurchase = document.querySelector("#detail-purchase");
const detailQuote = document.querySelector("#detail-quote");
const detailFeedback = document.querySelector("#detail-feedback");
const relatedGrid = document.querySelector("#related-grid");
const categoryFilter = document.querySelector("#catalog-category");
const catalogResults = document.querySelector("#catalog-results");
const loadMoreProducts = document.querySelector("#load-more-products");
const cartCount = document.querySelector("#cart-count");
const feedback = document.querySelector("#store-feedback");
const floatingCartButton = document.querySelector("#floating-cart-button");
const floatingCartCount = document.querySelector("#floating-cart-count");
const cartBackdrop = document.querySelector("#cart-backdrop");
const cartDrawer = document.querySelector("#cart-drawer");
const closeCartDrawer = document.querySelector("#close-cart-drawer");
const drawerCartItems = document.querySelector("#drawer-cart-items");
const drawerCartTotal = document.querySelector("#drawer-cart-total");
const drawerClearCart = document.querySelector("#drawer-clear-cart");

const CHAVE_CARRINHO = "lojaJapaoCarrinho";

let produtos = [];
let carregandoProdutos = false;
let produtosNaGrade = 0;
let produtoAberto = null;
let carrinho = carregarCarrinho();
const catalogObserver = typeof IntersectionObserver === "function"
    ? new IntersectionObserver(entradas => {
        if (entradas.some(entrada => entrada.isIntersecting)) carregarMaisProdutos();
    }, { rootMargin: "0px 0px 280px" })
    : null;

void aplicarConfiguracaoPublica();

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
    atualizarResumoCarrinho();
    renderizarCarrinhoRapido();
}

function calcularTotal() {
    return Array.from(carrinho.values()).reduce((total, item) => {
        return total + Number(item.produto.preco) * item.quantidade;
    }, 0);
}

function calcularQuantidadeItens() {
    return Array.from(carrinho.values()).reduce((total, item) => total + item.quantidade, 0);
}

function atualizarResumoCarrinho() {
    const quantidade = calcularQuantidadeItens();

    cartCount.textContent = String(quantidade);
    floatingCartCount.textContent = String(quantidade);
    document.querySelector("#floating-cart-total").textContent = formatarMoeda(calcularTotal());
    floatingCartButton.classList.toggle("has-items", quantidade > 0);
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
        throw new Error(conteudo?.mensagem ?? "Nao foi possivel concluir a acao");
    }

    return conteudo;
}

function obterQuantidadeNoCarrinho(produtoId) {
    return carrinho.get(produtoId)?.quantidade ?? 0;
}

function produtoEhInternacional(produto) {
    return produto.tipoEnvio === "internacional_direto";
}

function entregaIndisponivel(produto) {
    return !produto.entregaLocal && !produtoEhInternacional(produto) && produto.estoque > 0 && produto.medidasEnvioPendentes?.length > 0;
}

function sincronizarCarrinhoComProdutos() {
    let mudou = false;

    for (const [produtoId, item] of carrinho) {
        const produtoAtualizado = produtos.find((produto) => produto.id === produtoId);

        if (!produtoAtualizado || produtoAtualizado.estoque <= 0 || produtoEhInternacional(produtoAtualizado)) {
            carrinho.delete(produtoId);
            mudou = true;
            continue;
        }

        const quantidade = Math.min(item.quantidade, produtoAtualizado.estoque);

        if (quantidade !== item.quantidade || item.produto.preco !== produtoAtualizado.preco ||
            entregaIndisponivel(item.produto) !== entregaIndisponivel(produtoAtualizado)) {
            carrinho.set(produtoId, {
                produto: produtoAtualizado,
                quantidade
            });
            mudou = true;
        }
    }

    if (mudou) {
        salvarCarrinho();
    } else {
        atualizarResumoCarrinho();
    }
}

function adicionarAoCarrinho(produto, quantidade) {
    if (entregaIndisponivel(produto)) return false;
    const quantidadeAtual = obterQuantidadeNoCarrinho(produto.id);
    const novaQuantidade = quantidadeAtual + quantidade;

    if (novaQuantidade > produto.estoque) {
        setFeedback("Quantidade maior que o estoque disponivel.", "error");
        return false;
    }

    carrinho.set(produto.id, {
        produto,
        quantidade: novaQuantidade
    });

    salvarCarrinho();
    setFeedback(`${produto.nome} adicionado ao carrinho.`, "success");
    renderizarProdutos();
    if (produtoAberto?.id === produto.id) renderizarDetalhe(produto);
    abrirCarrinhoRapido();
    return true;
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
    renderizarProdutos();
    if (produtoAberto?.id === produtoId) renderizarDetalhe(produtoAberto);
}

function urlProduto(produto) {
    return "/loja?produto=" + encodeURIComponent(String(produto.id));
}

function urlCotacao(produto) {
    return "/loja/solicitacao?produtoId=" + encodeURIComponent(String(produto.id)) +
        "&produto=" + encodeURIComponent(produto.nome) +
        "&descricao=" + encodeURIComponent("Tenho interesse neste produto com envio direto do Japao.");
}

function abrirProduto(produto, evento) {
    evento?.preventDefault();
    history.pushState({}, "", urlProduto(produto));
    renderizarDetalhe(produto);
    window.scrollTo(0, 0);
    detailName.focus({ preventScroll: true });
}

function renderizarGaleriaProduto(produto) {
    const fotos = [produto.imagemUrl, produto.imagemAdicional1Url, produto.imagemAdicional2Url].filter(Boolean);
    detailThumbnails.replaceChildren();
    detailThumbnails.classList.toggle("hidden", fotos.length <= 1);
    if (!fotos.length) {
        detailMedia.textContent = produto.nome.slice(0, 2).toUpperCase();
        return;
    }

    const imagem = document.createElement("img");
    imagem.decoding = "async";
    const botoes = fotos.length > 1 ? fotos.map((url, indice) => {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "detail-thumbnail";
        botao.setAttribute("aria-label", `Mostrar foto ${indice + 1} de ${fotos.length}`);
        botao.setAttribute("aria-controls", "detail-media");
        const miniatura = document.createElement("img");
        miniatura.alt = "";
        miniatura.loading = "lazy";
        miniatura.decoding = "async";
        miniatura.src = url;
        botao.append(miniatura);
        botao.addEventListener("click", () => mostrarFoto(indice));
        return botao;
    }) : [];

    function mostrarFoto(indice) {
        imagem.src = fotos[indice];
        imagem.alt = fotos.length > 1 ? `${produto.nome} — foto ${indice + 1}` : produto.nome;
        botoes.forEach((botao, posicao) => botao.setAttribute("aria-pressed", String(indice === posicao)));
    }

    mostrarFoto(0);
    detailMedia.replaceChildren(imagem);
    detailThumbnails.append(...botoes);
}

function renderizarDetalhe(produto) {
    if (produtoAberto?.id !== produto.id) {
        detailFeedback.textContent = "";
        detailFeedback.className = "feedback";
        renderizarGaleriaProduto(produto);
    }
    produtoAberto = produto;
    document.querySelector(".hero").classList.add("hidden");
    document.querySelector("#catalogo").classList.add("hidden");
    detailPage.classList.remove("hidden");
    detailName.textContent = produto.nome;
    detailCategory.textContent = produto.categoria ? produto.categoriaNome : "Seleção da loja";
    detailPrice.textContent = formatarMoeda(produto.preco);
    detailDescription.textContent = produto.descricao?.trim() || "A loja ainda não adicionou uma descrição. Se precisar de detalhes, fale com o atendimento.";
    const internacional = produtoEhInternacional(produto);
    const semEntrega = entregaIndisponivel(produto);
    const disponivel = Math.max(0, produto.estoque - obterQuantidadeNoCarrinho(produto.id));
    detailStock.textContent = internacional ? "Enviado direto do Japão. Valor final sob cotação." :
        semEntrega ? "Entrega temporariamente indisponível para este produto." :
        disponivel > 0 ? `${disponivel} disponíveis para adicionar` : "Indisponível para adicionar";
    detailPurchase.classList.toggle("hidden", internacional || semEntrega);
    detailQuote.classList.toggle("hidden", !internacional);
    detailQuote.href = urlCotacao(produto);
    detailQuantity.max = String(Math.max(1, disponivel));
    detailQuantity.value = "1";
    detailQuantity.disabled = detailAdd.disabled = semEntrega || disponivel === 0;
    const mesmaCategoria = produtos.filter(item => item.id !== produto.id && item.categoria === produto.categoria);
    const relacionados = mesmaCategoria.length ? mesmaCategoria : produtos.filter(item => item.id !== produto.id);
    document.querySelector("#related-title").textContent = mesmaCategoria.length ? "Produtos relacionados" : "Outros produtos da loja";
    relatedGrid.replaceChildren(...relacionados.slice(0, 3).map(criarCardProduto));
    document.querySelector(".detail-related").classList.toggle("hidden", relacionados.length === 0);
    document.title = produto.nome + " | " + document.querySelector("[data-app-name]").textContent;
}

function mostrarVitrine() {
    produtoAberto = null;
    detailPage.classList.add("hidden");
    document.querySelector(".hero").classList.remove("hidden");
    document.querySelector("#catalogo").classList.remove("hidden");
    document.title = document.querySelector("[data-app-name]").textContent;
}

function sincronizarTelaComUrl() {
    const id = Number(new URLSearchParams(location.search).get("produto"));
    const produto = Number.isSafeInteger(id) && id > 0 ? produtos.find(item => item.id === id) : null;
    if (produto) renderizarDetalhe(produto);
    else {
        mostrarVitrine();
        if (id > 0) setFeedback("Produto não encontrado no catálogo. Veja os itens disponíveis abaixo.", "error");
    }
}

document.querySelector("#detail-back").addEventListener("click", evento => {
    evento.preventDefault();
    history.replaceState({}, "", "/loja");
    mostrarVitrine();
    window.scrollTo(0, 0);
});
detailAdd.addEventListener("click", () => {
    if (!produtoAberto) return;
    const quantidade = Number(detailQuantity.value);
    if (!Number.isInteger(quantidade) || quantidade < 1) {
        detailFeedback.textContent = "Informe uma quantidade válida.";
        detailFeedback.className = "feedback error";
        return;
    }
    const adicionado = adicionarAoCarrinho(produtoAberto, quantidade);
    detailFeedback.textContent = adicionado ? "Produto adicionado ao carrinho." : "Confira a quantidade disponível.";
    detailFeedback.className = adicionado ? "feedback success" : "feedback error";
});
window.addEventListener("popstate", sincronizarTelaComUrl);

function criarItemCarrinhoRapido(item) {
    const { produto, quantidade } = item;
    const card = document.createElement("article");
    card.className = "drawer-cart-item";

    const imagemBox = document.createElement("div");
    imagemBox.className = "drawer-item-image";

    if (produto.imagemUrl) {
        const imagem = document.createElement("img");
        imagem.src = produto.imagemUrl;
        imagem.alt = produto.nome;
        imagem.loading = "lazy";
        imagem.decoding = "async";
        imagemBox.append(imagem);
    } else {
        imagemBox.textContent = produto.nome.slice(0, 2).toUpperCase();
    }

    const info = document.createElement("div");
    info.className = "drawer-item-info";

    const nome = document.createElement("p");
    nome.className = "cart-item-title";
    nome.textContent = produto.nome;

    const detalhe = document.createElement("p");
    detalhe.className = "cart-item-detail";
    detalhe.textContent = `${quantidade} x ${formatarMoeda(produto.preco)}`;

    if (entregaIndisponivel(produto)) detalhe.textContent += " · Entrega indisponível";
    info.append(nome, detalhe);

    const controles = document.createElement("div");
    controles.className = "mini-quantity";

    const diminuir = document.createElement("button");
    diminuir.type = "button";
    diminuir.className = "ghost-button square-button";
    diminuir.textContent = "-";
    diminuir.addEventListener("click", () => alterarQuantidade(produto.id, quantidade - 1));

    const total = document.createElement("strong");
    total.textContent = formatarMoeda(Number(produto.preco) * quantidade);

    const aumentar = document.createElement("button");
    aumentar.type = "button";
    aumentar.className = "ghost-button square-button";
    aumentar.textContent = "+";
    aumentar.disabled = entregaIndisponivel(produto) || quantidade >= produto.estoque;
    aumentar.addEventListener("click", () => alterarQuantidade(produto.id, quantidade + 1));

    controles.append(diminuir, total, aumentar);
    card.append(imagemBox, info, controles);

    return card;
}

function renderizarCarrinhoRapido() {
    const itens = Array.from(carrinho.values());

    if (itens.length === 0) {
        drawerCartItems.innerHTML = `<div class="empty-state">Seu carrinho esta vazio.</div>`;
    } else {
        drawerCartItems.replaceChildren(...itens.map(criarItemCarrinhoRapido));
    }

    drawerCartTotal.textContent = formatarMoeda(calcularTotal());
}

function abrirCarrinhoRapido() {
    cartDrawer.classList.add("open");
    cartBackdrop.classList.remove("hidden");
}

function fecharCarrinhoRapido() {
    cartDrawer.classList.remove("open");
    cartBackdrop.classList.add("hidden");
}

function criarCardProduto(produto) {
    const card = document.createElement("article");
    card.className = "product-card";

    const quantidadeNoCarrinho = obterQuantidadeNoCarrinho(produto.id);
    const internacional = produtoEhInternacional(produto);
    const estoqueDisponivel = internacional ? 0 : produto.estoque - quantidadeNoCarrinho;
    const semEntrega = entregaIndisponivel(produto);
    const disabled = semEntrega || estoqueDisponivel <= 0;

    const info = document.createElement("div");
    info.className = "product-meta";

    const media = document.createElement("a");
    media.className = "product-media";
    media.href = urlProduto(produto);
    media.setAttribute("aria-label", "Ver detalhes de " + produto.nome);
    media.addEventListener("click", evento => abrirProduto(produto, evento));

    if (produto.imagemUrl) {
        const imagem = document.createElement("img");
        imagem.alt = produto.nome;
        imagem.loading = "lazy";
        imagem.decoding = "async";
        imagem.src = produto.imagemUrl;
        media.append(imagem);
    } else {
        media.classList.add("product-media-placeholder");
        media.textContent = produto.nome.slice(0, 2).toUpperCase();
    }

    const nome = document.createElement("h3");
    nome.className = "product-name";
    const nomeLink = document.createElement("a");
    nomeLink.href = urlProduto(produto);
    nomeLink.textContent = produto.nome;
    nomeLink.addEventListener("click", evento => abrirProduto(produto, evento));
    nome.append(nomeLink);

    const preco = document.createElement("p");
    preco.className = "product-price";
    preco.textContent = formatarMoeda(produto.preco);

    const estoque = document.createElement("p");
    estoque.className = "product-stock";
    estoque.textContent = internacional ? "Envio direto do Japão" : `${estoqueDisponivel} em estoque`;
    if (semEntrega) estoque.textContent = "Entrega indisponível";
    else if (!internacional && disabled && quantidadeNoCarrinho === 0) estoque.textContent = "Indisponível";
    else if (produto.entregaLocal && !disabled) estoque.textContent += " · Retirada grátis";

    if (produto.categoria) {
        const categoria = document.createElement("p");
        categoria.className = "product-category";
        categoria.textContent = produto.categoriaNome;
        info.append(categoria);
    }
    info.append(nome, preco, estoque);
    if (quantidadeNoCarrinho > 0) {
        const badge = document.createElement("p");
        badge.className = "cart-badge";
        badge.textContent = `${quantidadeNoCarrinho} no carrinho`;
        info.append(badge);
    }

    const actions = document.createElement("div");
    actions.className = "product-actions";

    if (internacional) {
        const aviso = document.createElement("p");
        aviso.className = "product-note";
        aviso.textContent = "Frete internacional e taxas de importação são combinados antes do pedido.";
        info.append(aviso);

        const solicitar = document.createElement("a");
        solicitar.className = "hero-button";
        solicitar.href = urlCotacao(produto);
        solicitar.textContent = "Solicitar cotação";

        actions.classList.add("product-actions-single");
        const detalhes = document.createElement("a");
        detalhes.className = "product-detail-link";
        detalhes.href = urlProduto(produto);
        detalhes.textContent = "Ver detalhes";
        detalhes.addEventListener("click", evento => abrirProduto(produto, evento));
        actions.append(solicitar, detalhes);
        card.append(media, info, actions);

        return card;
    }

    const input = document.createElement("input");
    input.type = "number";
    input.inputMode = "numeric";
    input.setAttribute("aria-label", "Quantidade de " + produto.nome);
    input.min = "1";
    input.max = String(Math.max(estoqueDisponivel, 1));
    input.step = "1";
    input.value = "1";
    input.disabled = disabled;

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = disabled ? "Sem estoque" : "Adicionar";
    button.disabled = disabled;
    button.addEventListener("click", () => {
        const quantidade = Number(input.value);

        if (!Number.isInteger(quantidade) || quantidade <= 0) {
            setFeedback("Informe uma quantidade valida.", "error");
            return;
        }

        adicionarAoCarrinho(produto, quantidade);
    });

    const detalhes = document.createElement("a");
    detalhes.className = "product-detail-link";
    detalhes.href = urlProduto(produto);
    detalhes.textContent = "Ver detalhes";
    detalhes.addEventListener("click", evento => abrirProduto(produto, evento));
    if (semEntrega) {
        actions.classList.add("product-actions-single");
        actions.append(detalhes);
    } else {
        actions.append(input, button, detalhes);
    }
    card.append(media, info, actions);

    return card;
}

function atualizarCategorias() {
    const selecionada = categoryFilter.value;
    const categorias = new Map();
    for (const produto of produtos) {
        if (produto.categoria) categorias.set(produto.categoria, produto.categoriaNome);
    }
    const todas = new Option("Todas as categorias", "");
    const opcoes = [...categorias].sort((a, b) => a[1].localeCompare(b[1], "pt-BR"))
        .map(([valor, nome]) => new Option(nome, valor));
    categoryFilter.replaceChildren(todas, ...opcoes);
    categoryFilter.value = categorias.has(selecionada) ? selecionada : "";
    categoryFilter.disabled = categorias.size === 0;
}

function obterProdutosDaCategoria() {
    const categoria = categoryFilter.value;
    return categoria ? produtos.filter(produto => produto.categoria === categoria) : produtos;
}

function tamanhoLoteProdutos() {
    const colunas = getComputedStyle(productsGrid).gridTemplateColumns.trim().split(/\s+/).length;
    return colunas * 2;
}

function atualizarResumoCatalogo(total) {
    const temMais = produtosNaGrade < total;
    catalogResults.textContent = temMais ? `${produtosNaGrade} de ${total} produtos` :
        total === 1 ? "1 produto" : `${total} produtos`;
    loadMoreProducts.classList.toggle("hidden", !temMais);

    // Observa de novo para preencher telas em que o botão ainda ficou visível após acrescentar uma linha.
    catalogObserver?.unobserve(loadMoreProducts);
    if (temMais) catalogObserver?.observe(loadMoreProducts);
}

function renderizarProdutos(reiniciar = false) {
    const visiveis = obterProdutosDaCategoria();
    const limite = reiniciar || produtosNaGrade === 0 ? tamanhoLoteProdutos() : produtosNaGrade;
    produtosNaGrade = Math.min(limite, visiveis.length);
    atualizarResumoCatalogo(visiveis.length);

    if (visiveis.length === 0) {
        productsGrid.innerHTML = '<div class="empty-state">Nenhum produto disponível no momento.</div>';
        return;
    }
    productsGrid.replaceChildren(...visiveis.slice(0, produtosNaGrade).map(criarCardProduto));
}

function carregarMaisProdutos(moverFoco = false) {
    if (produtoAberto) return;
    const visiveis = obterProdutosDaCategoria();
    const novosCards = visiveis.slice(produtosNaGrade, produtosNaGrade + tamanhoLoteProdutos()).map(criarCardProduto);
    if (novosCards.length === 0) return;

    productsGrid.append(...novosCards);
    produtosNaGrade += novosCards.length;
    atualizarResumoCatalogo(visiveis.length);
    if (moverFoco) novosCards[0].querySelector(".product-media").focus();
}

async function carregarProdutos() {
    if (carregandoProdutos) return;
    carregandoProdutos = true;
    productsGrid.setAttribute("aria-busy", "true");
    try {
        setFeedback("");
        // O carrinho usa o catálogo completo, nunca somente a categoria visível.
        const catalogo = [];
        let pagina = 1;
        let totalPaginas = 1;
        do {
            const resposta = await apiFetch("/produtos?limite=50&publicadoNaLoja=true&pagina=" + pagina);
            catalogo.push(...(resposta.dados ?? resposta));
            totalPaginas = resposta.totalPaginas ?? 1;
            pagina += 1;
        } while (pagina <= totalPaginas);
        produtos = catalogo;
        atualizarCategorias();
        sincronizarCarrinhoComProdutos();
        renderizarProdutos(true);
        sincronizarTelaComUrl();
    } catch (erro) {
        setFeedback(erro.message, "error");
    } finally {
        carregandoProdutos = false;
        productsGrid.removeAttribute("aria-busy");
    }
}

categoryFilter.addEventListener("change", () => {
    setFeedback("");
    renderizarProdutos(true);
});

loadMoreProducts.addEventListener("click", () => carregarMaisProdutos(true));
window.addEventListener("storage", () => {
    carrinho = carregarCarrinho();
    atualizarResumoCarrinho();
    renderizarCarrinhoRapido();
    renderizarProdutos();
    if (produtoAberto) renderizarDetalhe(produtoAberto);
});

floatingCartButton.addEventListener("click", abrirCarrinhoRapido);
closeCartDrawer.addEventListener("click", fecharCarrinhoRapido);
cartBackdrop.addEventListener("click", fecharCarrinhoRapido);
drawerClearCart.addEventListener("click", () => {
    carrinho.clear();
    salvarCarrinho();
    renderizarProdutos();
    if (produtoAberto) renderizarDetalhe(produtoAberto);
    setFeedback("Carrinho limpo.");
});

atualizarResumoCarrinho();
renderizarCarrinhoRapido();
await carregarProdutos();

async function atualizarContaNaVitrine() {
    const saudacao = document.querySelector("#loja-saudacao");
    const link = document.querySelector("#loja-conta-link");
    try {
        const conta = await obterContaCliente();
        saudacao.textContent = conta ? "Bem-vindo, " + conta.cliente.nome.trim().split(/\s+/)[0] + "!" : "";
        saudacao.classList.toggle("hidden", !conta);
        link.textContent = conta ? "Minha conta" : "Entrar";
    } catch {
        saudacao.textContent = "";
        saudacao.classList.add("hidden");
        link.textContent = "Entrar";
    }
}
void atualizarContaNaVitrine();
window.addEventListener("pageshow", evento => { if (evento.persisted) void atualizarContaNaVitrine(); });
