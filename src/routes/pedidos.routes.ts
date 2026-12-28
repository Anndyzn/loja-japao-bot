import { exigirCliente, protegerAcaoCliente } from "../middlewares/cliente.middleware.js";
import { Router } from "express";
import { atualizarRastreioPedido, acompanharPedido, atualizarStatusPedido, buscarPedidoPorId, cadastrarPedido, listarPedidos, listarPedidosPorCliente } from "../controllers/pedidos.controller.js";
import { exigirAdmin } from "../middlewares/auth.middleware.js";
import { limitarAcompanhamentoPublico, limitarEscritaPublica } from "../middlewares/rate-limit.middleware.js";
import { conferirEstoqueDevolucao, orientarPosVenda, confirmarRecebimento, atualizarPosVenda, ErroPosVenda, listarPosVenda, solicitarPosVenda } from "../services/pos-venda.service.js";

export const pedidosRoutes = Router();

pedidosRoutes.get("/", exigirAdmin, listarPedidos);

pedidosRoutes.get("/cliente/:clienteId", exigirAdmin, listarPedidosPorCliente);

pedidosRoutes.get("/:id/acompanhamento", exigirCliente, limitarAcompanhamentoPublico, acompanharPedido);

pedidosRoutes.post("/:id/recebimento", protegerAcaoCliente, exigirCliente, limitarEscritaPublica, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ mensagem: "Pedido inválido." });
    return res.json(await confirmarRecebimento(id, res.locals.clienteId as number));
});

pedidosRoutes.post("/:id/pos-venda", protegerAcaoCliente, exigirCliente, limitarEscritaPublica, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ mensagem: "Pedido invalido." });
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body) ||
        Object.keys(req.body).some(chave => !["tipo", "descricao"].includes(chave)))
        return res.status(400).json({ mensagem: "Dados da solicitacao invalidos." });
    const resultado = await solicitarPosVenda(id, res.locals.clienteId as number, req.body.tipo, req.body.descricao);
    return res.status(resultado.criadoAgora ? 201 : 200).json(resultado);
});
pedidosRoutes.get("/:id/pos-venda", exigirAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ mensagem: "Pedido invalido." });
    return res.json(await listarPosVenda(id));
});
pedidosRoutes.patch("/:id/pos-venda/:solicitacaoId", exigirAdmin, async (req, res) => {
    const id = Number(req.params.id), solicitacaoId = Number(req.params.solicitacaoId);
    if (!Number.isSafeInteger(id) || id <= 0 || !Number.isSafeInteger(solicitacaoId) || solicitacaoId <= 0)
        return res.status(400).json({ mensagem: "Solicitacao invalida." });
    if (req.body && Object.keys(req.body).length === 1 && Object.hasOwn(req.body, "orientacao")) {
        return res.json(await orientarPosVenda(id, solicitacaoId, req.body.orientacao));
    }
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body) ||
        Object.keys(req.body).some(chave => !["status", "resolucao"].includes(chave)))
        return res.status(400).json({ mensagem: "Dados da solicitacao invalidos." });
    return res.json(await atualizarPosVenda(id, solicitacaoId, req.body.status, req.body.resolucao));
});

pedidosRoutes.patch("/:id/itens/:itemId/reposicao", exigirAdmin, async (req, res) => {
    const id = Number(req.params.id), itemId = Number(req.params.itemId);
    if (![id, itemId].every(n => Number.isSafeInteger(n) && n > 0 && n <= 2147483647))
        return res.status(400).json({ mensagem: "Pedido ou item inválido." });
    if (!req.body || Object.keys(req.body).length !== 1 || !Object.hasOwn(req.body, "quantidade"))
        return res.status(400).json({ mensagem: "Informe apenas a quantidade a repor." });
    return res.json(await conferirEstoqueDevolucao(id, itemId, req.body.quantidade));
});

pedidosRoutes.get("/:id", exigirAdmin, buscarPedidoPorId);

pedidosRoutes.post("/", exigirAdmin, limitarEscritaPublica, cadastrarPedido);

pedidosRoutes.patch("/:id/status", exigirAdmin, atualizarStatusPedido);

pedidosRoutes.patch("/:id/rastreio", exigirAdmin, atualizarRastreioPedido);

pedidosRoutes.use(((erro, _req, res, next) => {
    if (erro instanceof ErroPosVenda) return res.status(erro.status).json({ mensagem: erro.message });
    return next(erro);
}) as import("express").ErrorRequestHandler);
