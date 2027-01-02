let timerPrazoPix;

export function criarQuadroPix(pedido) {
    clearTimeout(timerPrazoPix);
    if (pedido.status !== "pendente" || pedido.pagamento?.status === "aprovado") {
        return null;
    }

    const quadro = document.createElement("section");
    quadro.className = "tracking-card";
    const titulo = document.createElement("h3");
    titulo.textContent = "Pagamento por Pix";
    quadro.append(titulo);

    const prazo = Date.parse(pedido.pixPrazo?.pagarAte);
    const vencido = () => pedido.pixPrazo?.vencido || Date.now() >= prazo;
    function mostrarPrazoEncerrado() {
        titulo.textContent = "Prazo do Pix encerrado";
        const aviso = document.createElement("p");
        aviso.textContent = "Se você já pagou, aguarde a conferência. Se ainda não pagou, fale com a loja antes de transferir.";
        const atendimento = document.createElement("a");
        atendimento.href = "/loja/atendimento";
        atendimento.textContent = "Falar com a loja";
        quadro.replaceChildren(titulo, aviso, atendimento);
    }
    if (vencido()) {
        mostrarPrazoEncerrado();
        return quadro;
    }

    const orientacao = document.createElement("p");
    if (!pedido.pix?.chave || !pedido.pix?.recebedor) {
        orientacao.textContent = "Os dados para Pix ainda nao estao disponiveis. Entre em contato com a loja para receber as instrucoes de pagamento.";
        quadro.append(orientacao);
        return quadro;
    }

    const valor = document.createElement("p");
    valor.textContent = "Valor: " + Number(pedido.total).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    const recebedor = document.createElement("p");
    recebedor.textContent = "Recebedor: " + pedido.pix.recebedor;
    const rotulo = document.createElement("label");
    rotulo.textContent = "Chave Pix";
    const chave = document.createElement("input");
    chave.type = "text";
    chave.readOnly = true;
    chave.value = pedido.pix.chave;
    rotulo.append(chave);

    const copiar = document.createElement("button");
    copiar.type = "button";
    copiar.textContent = "Copiar chave Pix";
    const feedback = document.createElement("p");
    feedback.setAttribute("role", "status");
    copiar.addEventListener("click", async () => {
        if (vencido()) {
            mostrarPrazoEncerrado();
            return;
        }
        try {
            await navigator.clipboard.writeText(pedido.pix.chave);
            feedback.textContent = "Chave copiada. Abra o aplicativo do seu banco e escolha pagar por chave Pix.";
        } catch {
            chave.focus();
            chave.select();
            feedback.textContent = "Nao foi possivel copiar automaticamente. A chave esta selecionada para voce copiar manualmente.";
        }
    });

    if (Number.isFinite(prazo)) {
        const limite = document.createElement("p");
        const data = new Intl.DateTimeFormat("pt-BR", {
            dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo"
        }).format(prazo);
        limite.textContent = "Pague até " + data + " (horário de Brasília).";
        quadro.append(limite);
        const restante = document.createElement("strong");
        quadro.append(restante);
        function atualizarTempo() {
            const ms = prazo - Date.now();
            if (ms <= 0) return mostrarPrazoEncerrado();
            const minutos = Math.ceil(ms / 60000);
            const horas = Math.floor(minutos / 60);
            restante.textContent = ms < 60000 ? "Falta menos de 1 minuto para pagar."
                : "Tempo restante: " + (horas ? horas + " h " : "") + (minutos % 60) + " min";
            timerPrazoPix = setTimeout(atualizarTempo, Math.min(ms, 60000));
        }
        atualizarTempo();
    }
    orientacao.textContent = "No app do banco, faça um Pix com a chave e o valor acima. Confira o recebedor. Se já pagou, aguarde a confirmação da loja.";
    quadro.append(valor, recebedor, rotulo, copiar, feedback, orientacao);
    return quadro;
}
