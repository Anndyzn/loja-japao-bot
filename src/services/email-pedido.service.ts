import type { EstadoEmailPedido, Pedido } from "../../generated/prisma/client.js";
import type { ConfiguracaoEmail } from "../config/email.js";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { enviarEmailDaLoja } from "./email.service.js";

const MINUTO = 60_000;
const MAX_TENTATIVAS = 3;
const INTERVALO_FILA_MS = 15_000;

export const selecaoEstadoEmailPedido = { estado: true, enviadoEm: true } as const;

export function resumirEmailPedido(email: { estado: EstadoEmailPedido; enviadoEm: Date | null }) {
    const estado = email.estado === "pendente" && !env.EMAIL_RECUPERACAO ? "sem_configuracao" : email.estado;
    return { estado, enviadoEm: email.enviadoEm?.toISOString() ?? null };
}

const destino = { id: true, cliente: { select: { conta: { select: { email: true } } } } } as const;
const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

function mensagemEtapa(pedido: Pick<Pedido, "status" | "total" | "codigoRastreio" | "transportadora" | "freteAmbiente" | "freteServicoId">) {
    const total = moeda.format(Number(pedido.total));
    switch (pedido.status) {
        case "pendente":
            return ["Pedido recebido", "Seu pedido de " + total + " foi registrado. Consulte o pagamento e o prazo no acompanhamento. Se já pagou, aguarde a confirmação da loja."];
        case "pago":
            if (pedido.freteAmbiente === "local" && pedido.freteServicoId === "retirada") {
                return ["Pagamento confirmado", "Confirmamos o pagamento de " + total + ". Avisaremos quando o pedido estiver pronto para retirada. Combine o horário pelo WhatsApp antes de ir à loja."];
            }
            return ["Pagamento confirmado", "Confirmamos o pagamento de " + total + ". Avisaremos quando seu pedido for enviado."];
        case "enviado":
            if (pedido.freteAmbiente === "local") return pedido.freteServicoId === "retirada"
                ? ["Pedido pronto para retirada", "Combine o horário pelo WhatsApp antes de ir até a loja. Acesse o acompanhamento para falar conosco."]
                : ["Saiu para entrega", "Seu pedido está a caminho. Confirme o recebimento no acompanhamento após receber os produtos."];
            return ["Pedido enviado", "Seu pedido foi enviado.\nTransportadora: " + (pedido.transportadora || "Consulte a loja") +
                "\nCódigo de rastreio: " + (pedido.codigoRastreio || "Consulte o acompanhamento")];
        case "entregue":
            return ["Entrega confirmada", "Registramos sua confirmação de recebimento. Se precisar de ajuda, acesse o atendimento do pedido."];
        case "cancelado":
            return ["Pedido cancelado", "Seu pedido foi cancelado. Se você já pagou, consulte a situação do reembolso no acompanhamento."];
    }
}

export async function processarEmailsPedido(config: ConfiguracaoEmail) {
    const fila = await prisma.emailPedido.findMany({
        where: { estado: { in: ["pendente", "enviando"] }, proximaTentativaEm: { lte: new Date() } },
        orderBy: [{ proximaTentativaEm: "asc" }, { id: "asc" }],
        take: 5,
        include: {
            pedido: { select: { ...destino, status: true, total: true, freteAmbiente: true, freteServicoId: true, transportadora: true, codigoRastreio: true,
                cobrancaMercadoPago: { select: { pedidoId: true } } } },
            solicitacao: { select: { tipo: true, pedido: { select: destino } } },
            pagamento: { select: { valor: true, pedido: { select: destino } } }
        }
    });

    for (const email of fila) {
        const atual = { id: email.id, estado: email.estado, tentativas: email.tentativas };
        if (email.tentativas >= MAX_TENTATIVAS) {
            await prisma.emailPedido.updateMany({ where: atual, data: { estado: "falhou" } });
            continue;
        }
        // Uma nova etapa pode ter ocorrido enquanto o SMTP estava indisponível.
        if (email.pedido && (email.etapa !== email.pedido.status || email.pedido.cobrancaMercadoPago)) {
            await prisma.emailPedido.updateMany({ where: atual, data: { estado: "superado" } });
            continue;
        }
        const pedido = email.pedido ?? email.solicitacao?.pedido ?? email.pagamento?.pedido;
        const destinatario = pedido?.cliente.conta?.email;
        if (!pedido || !destinatario) {
            await prisma.emailPedido.updateMany({ where: atual, data: { estado: "sem_destinatario" } });
            continue;
        }

        const tentativa = email.tentativas + 1;
        const reservado = await prisma.emailPedido.updateMany({
            where: atual,
            data: { estado: "enviando", tentativas: tentativa, proximaTentativaEm: new Date(Date.now() + 2 * MINUTO) }
        });
        if (!reservado.count) continue;

        const link = new URL("/loja/acompanhamento", config.origem);
        link.searchParams.set("pedido", String(pedido.id));
        const numero = "pedido #" + pedido.id;
        const [titulo, aviso] = email.pedido ? mensagemEtapa(email.pedido)
            : email.pagamento
                ? ["Pix devolvido", "A loja confirmou a devolução de " + moeda.format(Number(email.pagamento.valor)) + " do Pix do " + numero + "."]
                : ["Solicitação recebida", email.solicitacao?.tipo === "cancelamento"
                    ? "Recebemos a solicitação de cancelamento do " + numero + ". A loja vai analisar e responder pelo acompanhamento."
                    : "Recebemos sua solicitação sobre o " + numero + ". A loja vai analisar e responder pelo acompanhamento."];
        const assunto = titulo + " — " + numero;
        const texto = env.APP_NOME + " | Pedido #" + pedido.id + "\n\n" + aviso +
            "\n\nEntre na sua conta para acompanhar: " + link.href;
        const envioAtual = { id: email.id, estado: "enviando" as const, tentativas: tentativa };

        try {
            await enviarEmailDaLoja(config, destinatario, assunto, texto, "<pedido-" + email.id + "@" + link.hostname + ">");
        } catch {
            await prisma.emailPedido.updateMany({
                where: envioAtual,
                data: { estado: tentativa >= MAX_TENTATIVAS ? "falhou" : "pendente",
                    proximaTentativaEm: new Date(Date.now() + MINUTO * tentativa) }
            });
            continue;
        }
        await prisma.emailPedido.updateMany({ where: envioAtual, data: { estado: "enviado", enviadoEm: new Date() } });
    }
}

export function iniciarEmailsPedido() {
    const config = env.EMAIL_RECUPERACAO;
    if (!config) return async () => {};

    let processamento: Promise<void> | undefined;
    function consultarFila() {
        if (processamento) return;
        processamento = processarEmailsPedido(config!).catch(() => {
            console.warn("Falha ao processar a fila de e-mails dos pedidos.");
        }).finally(() => { processamento = undefined; });
    }
    const timer = setInterval(consultarFila, INTERVALO_FILA_MS);
    timer.unref();
    consultarFila();

    return async () => {
        clearInterval(timer);
        await processamento;
    };
}
