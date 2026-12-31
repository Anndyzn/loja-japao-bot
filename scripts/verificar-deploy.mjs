import { access, mkdir } from "node:fs/promises";
import { constants } from "node:fs";
import { resolve } from "node:path";

const SEGREDOS_PROIBIDOS = new Set([
    "segredo-local-de-desenvolvimento",
    "troque-este-segredo-em-producao",
    "gere-um-segredo-com-npm-run-gerar-segredo"
]);
const SENHAS_ADMIN_PROIBIDAS = new Set([
    "admin123",
    "123456",
    "12345678",
    "password",
    "senha123",
    "troque-esta-senha"
]);
const EMAILS_ADMIN_PROIBIDOS = new Set([
    "admin@example.com",
    "seu-email-admin"
]);
const PLACEHOLDERS_FRETE = new Set([
    "cole-seu-token-sandbox-aqui",
    "seu-email@example.com",
    "00000000"
]);
const PLACEHOLDERS_LOJA = new Set([
    "nome da loja",
    "categoria ou chamada curta",
    "titulo principal da loja",
    "descricao curta da proposta da loja"
]);

const erros = [];
const avisos = [];
const oks = [];

function carregarEnv() {
    if (typeof process.loadEnvFile !== "function") {
        avisos.push("Versao do Node nao possui process.loadEnvFile; variaveis devem vir do ambiente.");
        return;
    }

    try {
        process.loadEnvFile(".env");
        oks.push(".env carregado");
    } catch (erro) {
        if (erro?.code === "ENOENT") {
            avisos.push(".env nao encontrado; usando apenas variaveis do ambiente.");
            return;
        }

        throw erro;
    }
}

function obterVariavel(nome) {
    return process.env[nome]?.trim() ?? "";
}

function exigirVariavel(nome) {
    const valor = obterVariavel(nome);

    if (!valor) {
        erros.push(`${nome} nao configurada`);
        return "";
    }

    oks.push(`${nome} configurada`);
    return valor;
}

function validarBooleano(nome) {
    const valor = obterVariavel(nome);

    if (!valor) {
        return;
    }

    if (!["true", "false", "1", "0", "sim", "nao", "yes", "no"].includes(valor.toLowerCase())) {
        erros.push(`${nome} deve ser true ou false`);
        return;
    }

    oks.push(`${nome} valido`);
}

function validarInteiroPositivo(nome) {
    const valor = obterVariavel(nome);

    if (!valor) {
        return;
    }

    const numero = Number(valor);

    if (!Number.isInteger(numero) || numero <= 0) {
        erros.push(`${nome} deve ser um numero inteiro positivo`);
        return;
    }

    oks.push(`${nome} valido`);
}

function validarSegredo() {
    const segredo = exigirVariavel("AUTH_TOKEN_SECRET");

    if (!segredo) {
        return;
    }

    if (segredo.length < 32) {
        erros.push("AUTH_TOKEN_SECRET deve ter pelo menos 32 caracteres");
    }

    if (SEGREDOS_PROIBIDOS.has(segredo)) {
        erros.push("AUTH_TOKEN_SECRET ainda esta com valor de exemplo/desenvolvimento");
    }
}

async function validarUploadsDir() {
    const uploadsDir = obterVariavel("UPLOADS_DIR") || "public/uploads";
    const caminho = resolve(uploadsDir);

    try {
        await mkdir(caminho, {
            recursive: true
        });
        await access(caminho, constants.W_OK);
        oks.push("UPLOADS_DIR existe e permite escrita");
    } catch {
        erros.push("UPLOADS_DIR nao permite escrita ou nao pode ser criado");
    }
}

function validarAmbiente() {
    const nodeEnv = obterVariavel("NODE_ENV") || "development";

    if (nodeEnv !== "production") {
        avisos.push(`NODE_ENV atual e "${nodeEnv}". Para publicar, use NODE_ENV=production.`);
    } else {
        oks.push("NODE_ENV=production");
    }
}

function validarDatabaseUrl() {
    const databaseUrl = exigirVariavel("DATABASE_URL");

    if (!databaseUrl) {
        return;
    }

    if (!databaseUrl.startsWith("postgresql://") && !databaseUrl.startsWith("postgres://")) {
        erros.push("DATABASE_URL deve usar postgresql:// ou postgres://");
        return;
    }

    oks.push("DATABASE_URL parece ser PostgreSQL");
}

function validarAdminInicial() {
    const nodeEnv = obterVariavel("NODE_ENV") || "development";
    const email = obterVariavel("ADMIN_EMAIL");
    const senha = obterVariavel("ADMIN_PASSWORD");
    const algumaVariavelAdmin = email || senha;

    if (!algumaVariavelAdmin) {
        avisos.push("ADMIN_EMAIL e ADMIN_PASSWORD nao configurados; configure antes de usar db:seed para criar admin inicial.");
        return;
    }

    if (!email) {
        erros.push("ADMIN_EMAIL nao configurado");
    } else if (!email.includes("@")) {
        erros.push("ADMIN_EMAIL parece invalido");
    } else if (EMAILS_ADMIN_PROIBIDOS.has(email.toLowerCase())) {
        erros.push("ADMIN_EMAIL nao pode usar valor de exemplo");
    } else {
        oks.push("ADMIN_EMAIL configurado");
    }

    if (!senha) {
        erros.push("ADMIN_PASSWORD nao configurado");
        return;
    }

    if (senha.length < 10) {
        const mensagem = "ADMIN_PASSWORD deve ter pelo menos 10 caracteres";

        if (nodeEnv === "production") {
            erros.push(mensagem);
        } else {
            avisos.push(mensagem + " antes de publicar.");
        }
    } else {
        oks.push("ADMIN_PASSWORD tem tamanho minimo");
    }

    if (SENHAS_ADMIN_PROIBIDAS.has(senha.toLowerCase())) {
        erros.push("ADMIN_PASSWORD nao pode usar senha padrao ou fraca");
    }
}

function validarPixManual() {
    const nodeEnv = obterVariavel("NODE_ENV") || "development";
    const chave = obterVariavel("PIX_CHAVE");
    const recebedor = obterVariavel("PIX_RECEBEDOR");

    if (chave && recebedor) {
        oks.push("PIX_CHAVE e PIX_RECEBEDOR configurados");
        return;
    }

    const mensagem = "PIX_CHAVE e PIX_RECEBEDOR devem ser configurados para o checkout Pix";

    if (nodeEnv === "production") {
        erros.push(mensagem);
        return;
    }

    avisos.push(mensagem + " antes de publicar.");
}

function validarFrete() {
    const producao = obterVariavel("NODE_ENV") === "production";
    const problemas = producao ? erros : avisos;
    const ambiente = obterVariavel("MELHOR_ENVIO_AMBIENTE") || "sandbox";
    const cepOrigem = obterVariavel("FRETE_CEP_ORIGEM").replace(/\D/g, "");
    const token = obterVariavel("MELHOR_ENVIO_TOKEN");
    const contato = obterVariavel("MELHOR_ENVIO_CONTATO");

    if (!/^\d{8}$/.test(cepOrigem) || PLACEHOLDERS_FRETE.has(cepOrigem)) problemas.push("FRETE_CEP_ORIGEM deve conter os 8 digitos reais do CEP de postagem");
    if (obterVariavel("FRETE_MODO") === "local") {
        if (!/^[1-9]\d{9,10}$/.test(obterVariavel("LOJA_WHATSAPP").replace(/\D/g, ""))) erros.push("Configure LOJA_WHATSAPP com DDD");
        else oks.push("Entrega local e retirada agendada configuradas");
        return;
    }
    if (!token || PLACEHOLDERS_FRETE.has(token)) problemas.push("MELHOR_ENVIO_TOKEN nao configurado; cotacao de frete indisponivel");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contato) || PLACEHOLDERS_FRETE.has(contato)) problemas.push("MELHOR_ENVIO_CONTATO deve ser um email valido e real");
    if (!["sandbox", "production"].includes(ambiente)) erros.push("MELHOR_ENVIO_AMBIENTE deve ser sandbox ou production");
    else if (ambiente === "sandbox") problemas.push("Frete em sandbox: apenas simulacao. Para publicar, configure production e o token de producao");
    else oks.push("Frete configurado para consultar o ambiente de producao");
}

function validarRecuperacaoSenha() {
    const producao = obterVariavel("NODE_ENV") === "production";
    const nomes = ["SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "SMTP_REMETENTE", "APP_URL_PUBLICA"];
    const configuracaoIniciada = nomes.some(nome => obterVariavel(nome));

    if (!configuracaoIniciada) {
        const mensagem = "Recuperacao de senha indisponivel: configure APP_URL_PUBLICA e SMTP antes de publicar";
        (producao ? erros : avisos).push(mensagem);
        return;
    }

    // A API exige todos esses campos quando qualquer um deles foi informado.
    for (const nome of nomes) {
        if (!obterVariavel(nome)) erros.push(nome + " deve ser configurada para recuperar senhas por e-mail");
    }

    const porta = Number(obterVariavel("SMTP_PORT") || "587");
    if (![465, 587].includes(porta)) erros.push("SMTP_PORT deve ser 465 (TLS) ou 587 (STARTTLS)");

    const remetente = obterVariavel("SMTP_REMETENTE");
    if (remetente && !/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(remetente)) {
        erros.push("SMTP_REMETENTE deve conter apenas um e-mail valido");
    }

    const origem = obterVariavel("APP_URL_PUBLICA");
    if (origem) {
        try {
            const url = new URL(origem);
            if (url.username || url.password || url.search || url.hash || url.pathname !== "/" ||
                !["https:", "http:"].includes(url.protocol) || (producao && url.protocol !== "https:")) {
                erros.push("APP_URL_PUBLICA deve ser a origem da loja, sem caminho, usuario ou parametros; HTTPS e obrigatorio em producao");
            } else {
                oks.push("APP_URL_PUBLICA tem formato valido");
            }
        } catch {
            erros.push("APP_URL_PUBLICA deve ser uma URL valida");
        }
    }
    avisos.push("SMTP: esta verificacao confere a configuracao, sem enviar e-mail. Teste a recuperacao na hospedagem antes de abrir a loja.");
}

function validarCorHex(nome) {
    const valor = obterVariavel(nome);

    if (!valor) {
        avisos.push(`${nome} nao configurada; usando cor padrao.`);
        return;
    }

    if (!/^#[0-9a-fA-F]{6}$/.test(valor)) {
        erros.push(`${nome} deve ser uma cor hexadecimal com 6 digitos, exemplo: #c52233`);
        return;
    }

    oks.push(`${nome} valida`);
}

function validarUrlPublicaOuLocal(nome) {
    const valor = obterVariavel(nome);

    if (!valor) {
        avisos.push(`${nome} nao configurada; usando imagem padrao.`);
        return;
    }

    if (valor.startsWith("/") && !valor.startsWith("//")) {
        oks.push(`${nome} usa caminho local`);
        return;
    }

    try {
        const url = new URL(valor);

        if (!["http:", "https:"].includes(url.protocol)) {
            erros.push(`${nome} deve usar http://, https:// ou caminho local iniciado com /`);
            return;
        }

        oks.push(`${nome} usa URL publica`);
    } catch {
        erros.push(`${nome} deve ser uma URL valida ou caminho local iniciado com /`);
    }
}

function validarConfiguracaoPublicaLoja() {
    for (const nome of ["APP_NOME", "LOJA_HERO_ETIQUETA", "LOJA_HERO_TITULO", "LOJA_HERO_DESCRICAO", "LOJA_ATENDIMENTO_TEXTO"]) {
        const valor = obterVariavel(nome);

        if (!valor) {
            avisos.push(`${nome} nao configurada; usando texto padrao.`);
            continue;
        }

        if (PLACEHOLDERS_LOJA.has(valor.toLowerCase())) {
            avisos.push(`${nome} ainda parece texto de exemplo.`);
            continue;
        }

        oks.push(`${nome} configurada`);
    }

    validarUrlPublicaOuLocal("LOJA_HERO_IMAGEM_URL");
    validarCorHex("LOJA_COR_PRINCIPAL");
    validarCorHex("LOJA_COR_PRINCIPAL_ESCURO");
}

function verificarVendedor() {
    if (obterVariavel("NODE_ENV") !== "production") return;
    const campos = ["LOJA_VENDEDOR_NOME_PUBLICO", "LOJA_VENDEDOR_DOCUMENTO_PUBLICO", "LOJA_VENDEDOR_ENDERECO_PUBLICO"];
    const faltam = campos.filter(nome => !obterVariavel(nome));
    if (faltam.length) {
        avisos.push("O rodapé ficará sem identificação do vendedor. Antes de abrir as vendas, configure " + faltam.join(", "));
    } else {
        oks.push("Identificação do vendedor preenchida. Confira os dados no rodapé antes de abrir a loja.");
    }
}

function validarContatoPublico() {
    const email = obterVariavel("LOJA_CONTATO_EMAIL");
    if (!email && obterVariavel("NODE_ENV") === "production") {
        erros.push("LOJA_CONTATO_EMAIL deve ser configurado para publicar o canal de atendimento e privacidade");
    } else if (!email) {
        avisos.push("LOJA_CONTATO_EMAIL usa o contato padrao apenas no desenvolvimento");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        erros.push("LOJA_CONTATO_EMAIL deve ser um e-mail valido");
    } else {
        oks.push("LOJA_CONTATO_EMAIL configurado");
    }
}

function imprimirResultado() {
    console.log("Verificacao de deploy");
    console.log("");

    for (const ok of oks) {
        console.log(`[ok] ${ok}`);
    }

    for (const aviso of avisos) {
        console.log(`[aviso] ${aviso}`);
    }

    for (const erro of erros) {
        console.log(`[erro] ${erro}`);
    }

    console.log("");

    if (erros.length > 0) {
        console.log(`Resultado: ${erros.length} erro(s). Corrija antes de publicar.`);
        process.exitCode = 1;
        return;
    }

    if (avisos.length > 0) {
        console.log(`Resultado: sem erros, com ${avisos.length} aviso(s).`);
        return;
    }

    console.log("Resultado: pronto para os proximos passos do deploy.");
}

carregarEnv();
if (obterVariavel("MERCADO_PAGO_MODO") && obterVariavel("MERCADO_PAGO_MODO") !== "desativado" && obterVariavel("NODE_ENV") === "production") {
    erros.push("Mercado Pago de teste nao pode ser ativado em producao. Validar a integracao antes de publicar.");
}
validarAmbiente();
validarDatabaseUrl();
validarSegredo();
validarAdminInicial();
validarPixManual();
validarFrete();
validarRecuperacaoSenha();
validarConfiguracaoPublicaLoja();
validarContatoPublico();
verificarVendedor();
validarBooleano("TRUST_PROXY");
validarBooleano("LOG_REQUESTS");
validarInteiroPositivo("PORT");
validarInteiroPositivo("PUBLIC_WRITE_MAX_REQUISICOES");
validarInteiroPositivo("PUBLIC_WRITE_JANELA_MINUTOS");
validarInteiroPositivo("PUBLIC_TRACKING_MAX_CONSULTAS");
validarInteiroPositivo("PUBLIC_TRACKING_JANELA_MINUTOS");
validarInteiroPositivo("ADMIN_LOGIN_MAX_TENTATIVAS");
validarInteiroPositivo("ADMIN_LOGIN_BLOQUEIO_MINUTOS");
await validarUploadsDir();
imprimirResultado();
