import { env } from "../config/env.js";
import type { Prisma } from "../../generated/prisma/client.js";

export const PRAZO_PIX_MANUAL_MS = 24 * 60 * 60 * 1000;
export const filtroPixManualAprovado = { metodo: "pix", status: "aprovado", mercadoPagoId: null } as const satisfies Prisma.PagamentoWhereInput;
export const filtroPixManualReembolsado = { metodo: "pix", status: "reembolsado", pixDevolucaoId: { not: null } } as const satisfies Prisma.PagamentoWhereInput;
export const filtroDevolucaoPixPendente = {
    status: "cancelado", cobrancaMercadoPago: { is: null }, pagamentos: { some: filtroPixManualAprovado }
} as const satisfies Prisma.PedidoWhereInput;
export const selecionarPixManualAprovado = { where: filtroPixManualAprovado, select: { id: true }, take: 1 } as const;

type PedidoParaPix = {
    status: string;
    criadoEm: Date | string;
    pagamentoMercadoPagoIniciado?: boolean;
    envioPausadoPorCancelamento?: boolean;
};

export function lerIdTransacaoPix(valor: unknown) {
    const id = typeof valor === "string" ? valor.trim() : "";
    return /^E[0-9]{20}[A-Za-z0-9]{11}$/.test(id) ? id : null;
}

export function obterPrazoPixManual(pedido: PedidoParaPix | undefined, agora = Date.now()) {
    if (pedido?.status !== "pendente" || pedido.pagamentoMercadoPagoIniciado) {
        return null;
    }
    const prazo = new Date(pedido.criadoEm).getTime() + PRAZO_PIX_MANUAL_MS;
    return { pagarAte: new Date(prazo).toISOString(), vencido: agora >= prazo };
}

export function obterDadosPixManual(pedido: PedidoParaPix | undefined) {
    if (pedido?.envioPausadoPorCancelamento) return { pix: null, pixPrazo: null };
    const pixPrazo = obterPrazoPixManual(pedido);
    const pix = pixPrazo && !pixPrazo.vencido && env.PIX_CHAVE && env.PIX_RECEBEDOR ? {
        chave: env.PIX_CHAVE,
        recebedor: env.PIX_RECEBEDOR
    } : null;
    return { pix, pixPrazo };
}
