import { env } from "../config/env.js";
import { VERSAO_AVISOS_CADASTRO } from "../config/avisos-cadastro.js";

export function obterHomeApi() {
    return {
        nome: env.APP_NOME + " API",
        mensagem: "API funcionando",
        links: {
            info: "/info",
            health: "/health",
            admin: "/admin",
            loja: "/loja",
            carrinho: "/loja/carrinho",
            acompanhamento: "/loja/acompanhamento"
        }
    };
}

export function obterConfiguracaoPublica() {
    return {
        cadastro: { versaoAvisos: VERSAO_AVISOS_CADASTRO },
        pagamento: { mercadoPagoTeste: !!env.MERCADO_PAGO },
        app: {
            nome: env.APP_NOME
        },
        loja: {
            contatoEmail: env.LOJA_CONTATO_EMAIL,
            vendedor: env.LOJA_VENDEDOR_PUBLICO,
            heroEtiqueta: env.LOJA_HERO_ETIQUETA,
            heroTitulo: env.LOJA_HERO_TITULO,
            heroDescricao: env.LOJA_HERO_DESCRICAO,
            heroImagemUrl: env.LOJA_HERO_IMAGEM_URL,
            corPrincipal: env.LOJA_COR_PRINCIPAL,
            corPrincipalEscuro: env.LOJA_COR_PRINCIPAL_ESCURO,
            atendimentoTexto: env.LOJA_ATENDIMENTO_TEXTO
        }
    };
}
