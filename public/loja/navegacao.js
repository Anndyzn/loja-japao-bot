const desenhos = {
    Loja: "M3 10 12 3l9 7v11H3Z M9 21v-8h6v8",
    Pedidos: "M5 3h14v18H5Z M8 8h8 M8 12h8 M8 16h5",
    Solicitar: "M4 4h16v13H9l-5 4Z M8 10h8 M12 6v8",
    Conta: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-3a8 6 0 0 1 16 0v3",
    Carrinho: "M2 3h3l3 12h11l3-9H6 M11 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0 M19 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0",
    Endereco: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0"
};

function criarIcone(nome) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "store-icon");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const linha = document.createElementNS("http://www.w3.org/2000/svg", "path");
    linha.setAttribute("d", desenhos[nome]);
    svg.append(linha);
    return svg;
}

export function iniciarNavegacaoCliente() {
    if (document.querySelector(".mobile-nav")) return;
    const nav = document.createElement("nav");
    nav.className = "mobile-nav";
    nav.setAttribute("aria-label", "Navegação da loja");
    for (const alvo of document.querySelectorAll("[data-icone]")) {
        if (Object.hasOwn(desenhos, alvo.dataset.icone)) alvo.prepend(criarIcone(alvo.dataset.icone));
    }
    const itens = [
        ["Loja", "/loja"],
        ["Pedidos", "/loja/conta#meus-pedidos"],
        ["Solicitar", "/loja/solicitacao"],
        ["Conta", "/loja/conta"],
        ["Carrinho", "/loja/carrinho"]
    ];
    for (const [texto, href] of itens) {
        const link = document.createElement("a");
        link.href = href;
        const label = document.createElement("span");label.textContent = texto;
        link.append(criarIcone(texto), label);nav.append(link);
    }
    function atualizarAtivo() {
        const rota = location.pathname.replace(/\.html$/, "").replace(/\/$/, "");
        const destino = rota === "/loja/index" ? "/loja" : rota;
        for (const link of nav.querySelectorAll("a")) {
            const url = new URL(link.href);
            const pedidos = destino === "/loja/acompanhamento" || (destino === "/loja/conta" && location.hash === "#meus-pedidos");
            const ativo = pedidos ? url.hash === "#meus-pedidos" : url.pathname === destino && !url.hash;
            if (ativo) link.setAttribute("aria-current", "page");else link.removeAttribute("aria-current");
        }
    }
    const rodape = document.createElement("footer");
    rodape.className = "store-legal-footer";
    const privacidade = document.createElement("a");
    privacidade.href = "/loja/privacidade";
    privacidade.textContent = "Privacidade";
    const atendimento = document.createElement("a");
    atendimento.href = "/loja/atendimento";
    atendimento.textContent = "Atendimento e devoluções";
    rodape.append(privacidade, atendimento);
    document.body.append(rodape, nav);
    atualizarAtivo();window.addEventListener("hashchange", atualizarAtivo);
}
