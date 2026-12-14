import type { EstadoEmailPedido } from "../../generated/prisma/client.js";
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

export async function processarEmailsPedido(config: ConfiguracaoEmail) {
    const fila = await prisma.emailPedido.findMany({
        where: { estado: { in: ["pendente", "enviando"] }, proximaTentativaEm: { lte: new Date() } },
        orderBy: [{ proximaTentativaEm: "asc" }, { id: "asc" }],
        take: 5,
        include: {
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
        const pedido = email.solicitacao?.pedido ?? email.pagamento?.pedido;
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
        const assunto = email.pagamento ? "Pix devolvido — " + numero : "Solicitação recebida — " + numero;
        const aviso = email.pagamento
            ? "A loja confirmou a devolução de " + moeda.format(Number(email.pagamento.valor)) + " do Pix do " + numero + "."
            : email.solicitacao?.tipo === "cancelamento"
                ? "Recebemos a solicitação de cancelamento do " + numero + ". A loja vai analisar e responder pelo acompanhamento."
                : "Recebemos sua solicitação sobre o " + numero + ". A loja vai analisar e responder pelo acompanhamento.";
        const texto = aviso + "\n\nEntre na sua conta para acompanhar: " + link.href;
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
