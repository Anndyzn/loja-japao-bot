export function criarAbasPedido(secoes, abaInicial, aoSelecionar) {
    const elemento = document.createElement("div");
    elemento.className = "pedido-abas";
    const navegacao = document.createElement("div");
    navegacao.className = "pedido-abas-nav";
    navegacao.setAttribute("role", "tablist");
    navegacao.setAttribute("aria-label", "Detalhes do pedido");

    const abas = secoes.map(({ id, titulo, conteudo }, indice) => {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.id = "pedido-aba-" + id;
        botao.textContent = titulo;
        botao.setAttribute("role", "tab");
        botao.setAttribute("aria-controls", "pedido-painel-" + id);

        const painel = document.createElement("div");
        painel.id = "pedido-painel-" + id;
        painel.className = "pedido-aba-painel";
        painel.tabIndex = 0;
        painel.setAttribute("role", "tabpanel");
        painel.setAttribute("aria-labelledby", botao.id);
        painel.append(...conteudo);

        botao.addEventListener("click", () => selecionar(id));
        botao.addEventListener("keydown", evento => {
            const ultima = secoes.length - 1;
            const destino = {
                ArrowLeft: indice === 0 ? ultima : indice - 1,
                ArrowRight: indice === ultima ? 0 : indice + 1,
                Home: 0,
                End: ultima
            }[evento.key];
            if (destino === undefined) return;
            evento.preventDefault();
            selecionar(secoes[destino].id, true);
        });
        navegacao.append(botao);
        return { id, botao, painel };
    });

    function selecionar(id, focar = false) {
        const ativa = abas.find(aba => aba.id === id) ?? abas[0];
        for (const { botao, painel } of abas) {
            const selecionada = botao === ativa.botao;
            botao.setAttribute("aria-selected", String(selecionada));
            botao.tabIndex = selecionada ? 0 : -1;
            painel.hidden = !selecionada;
        }
        aoSelecionar(ativa.id);
        if (focar) ativa.botao.focus();
    }

    elemento.append(navegacao, ...abas.map(aba => aba.painel));
    selecionar(abaInicial);
    return { elemento, selecionar };
}
