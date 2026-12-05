import { env } from "../config/env.js";

export const PRAZO_PIX_MANUAL_MS = 24 * 60 * 60 * 1000;

type PedidoParaPix = { status: string; criadoEm: Date | string; pagamentoMercadoPagoIniciado?: boolean };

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
    const pixPrazo = obterPrazoPixManual(pedido);
    const pix = pixPrazo && !pixPrazo.vencido && env.PIX_CHAVE && env.PIX_RECEBEDOR ? {
        chave: env.PIX_CHAVE,
        recebedor: env.PIX_RECEBEDOR
    } : null;
    return { pix, pixPrazo };
}
