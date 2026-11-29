import { exigirCliente, protegerAcaoCliente } from "../middlewares/cliente.middleware.js";
import { Router } from "express";
import { atualizarRastreioPedido, acompanharPedido, atualizarStatusPedido, buscarPedidoPorId, cadastrarPedido, listarPedidos, listarPedidosPorCliente } from "../controllers/pedidos.controller.js";
import { exigirAdmin } from "../middlewares/auth.middleware.js";
import { limitarAcompanhamentoPublico, limitarEscritaPublica } from "../middlewares/rate-limit.middleware.js";
import { atualizarPosVenda, ErroPosVenda, listarPosVenda, solicitarPosVenda } from "../services/pos-venda.service.js";

export const pedidosRoutes = Router();

pedidosRoutes.get("/", exigirAdmin, listarPedidos);

pedidosRoutes.get("/cliente/:clienteId", exigirAdmin, listarPedidosPorCliente);

pedidosRoutes.get("/:id/acompanhamento", exigirCliente, limitarAcompanhamentoPublico, acompanharPedido);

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
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body) ||
        Object.keys(req.body).some(chave => !["status", "resolucao"].includes(chave)))
        return res.status(400).json({ mensagem: "Dados da solicitacao invalidos." });
    return res.json(await atualizarPosVenda(id, solicitacaoId, req.body.status, req.body.resolucao));
});

pedidosRoutes.get("/:id", exigirAdmin, buscarPedidoPorId);

pedidosRoutes.post("/", exigirAdmin, limitarEscritaPublica, cadastrarPedido);

pedidosRoutes.patch("/:id/status", exigirAdmin, atualizarStatusPedido);

pedidosRoutes.patch("/:id/rastreio", exigirAdmin, atualizarRastreioPedido);

pedidosRoutes.use(((erro, _req, res, next) => {
    if (erro instanceof ErroPosVenda) return res.status(erro.status).json({ mensagem: erro.message });
    return next(erro);
}) as import("express").ErrorRequestHandler);
