import { Router } from "express";
import { listarCategoriasProdutos, atualizarProduto, buscarProdutoPorId, cadastrarProduto, enviarImagemProduto, listarProdutos, removerImagemProduto, removerProduto } from "../controllers/produtos.controller.js";
import { exigirAdmin, validarAdminQuandoInformado } from "../middlewares/auth.middleware.js";

export const produtosRoutes = Router();

produtosRoutes.get("/", validarAdminQuandoInformado, listarProdutos);

produtosRoutes.get("/categorias", listarCategoriasProdutos);

produtosRoutes.get("/:id", validarAdminQuandoInformado, buscarProdutoPorId);

produtosRoutes.post("/", exigirAdmin, cadastrarProduto);

produtosRoutes.patch("/:id", exigirAdmin, atualizarProduto);

produtosRoutes.post(["/:id/imagem", "/:id/imagem/:posicao"], exigirAdmin, enviarImagemProduto);

produtosRoutes.delete(["/:id/imagem", "/:id/imagem/:posicao"], exigirAdmin, removerImagemProduto);

produtosRoutes.delete("/:id", exigirAdmin, removerProduto);
