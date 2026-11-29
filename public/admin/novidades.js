const secoes = ["pedidos", "solicitacoes", "pagamentos", "clientes"];
export function lerMarcadores(valor) {
    let dados; try { dados = JSON.parse(valor || "{}"); } catch { dados = {}; }
    return Object.fromEntries(secoes.map(secao => [secao, Number.isSafeInteger(dados?.[secao]) && dados[secao] >= 0 && dados[secao] <= 2147483647 ? dados[secao] : 0]));
}
export function criarNovidadesAdmin({ api, document, window, storage }) {
    let chave = "", vistos = lerMarcadores(null), resumo = null, secao = "dashboard", geracao = 0, timer = null, carregando = false, falhou = false, esperaAtual = null;
    function renderizar() {
        for (const nome of secoes) {
            const badge = document.querySelector('[data-novidades="' + nome + '"]');
            const total = resumo?.[nome]?.novos ?? 0;
            badge.hidden = !total || !chave;
            badge.textContent = total > 99 ? "99+" : String(total);
            badge.setAttribute("aria-label", total + " novos registros");
            badge.title = total + " novos registros desde a última conferência";
        }
    }
    async function atualizar() {
        if (!chave || document.visibilityState === "hidden") return;
        if (carregando) return esperaAtual;
        const atual = geracao; carregando = true;
        try {
            const resposta = await (esperaAtual = api("/dashboard/novidades?" + new URLSearchParams(vistos)));
            if (atual !== geracao) return;
            resumo = resposta; falhou = false;
            renderizar();
        } catch { if (atual === geracao) { falhou = true; renderizar(); } }
        finally { if (atual === geracao) { carregando = false; esperaAtual = null; } }
    }
    function parar() {
        geracao++; chave = ""; resumo = null; carregando = false; falhou = false; esperaAtual = null;
        window.clearInterval(timer); timer = null; renderizar();
    }
    async function marcarSecaoVista(nome = secao) {
        if (!chave || !secoes.includes(nome)) return;
        await atualizar();
        if (!resumo?.[nome] || falhou || !resumo[nome].novos) return;
        const novosMarcadores = { ...vistos, [nome]: resumo[nome].ultimoId };
        try { storage.setItem(chave, JSON.stringify(novosMarcadores)); }
        catch { return; }
        vistos = novosMarcadores;
        // Nao busca um novo marcador antes de confirmar: chegadas posteriores continuam novas.
        geracao++; carregando = false; resumo[nome] = { ...resumo[nome], novos: 0 }; renderizar();
        await atualizar();
    }
    document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "hidden") void atualizar(); });
    window.addEventListener("storage", evento => {
        if (!chave || evento.key !== chave) return;
        vistos = lerMarcadores(evento.newValue); geracao++; carregando = false; esperaAtual = null; void atualizar();
    });
    return {
        iniciar(adminId) {
            parar(); chave = "lojaAdminNovidades:" + adminId;
            try { vistos = lerMarcadores(storage.getItem(chave)); } catch { vistos = lerMarcadores(null); }
            renderizar(); void atualizar(); timer = window.setInterval(() => void atualizar(), 30000);
        },
        selecionar(nome) { secao = nome; renderizar(); }, atualizar, marcarSecaoVista, parar
    };
}
