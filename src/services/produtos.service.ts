import { nomeCategoriaProduto } from "../utils/categorias-produto.js";
import { prisma } from "../lib/prisma.js";
import { Prisma, type TipoEnvioPedido } from "../../generated/prisma/client.js";
import type { MedidasProduto } from "../utils/medidas-produto.js";
import { obterMedidasEnvioPendentes } from "../utils/medidas-produto.js";

type FiltrosProdutos = {
    categoria?: string | null | undefined;
    nome?: string | undefined;
    estoqueBaixo?: boolean | undefined;
    medidasIncompletas?: boolean | undefined;
    publicadoNaLoja?: boolean | undefined;
    tipoEnvio?: TipoEnvioPedido | undefined;
};

type ProdutoResposta = MedidasProduto & {
    categoria: string | null;
    categoriaNome: string;
    descricao: string | null;
    marca: string | null;
    conteudo: string | null;
    validade: string | null;
    medidasEnvioPendentes: string[];
    id: number;
    nome: string;
    preco: number;
    precoCusto?: number | null;
    estoque: number;
    imagemUrl?: string;
    publicadoNaLoja: boolean;
    tipoEnvio: TipoEnvioPedido;
};

const camposPublicosProduto = {
    id: true,
    nome: true,
    categoria: true,
    descricao: true,
    marca: true,
    conteudo: true,
    validade: true,
    preco: true,
    estoque: true,
    imagemUrl: true,
    publicadoNaLoja: true,
    tipoEnvio: true,
    pesoKg: true,
    alturaCm: true,
    larguraCm: true,
    comprimentoCm: true
} satisfies Prisma.ProdutoSelect;

type ProdutoBanco = Prisma.ProdutoGetPayload<{ select: typeof camposPublicosProduto }> & {
    precoCusto?: Prisma.Decimal | null;
};

function formatarProduto(produto: ProdutoBanco): ProdutoResposta {
    const resposta: ProdutoResposta = {
        id: produto.id,
        categoria: produto.categoria,
        categoriaNome: nomeCategoriaProduto(produto.categoria),
        descricao: produto.descricao,
        marca: produto.marca,
        conteudo: produto.conteudo,
        validade: produto.validade?.toISOString().slice(0, 10) ?? null,
        medidasEnvioPendentes: obterMedidasEnvioPendentes(produto),
        pesoKg: produto.pesoKg == null ? null : Number(produto.pesoKg),
        alturaCm: produto.alturaCm,
        larguraCm: produto.larguraCm,
        comprimentoCm: produto.comprimentoCm,
        nome: produto.nome,
        preco: Number(produto.preco),
        estoque: produto.estoque,
        publicadoNaLoja: produto.publicadoNaLoja,
        tipoEnvio: produto.tipoEnvio
    };

    if (produto.imagemUrl !== null) {
        resposta.imagemUrl = produto.imagemUrl;
    }

    if (produto.precoCusto !== undefined) {
        resposta.precoCusto = produto.precoCusto === null ? null : Number(produto.precoCusto);
    }

    return resposta;
}

export async function obterProdutosFiltrados(filtros: FiltrosProdutos, incluirCusto = false) {
    const produtos = await prisma.produto.findMany({
        where: filtros.publicadoNaLoja === undefined ? {} : { publicadoNaLoja: filtros.publicadoNaLoja },
        orderBy: { id: "asc" },
        select: { ...camposPublicosProduto, precoCusto: incluirCusto }
    });

    let produtosFiltrados = produtos.map(formatarProduto);

    if (filtros.categoria !== undefined) produtosFiltrados = produtosFiltrados.filter(produto => produto.categoria === filtros.categoria);

    if (filtros.nome !== undefined) {
        produtosFiltrados = produtosFiltrados.filter((produto) => {
            return produto.nome.toLowerCase().includes(filtros.nome!.toLowerCase());
        });
    }

    if (filtros.estoqueBaixo === true) {
        produtosFiltrados = produtosFiltrados.filter((produto) => produto.estoque <= 5);
    }

    if (filtros.tipoEnvio !== undefined) {
        produtosFiltrados = produtosFiltrados.filter((produto) => produto.tipoEnvio === filtros.tipoEnvio);
    }

    if (filtros.medidasIncompletas === true) {
        produtosFiltrados = produtosFiltrados.filter(produto => produto.medidasEnvioPendentes.length > 0);
    }

    return produtosFiltrados;
}

export async function obterProdutoPorId(id: number, incluirCusto = false) {
    const produto = await prisma.produto.findUnique({
        where: { id },
        select: { ...camposPublicosProduto, precoCusto: incluirCusto }
    });
    return produto ? formatarProduto(produto) : undefined;
}

export async function criarProduto(data: Prisma.ProdutoCreateInput) {
    const produto = await prisma.produto.create({
        data,
        select: { ...camposPublicosProduto, precoCusto: true }
    });
    return formatarProduto(produto);
}

export async function atualizarProdutoPorId(id: number, data: Prisma.ProdutoUpdateInput) {
    try {
        const produto = await prisma.produto.update({
            where: { id },
            data,
            select: { ...camposPublicosProduto, precoCusto: true }
        });
        return formatarProduto(produto);
    } catch (erro) {
        if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2025") return undefined;
        throw erro;
    }
}

export async function removerProdutoPorId(id: number) {
    const produtoExiste = await prisma.produto.findUnique({
        where: {
            id
        }
    });

    if (!produtoExiste) {
        return false;
    }

    try {
        await prisma.produto.delete({
            where: {
                id
            }
        });
    } catch (erro) {
        if (typeof erro === "object" && erro !== null && "code" in erro && erro.code === "P2003") {
            return "emUso";
        }

        throw erro;
    }

    return true;
}
