import { origemFixa } from "../services/entrega-local.js";
import { lerConfiguracaoMercadoPago } from "./mercado-pago.js";
import { lerConfiguracaoEmail } from "./email.js";
import { validarCpf } from "../utils/cpf.js";
const SEGREDO_LOCAL = "segredo-local-de-desenvolvimento";
const SEGREDOS_PROIBIDOS_PRODUCAO = new Set([
    SEGREDO_LOCAL,
    "troque-este-segredo-em-producao",
    "gere-um-segredo-com-npm-run-gerar-segredo"
]);

function carregarEnvLocal() {
    if (typeof process.loadEnvFile !== "function") {
        return;
    }

    try {
        process.loadEnvFile(".env");
    } catch (erro) {
        const erroNode = erro as NodeJS.ErrnoException;

        if (erroNode.code !== "ENOENT") {
            throw erro;
        }
    }
}

function obterTextoObrigatorio(nome: string) {
    const valor = process.env[nome]?.trim();

    if (!valor) {
        throw new Error(`${nome} nao configurada`);
    }

    return valor;
}

function obterTextoOpcional(nome: string, padrao: string) {
    const valor = process.env[nome]?.trim();

    return valor || padrao;
}

function obterPorta() {
    const valor = process.env.PORT?.trim();

    if (!valor) {
        return 3000;
    }

    const porta = Number(valor);

    if (!Number.isInteger(porta) || porta <= 0 || porta > 65535) {
        throw new Error("PORT deve ser um numero entre 1 e 65535");
    }

    return porta;
}

function obterInteiroPositivoOpcional(nome: string, padrao: number) {
    const valor = process.env[nome]?.trim();

    if (!valor) {
        return padrao;
    }

    const numero = Number(valor);

    if (!Number.isInteger(numero) || numero <= 0) {
        throw new Error(`${nome} deve ser um numero inteiro positivo`);
    }

    return numero;
}

function obterBooleanoOpcional(nome: string, padrao: boolean) {
    const valor = process.env[nome]?.trim().toLowerCase();

    if (!valor) {
        return padrao;
    }

    if (["true", "1", "sim", "yes"].includes(valor)) {
        return true;
    }

    if (["false", "0", "nao", "no"].includes(valor)) {
        return false;
    }

    throw new Error(`${nome} deve ser true ou false`);
}

function obterCorHexOpcional(nome: string, padrao: string) {
    const valor = process.env[nome]?.trim();

    if (!valor) {
        return padrao;
    }

    if (!/^#[0-9a-fA-F]{6}$/.test(valor)) {
        throw new Error(`${nome} deve ser uma cor hexadecimal, exemplo: #c52233`);
    }

    return valor;
}

function obterSegredoToken(producao: boolean) {
    const segredo = process.env.AUTH_TOKEN_SECRET?.trim();

    if (!producao) {
        return segredo || SEGREDO_LOCAL;
    }

    if (!segredo) {
        throw new Error("AUTH_TOKEN_SECRET deve ser configurado em producao");
    }

    if (segredo.length < 32) {
        throw new Error("AUTH_TOKEN_SECRET deve ter pelo menos 32 caracteres em producao");
    }

    if (SEGREDOS_PROIBIDOS_PRODUCAO.has(segredo)) {
        throw new Error("AUTH_TOKEN_SECRET de exemplo nao pode ser usado em producao");
    }

    return segredo;
}

function obterEmailContato(producao: boolean) {
    const email = process.env.LOJA_CONTATO_EMAIL?.trim() || (producao ? "" : "enviatudojapao@gmail.com");
    if ((!email && producao) || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
        throw new Error("Configure LOJA_CONTATO_EMAIL com um e-mail publico valido antes de publicar.");
    }
    return email;
}

function obterIdentificacaoVendedor() {
    const nome = obterTextoOpcional("LOJA_VENDEDOR_NOME_PUBLICO", "");
    const documento = obterTextoOpcional("LOJA_VENDEDOR_DOCUMENTO_PUBLICO", "").toUpperCase();
    const endereco = obterTextoOpcional("LOJA_VENDEDOR_ENDERECO_PUBLICO", "");
    if (!nome || !documento || !endereco) return null;

    const cpfValido = !validarCpf(documento, true);
    const formatoCnpj = /^(?:[A-Z0-9]{12}\d{2}|[A-Z0-9]{2}\.[A-Z0-9]{3}\.[A-Z0-9]{3}\/[A-Z0-9]{4}-\d{2})$/;
    if (!cpfValido && !formatoCnpj.test(documento)) {
        throw new Error("Informe o CPF ou CNPJ do vendedor em LOJA_VENDEDOR_DOCUMENTO_PUBLICO.");
    }

    return { nome, documento, tipoDocumento: cpfValido ? "CPF" : "CNPJ", endereco };
}

carregarEnvLocal();

const nodeEnv = process.env.NODE_ENV?.trim() || "development";
const producao = nodeEnv === "production";

const modoFrete = obterTextoOpcional("FRETE_MODO", "melhor_envio");
const whatsapp = obterTextoOpcional("LOJA_WHATSAPP", "").replace(/\D/g, "");
if (!["local", "melhor_envio"].includes(modoFrete)) throw new Error("FRETE_MODO inválido");
if (modoFrete === "local" && !/^[1-9]\d{9,10}$/.test(whatsapp)) throw new Error("Configure LOJA_WHATSAPP com DDD, sem +55");

export const env = {
    ENTREGA_LOCAL: modoFrete === "local",
    LOJA_WHATSAPP: whatsapp,
    ORIGEM_FIXA: origemFixa(obterTextoOpcional("FRETE_ORIGEM_COORDENADAS", "")),
    MERCADO_PAGO: lerConfiguracaoMercadoPago(process.env),
    EMAIL_RECUPERACAO: lerConfiguracaoEmail(process.env, producao),
    NODE_ENV: nodeEnv,
    IS_PRODUCTION: producao,
    PORT: obterPorta(),
    APP_NOME: obterTextoOpcional("APP_NOME", "HK Nippon store"),
    LOJA_CONTATO_EMAIL: obterEmailContato(producao),
    LOJA_VENDEDOR_PUBLICO: obterIdentificacaoVendedor(),
    LOJA_PREVIA_SENHA: process.env.LOJA_PREVIA_SENHA ?? "",
    LOJA_HERO_ETIQUETA: obterTextoOpcional("LOJA_HERO_ETIQUETA", "Importados do Japão"),
    LOJA_HERO_TITULO: obterTextoOpcional("LOJA_HERO_TITULO", "Beleza e cuidados para o dia a dia"),
    LOJA_HERO_DESCRICAO: obterTextoOpcional("LOJA_HERO_DESCRICAO", "Explore nossa seleção de skincare, maquiagem e cuidados pessoais."),
    LOJA_HERO_IMAGEM_URL: obterTextoOpcional("LOJA_HERO_IMAGEM_URL", "/loja/assets/hero-beleza.jpg"),
    LOJA_COR_PRINCIPAL: obterCorHexOpcional("LOJA_COR_PRINCIPAL", "#c52233"),
    LOJA_COR_PRINCIPAL_ESCURO: obterCorHexOpcional("LOJA_COR_PRINCIPAL_ESCURO", "#8e1724"),
    LOJA_ATENDIMENTO_TEXTO: obterTextoOpcional("LOJA_ATENDIMENTO_TEXTO", "Atendimento pelo WhatsApp apos a confirmacao do pedido."),
    DATABASE_URL: obterTextoObrigatorio("DATABASE_URL"),
    AUTH_TOKEN_SECRET: obterSegredoToken(producao),
    UPLOADS_DIR: obterTextoOpcional("UPLOADS_DIR", "public/uploads"),
    PIX_CHAVE: obterTextoOpcional("PIX_CHAVE", ""),
    PIX_RECEBEDOR: obterTextoOpcional("PIX_RECEBEDOR", ""),
    FRETE_CEP_ORIGEM: obterTextoOpcional("FRETE_CEP_ORIGEM", "").replace(/\D/g, ""),
    MELHOR_ENVIO_AMBIENTE: obterTextoOpcional("MELHOR_ENVIO_AMBIENTE", "sandbox"),
    MELHOR_ENVIO_TOKEN: obterTextoOpcional("MELHOR_ENVIO_TOKEN", ""),
    MELHOR_ENVIO_CONTATO: obterTextoOpcional("MELHOR_ENVIO_CONTATO", ""),
    TRUST_PROXY: obterBooleanoOpcional("TRUST_PROXY", false),
    LOG_REQUESTS: obterBooleanoOpcional("LOG_REQUESTS", true),
    PUBLIC_WRITE_MAX_REQUISICOES: obterInteiroPositivoOpcional("PUBLIC_WRITE_MAX_REQUISICOES", 30),
    PUBLIC_WRITE_JANELA_MINUTOS: obterInteiroPositivoOpcional("PUBLIC_WRITE_JANELA_MINUTOS", 10),
    PUBLIC_TRACKING_MAX_CONSULTAS: obterInteiroPositivoOpcional("PUBLIC_TRACKING_MAX_CONSULTAS", 60),
    PUBLIC_TRACKING_JANELA_MINUTOS: obterInteiroPositivoOpcional("PUBLIC_TRACKING_JANELA_MINUTOS", 10),
    ADMIN_LOGIN_MAX_TENTATIVAS: obterInteiroPositivoOpcional("ADMIN_LOGIN_MAX_TENTATIVAS", 5),
    ADMIN_LOGIN_BLOQUEIO_MINUTOS: obterInteiroPositivoOpcional("ADMIN_LOGIN_BLOQUEIO_MINUTOS", 15)
};
