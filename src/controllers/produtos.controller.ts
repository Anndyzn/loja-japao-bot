import { categoriasProduto, validarCategoriaProduto } from "../utils/categorias-produto.js";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Request, Response } from "express";
import { env } from "../config/env.js";
import { camposMedidas, validarMedidasProduto, extrairMedidasProduto } from "../utils/medidas-produto.js";
import {
    atualizarImagemProduto, atualizarProdutoPorId, criarProduto, imagemProdutoTemReferencia,
    obterProdutoPorId, obterProdutosFiltrados, removerProdutoPorId, type CampoImagemProduto
} from "../services/produtos.service.js";
import { obterParametrosPaginacao, paginarLista } from "../utils/paginacao.js";
import { idEhInvalido, validarAtualizacaoProduto, validarCriacaoProduto, validarDetalhesProduto } from "../utils/validacoes.js";

const DIRETORIO_UPLOAD_PRODUTOS = join(env.UPLOADS_DIR, "produtos");
const LIMITE_IMAGEM_BYTES = 3 * 1024 * 1024;
const PREFIXO_URL_UPLOAD_PRODUTOS = "/uploads/produtos/";

const extensoesPorMime = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
} as const;

function imagemConfereTipo(tipoMime: keyof typeof extensoesPorMime, conteudo: Buffer) {
    if (tipoMime === "image/jpeg") {
        return conteudo.length >= 3 &&
            conteudo[0] === 0xff &&
            conteudo[1] === 0xd8 &&
            conteudo[2] === 0xff;
    }

    if (tipoMime === "image/png") {
        return conteudo.length >= 8 &&
            conteudo[0] === 0x89 &&
            conteudo[1] === 0x50 &&
            conteudo[2] === 0x4e &&
            conteudo[3] === 0x47 &&
            conteudo[4] === 0x0d &&
            conteudo[5] === 0x0a &&
            conteudo[6] === 0x1a &&
            conteudo[7] === 0x0a;
    }

    return conteudo.length >= 12 &&
        conteudo.subarray(0, 4).toString("ascii") === "RIFF" &&
        conteudo.subarray(8, 12).toString("ascii") === "WEBP";
}

type ResultadoImagemProduto =
    | {
        mensagemErro: string;
    }
    | {
        conteudo: Buffer;
        extensao: string;
    };

function textoOpcional(valor: unknown) {
    if (typeof valor !== "string") {
        return undefined;
    }

    const texto = valor.trim();

    return texto === "" ? undefined : texto;
}

function validarDescricaoProduto(valor: unknown) {
    if (valor !== undefined && valor !== null && (typeof valor !== "string" || valor.trim().length > 2000)) {
        return "Descricao deve ser um texto de ate 2000 caracteres";
    }
    return undefined;
}

function campoImagemDaRota(posicao: unknown): CampoImagemProduto | undefined {
    if (posicao === undefined || posicao === "principal") return "imagemUrl";
    if (posicao === "adicional1") return "imagemAdicional1Url";
    if (posicao === "adicional2") return "imagemAdicional2Url";
    return undefined;
}

async function removerArquivoImagemProduto(produtoId: number, imagemUrl: string | null) {
    const prefixo = PREFIXO_URL_UPLOAD_PRODUTOS + "produto-" + produtoId + "-";
    if (!imagemUrl?.startsWith(prefixo) || !/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(imagemUrl.slice(prefixo.length))) return;

    try {
        // A remoção ocorre depois da transação e preserva URLs ainda usadas no catálogo.
        if (await imagemProdutoTemReferencia(imagemUrl)) return;
        const nomeArquivo = imagemUrl.slice(PREFIXO_URL_UPLOAD_PRODUTOS.length);
        await unlink(join(DIRETORIO_UPLOAD_PRODUTOS, nomeArquivo));
    } catch (erro) {
        const erroNode = erro as NodeJS.ErrnoException;
        if (erroNode.code !== "ENOENT") console.warn("Nao foi possivel remover arquivo de imagem do produto:", erro);
    }
}

function decodificarImagemProduto(valor: unknown): ResultadoImagemProduto {
    if (typeof valor !== "string") {
        return {
            mensagemErro: "Imagem deve ser enviada em base64"
        };
    }

    const resultado = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(valor);

    if (!resultado) {
        return {
            mensagemErro: "Imagem deve ser JPG, PNG ou WEBP"
        };
    }

    const tipoMime = resultado[1] as keyof typeof extensoesPorMime | undefined;
    const base64 = resultado[2];

    if (!tipoMime || !base64) {
        return {
            mensagemErro: "Imagem deve ser JPG, PNG ou WEBP"
        };
    }

    const conteudo = Buffer.from(base64, "base64");

    if (conteudo.length === 0) {
        return {
            mensagemErro: "Imagem nao pode estar vazia"
        };
    }

    if (!imagemConfereTipo(tipoMime, conteudo)) {
        return {
            mensagemErro: "Conteudo da imagem nao confere com JPG, PNG ou WEBP"
        };
    }

    if (conteudo.length > LIMITE_IMAGEM_BYTES) {
        return {
            mensagemErro: "Imagem deve ter no maximo 3MB"
        };
    }

    return {
        conteudo,
        extensao: extensoesPorMime[tipoMime]
    };
}

export function listarCategoriasProdutos(_req: Request, res: Response) {
    return res.json(categoriasProduto);
}

export async function listarProdutos(req: Request, res: Response) {
    res.setHeader("Cache-Control", "no-store");
    const { categoria, nome, marca, estoqueBaixo, publicadoNaLoja, medidasIncompletas, tipoEnvio, pagina, limite } = req.query;
    const adminAutenticado = Boolean(res.locals.adminAutenticado);

    if (categoria !== undefined && (typeof categoria !== "string" || (categoria !== "sem_categoria" && validarCategoriaProduto(categoria)))) {
        return res.status(400).json({ mensagem: "Filtro de categoria inválido" });
    }

    if (nome !== undefined && typeof nome !== "string") {
        return res.status(400).json({
            mensagem: "Filtro nome deve ser texto"
        });
    }

    if (marca !== undefined && (typeof marca !== "string" || marca.trim().length > 120)) {
        return res.status(400).json({ mensagem: "Filtro de marca deve ser um texto de até 120 caracteres" });
    }

    if (estoqueBaixo !== undefined && estoqueBaixo !== "true" && estoqueBaixo !== "false") {
        return res.status(400).json({
            mensagem: "Filtro estoqueBaixo deve ser true ou false"
        });
    }

    if (publicadoNaLoja !== undefined && publicadoNaLoja !== "true" && publicadoNaLoja !== "false") {
        return res.status(400).json({
            mensagem: "Filtro publicadoNaLoja deve ser true ou false"
        });
    }

    if (!adminAutenticado && publicadoNaLoja === "false") {
        return res.status(403).json({ mensagem: "Produtos internos são exclusivos do painel admin." });
    }

    if (medidasIncompletas !== undefined && medidasIncompletas !== "true" && medidasIncompletas !== "false") {
        return res.status(400).json({ mensagem: "Filtro medidasIncompletas deve ser true ou false" });
    }

    if (tipoEnvio !== undefined && tipoEnvio !== "nacional" && tipoEnvio !== "internacional_direto") {
        return res.status(400).json({
            mensagem: "Filtro tipoEnvio deve ser nacional ou internacional_direto"
        });
    }

    const produtosFiltrados = await obterProdutosFiltrados({
        categoria: categoria === "sem_categoria" ? null : typeof categoria === "string" ? categoria : undefined,
        nome: typeof nome === "string" && nome.trim() !== "" ? nome.trim() : undefined,
        marca: marca?.trim() || undefined,
        estoqueBaixo: estoqueBaixo === "true",
        medidasIncompletas: medidasIncompletas === "true",
        publicadoNaLoja: adminAutenticado && publicadoNaLoja === undefined ? undefined : publicadoNaLoja !== "false",
        tipoEnvio: tipoEnvio === "nacional" || tipoEnvio === "internacional_direto" ? tipoEnvio : undefined
    }, adminAutenticado);

    const paginacao = obterParametrosPaginacao(pagina, limite);

    if (paginacao.mensagemErro) {
        return res.status(400).json({
            mensagem: paginacao.mensagemErro
        });
    }

    return res.json(paginarLista(produtosFiltrados, paginacao.pagina!, paginacao.limite!));
}

export async function buscarProdutoPorId(req: Request, res: Response) {
    res.setHeader("Cache-Control", "no-store");
    const id = Number(req.params.id);

    if (idEhInvalido(id)) {
        return res.status(400).json({
            mensagem: "ID deve ser um número inteiro positivo"
        });
    }

    const produto = await obterProdutoPorId(id, Boolean(res.locals.adminAutenticado));

    if (!produto || (!produto.publicadoNaLoja && !res.locals.adminAutenticado)) {
        return res.status(404).json({
            mensagem: "Produto não encontrado"
        });
    }

    return res.json(produto);
}

export async function cadastrarProduto(req: Request, res: Response) {
    const { categoria, descricao, nome, preco, estoque, imagemUrl, publicadoNaLoja, tipoEnvio } = req.body;

    const erroValidacao = validarCategoriaProduto(categoria) || validarDescricaoProduto(descricao) || validarCriacaoProduto(nome, preco, estoque, imagemUrl, publicadoNaLoja, tipoEnvio) || validarMedidasProduto(req.body);

    if (erroValidacao) {
        return res.status(400).json({
            mensagem: erroValidacao
        });
    }

    const produtoPublicado = typeof publicadoNaLoja === "boolean" ? publicadoNaLoja : true;
    const tipoEnvioProduto = tipoEnvio === "internacional_direto" ? "internacional_direto" : "nacional";
    const detalhes = validarDetalhesProduto(req.body);
    if ("mensagem" in detalhes) return res.status(400).json(detalhes);

    const novoProduto = await criarProduto({
        nome: nome.trim(),
        preco,
        estoque,
        imagemUrl: textoOpcional(imagemUrl) ?? null,
        publicadoNaLoja: produtoPublicado,
        tipoEnvio: tipoEnvioProduto,
        categoria: categoria ?? null,
        descricao: textoOpcional(descricao) ?? null,
        ...extrairMedidasProduto(req.body),
        ...detalhes.dados
    });

    return res.status(201).json(novoProduto);
}

export async function atualizarProduto(req: Request, res: Response) {
    const id = Number(req.params.id);

    if (idEhInvalido(id)) {
        return res.status(400).json({
            mensagem: "ID deve ser um número inteiro positivo"
        });
    }

    const { categoria, descricao, nome, preco, estoque, imagemUrl, publicadoNaLoja, tipoEnvio } = req.body;

    const detalhes = validarDetalhesProduto(req.body);
    if ("mensagem" in detalhes) return res.status(400).json(detalhes);

    const temCamposAdicionais = categoria !== undefined || descricao !== undefined ||
        camposMedidas.some(campo => req.body[campo] !== undefined) || Object.keys(detalhes.dados).length > 0;
    const erroCampos = validarAtualizacaoProduto(nome, preco, estoque, imagemUrl, publicadoNaLoja, tipoEnvio, temCamposAdicionais);
    const erroValidacao = validarCategoriaProduto(categoria) || validarDescricaoProduto(descricao) || erroCampos || validarMedidasProduto(req.body);

    if (erroValidacao) {
        return res.status(400).json({
            mensagem: erroValidacao
        });
    }

    const produto = await atualizarProdutoPorId(id, {
        ...(typeof nome === "string" ? { nome: nome.trim() } : {}),
        preco,
        estoque,
        ...(typeof imagemUrl === "string" ? { imagemUrl: imagemUrl.trim() } : {}),
        publicadoNaLoja,
        tipoEnvio,
        categoria,
        ...(descricao !== undefined ? { descricao: textoOpcional(descricao) ?? null } : {}),
        ...extrairMedidasProduto(req.body),
        ...detalhes.dados
    });

    if (!produto) {
        return res.status(404).json({
            mensagem: "Produto não encontrado"
        });
    }

    return res.json(produto);
}

export async function enviarImagemProduto(req: Request, res: Response) {
    const id = Number(req.params.id);

    if (idEhInvalido(id)) {
        return res.status(400).json({
            mensagem: "ID deve ser um numero inteiro positivo"
        });
    }

    const campo = campoImagemDaRota(req.params.posicao);
    if (!campo) return res.status(400).json({ mensagem: "Escolha a foto principal ou uma das duas adicionais" });

    const resultadoImagem = decodificarImagemProduto(req.body?.imagem);

    if ("mensagemErro" in resultadoImagem) {
        return res.status(400).json({
            mensagem: resultadoImagem.mensagemErro
        });
    }

    await mkdir(DIRETORIO_UPLOAD_PRODUTOS, {
        recursive: true
    });

    const nomeArquivo = `produto-${id}-${randomUUID()}.${resultadoImagem.extensao}`;
    const caminhoArquivo = join(DIRETORIO_UPLOAD_PRODUTOS, nomeArquivo);
    const imagemUrl = PREFIXO_URL_UPLOAD_PRODUTOS + nomeArquivo;
    let atualizacao;
    try {
        await writeFile(caminhoArquivo, resultadoImagem.conteudo, { flag: "wx" });
        atualizacao = await atualizarImagemProduto(id, campo, imagemUrl);
    } catch (erro) {
        await removerArquivoImagemProduto(id, imagemUrl);
        throw erro;
    }

    if (!atualizacao) {
        await removerArquivoImagemProduto(id, imagemUrl);
        return res.status(404).json({ mensagem: "Produto não encontrado" });
    }
    await removerArquivoImagemProduto(id, atualizacao.imagemAnterior);
    return res.json(atualizacao.produto);
}

export async function removerImagemProduto(req: Request, res: Response) {
    const id = Number(req.params.id);

    if (idEhInvalido(id)) {
        return res.status(400).json({
            mensagem: "ID deve ser um numero inteiro positivo"
        });
    }

    const campo = campoImagemDaRota(req.params.posicao);
    if (!campo) return res.status(400).json({ mensagem: "Escolha a foto principal ou uma das duas adicionais" });

    const atualizacao = await atualizarImagemProduto(id, campo, null);
    if (!atualizacao) return res.status(404).json({ mensagem: "Produto não encontrado" });
    await removerArquivoImagemProduto(id, atualizacao.imagemAnterior);
    return res.json(atualizacao.produto);
}

export async function removerProduto(req: Request, res: Response) {
    const id = Number(req.params.id);

    if (idEhInvalido(id)) {
        return res.status(400).json({
            mensagem: "ID deve ser um número inteiro positivo"
        });
    }

    const imagensRemovidas = await removerProdutoPorId(id);

    if (imagensRemovidas === "emUso") {
        return res.status(409).json({
            mensagem: "Produto possui pedidos vinculados. Despublique da loja em vez de excluir."
        });
    }

    if (!imagensRemovidas) {
        return res.status(404).json({
            mensagem: "Produto não encontrado"
        });
    }

    await Promise.all(Object.values(imagensRemovidas).map(url => removerArquivoImagemProduto(id, url)));

    return res.json({
        mensagem: "Produto removido com sucesso"
    });
}
