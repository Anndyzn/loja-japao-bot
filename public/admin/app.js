import { criarNovidadesAdmin } from "./novidades.js";
import { criarAbasPedido } from "./pedido-abas.js";
const loginView = document.querySelector("#login-view");
const appView = document.querySelector("#app-view");
let appNome = "HK Nippon store";
const loginForm = document.querySelector("#login-form");
const loginSubmit = loginForm.querySelector('button[type="submit"]');
const loginEmail = document.querySelector("#login-email");
const loginSenha = document.querySelector("#login-senha");
const loginFeedback = document.querySelector("#login-feedback");
const appFeedback = document.querySelector("#app-feedback");
const logoutButton = document.querySelector("#logout-button");
const refreshButton = document.querySelector("#refresh-button");
const viewTitle = document.querySelector("#view-title");
const navButtons = document.querySelectorAll(".nav-button");
const statsGrid = document.querySelector("#stats-grid");
const dashboardAlerts = document.querySelector("#dashboard-alerts");
const senhaForm = document.querySelector("#senha-form");
const senhaAtual = document.querySelector("#senha-atual");
const novaSenha = document.querySelector("#nova-senha");
const confirmarSenha = document.querySelector("#confirmar-senha");
const senhaFeedback = document.querySelector("#senha-feedback");
const adminLogadoInfo = document.querySelector("#admin-logado-info");
const sistemaStatus = document.querySelector("#sistema-status");
const produtoForm = document.querySelector("#produto-form");
const produtoSubmit = produtoForm.querySelector('button[type="submit"]');
const produtoFormFeedback = document.querySelector("#produto-form-feedback");
const produtoCategoria = document.querySelector("#produto-categoria");
const produtoCategoriaFiltro = document.querySelector("#produto-categoria-filtro");
const produtoEditCategoria = document.querySelector("#produto-edit-categoria");
const produtoNome = document.querySelector("#produto-nome");
const produtoPreco = document.querySelector("#produto-preco");
const produtoEstoque = document.querySelector("#produto-estoque");
const produtoPublicadoNaLoja = document.querySelector("#produto-publicado-na-loja");
const produtoTipoEnvio = document.querySelector("#produto-tipo-envio");
const produtoFiltrosForm = document.querySelector("#produto-filtros-form");
const produtoNomeFiltro = document.querySelector("#produto-nome-filtro");
const produtoMarcaFiltro = document.querySelector("#produto-marca-filtro");
const produtoPublicadoFiltro = document.querySelector("#produto-publicado-filtro");
const produtoTipoEnvioFiltro = document.querySelector("#produto-tipo-envio-filtro");
const produtoEstoqueBaixoFiltro = document.querySelector("#produto-estoque-baixo-filtro");
const produtoFiltrosLimpar = document.querySelector("#produto-filtros-limpar");
const produtoMedidasIncompletasFiltro = document.querySelector("#produto-medidas-incompletas-filtro");
const camposDimensoesProduto = ["alturaCm", "larguraCm", "comprimentoCm"];
const produtosTbody = document.querySelector("#produtos-tbody");
const produtoListaResumo = document.querySelector("#produto-lista-resumo");
const produtoPaginacao = document.querySelector("#produto-paginacao");
const produtoPaginaAnterior = document.querySelector("#produto-pagina-anterior");
const produtoPaginaProxima = document.querySelector("#produto-pagina-proxima");
const produtoPaginaInfo = document.querySelector("#produto-pagina-info");
let produtoPaginaAtual = 1;
let produtoFiltrosAtuais = "";
let produtoConsultaAtual = 0;
const clientesTbody = document.querySelector("#clientes-tbody");
const clienteListaResumo = document.querySelector("#cliente-lista-resumo");
const clienteFiltrosForm = document.querySelector("#cliente-filtros-form");
const clienteNomeFiltro = document.querySelector("#cliente-nome-filtro");
const clienteTelefoneFiltro = document.querySelector("#cliente-telefone-filtro");
const clienteEnderecoIncompletoFiltro = document.querySelector("#cliente-endereco-incompleto-filtro");
const clienteFiltrosLimpar = document.querySelector("#cliente-filtros-limpar");
const pedidosTbody = document.querySelector("#pedidos-tbody");
const pedidoForm = document.querySelector("#pedido-form");
const pedidoFreteSelect = document.querySelector("#pedido-frete");
const pedidoCalcularFrete = document.querySelector("#pedido-calcular-frete");
const pedidoFreteFeedback = document.querySelector("#pedido-frete-feedback");
const pedidoFreteManualGrupo = document.querySelector("#pedido-frete-manual-grupo");
const pedidoFreteManual = document.querySelector("#pedido-frete-manual");
let pedidoFreteOpcoes = [];
let pedidoFreteConsulta = 0;
let pedidoFreteAssinatura = "";
let pedidoFreteSubtotal = 0;
const pedidoCliente = document.querySelector("#pedido-cliente");
const pedidoProduto = document.querySelector("#pedido-produto");
const pedidoQuantidade = document.querySelector("#pedido-quantidade");
const pedidoTipoEnvio = document.querySelector("#pedido-tipo-envio");
const pedidoObservacao = document.querySelector("#pedido-observacao");
const pedidoTaxasImportacaoGrupo = document.querySelector("#pedido-taxas-importacao-grupo");
const pedidoClienteCienteTaxas = document.querySelector("#pedido-cliente-ciente-taxas");
const pedidoFreteInternacionalGrupo = document.querySelector("#pedido-frete-internacional-grupo");
const pedidoFreteInternacional = document.querySelector("#pedido-frete-internacional");
const pedidoFiltrosForm = document.querySelector("#pedido-filtros-form");
const pedidoBuscaFiltro = document.querySelector("#pedido-busca-filtro");
const pedidoStatusFiltro = document.querySelector("#pedido-status-filtro");
const pedidoCicloFiltro = document.querySelector("#pedido-ciclo-filtro");
const pedidoPrecisaAcaoFiltro = document.querySelector("#pedido-precisa-acao-filtro");
const pedidoEsperaPixFiltro = document.querySelector("#pedido-espera-pix-filtro");
const pedidoAcaoFiltro = document.querySelector("#pedido-acao-filtro");
const pedidoFiltrosLimpar = document.querySelector("#pedido-filtros-limpar");
const pedidoFiltroContexto = document.querySelector("#pedido-filtro-contexto");
const pedidoListaResumo = document.querySelector("#pedido-lista-resumo");
const pedidoPaginaAnterior = document.querySelector("#pedido-pagina-anterior");
const pedidoPaginaProxima = document.querySelector("#pedido-pagina-proxima");
const pedidoPaginaInfo = document.querySelector("#pedido-pagina-info");
const pedidoLimite = document.querySelector("#pedido-limite");
let pedidoPaginaAtual = 1;
let pedidoTotalPaginas = 0;
let pedidoFiltrosAtuais = "";
let pedidoConsultaAtual = 0;
const pagamentosTbody = document.querySelector("#pagamentos-tbody");
const pagamentoListaResumo = document.querySelector("#pagamento-lista-resumo");
const pagamentoFiltrosForm = document.querySelector("#pagamento-filtros-form");
const pagamentoBuscaFiltro = document.querySelector("#pagamento-busca-filtro");
const pagamentoMetodoFiltro = document.querySelector("#pagamento-metodo-filtro");
const pagamentoStatusFiltro = document.querySelector("#pagamento-status-filtro");
const pagamentoDataInicio = document.querySelector("#pagamento-data-inicio");
const pagamentoDataFim = document.querySelector("#pagamento-data-fim");
const pagamentoPeriodoHoje = document.querySelector("#pagamento-periodo-hoje");
const pagamentoPeriodoMes = document.querySelector("#pagamento-periodo-mes");
const pagamentoPeriodoFeedback = document.querySelector("#pagamento-periodo-feedback");
const pagamentoResumoCards = document.querySelector("#pagamento-resumo-cards");
let pagamentoConsultaAtual = 0;
const pagamentoFiltrosLimpar = document.querySelector("#pagamento-filtros-limpar");
const solicitacoesTbody = document.querySelector("#solicitacoes-tbody");
const solicitacaoBuscaFiltro = document.querySelector("#solicitacao-busca-filtro");
const solicitacaoStatusFiltro = document.querySelector("#solicitacao-status-filtro");
const solicitacaoFiltrosLimpar = document.querySelector("#solicitacao-filtros-limpar");
const solicitacaoFiltroContexto = document.querySelector("#solicitacao-filtro-contexto");
const solicitacaoListaResumo = document.querySelector("#solicitacao-lista-resumo");
const produtoModal = document.querySelector("#produto-modal");
const produtoEditForm = document.querySelector("#produto-edit-form");
const produtoEditSubmit = produtoEditForm.querySelector('button[type="submit"]');
const produtoEditFeedback = document.querySelector("#produto-edit-feedback");
const produtoEditId = document.querySelector("#produto-edit-id");
const fotosCadastroProduto = montarCamposFotosProduto(produtoForm);
const fotosEdicaoProduto = montarCamposFotosProduto(produtoEditForm);
const produtoEditCancelar = document.querySelector("#produto-edit-cancelar");
const clienteModal = document.querySelector("#cliente-modal");
const clienteModalTitulo = document.querySelector("#cliente-modal-titulo");
const clienteEditForm = document.querySelector("#cliente-edit-form");
const clienteEditId = document.querySelector("#cliente-edit-id");
const clienteEditNome = document.querySelector("#cliente-edit-nome");
const clienteEditCpf = document.querySelector("#cliente-edit-cpf");
const clienteEditTelefone = document.querySelector("#cliente-edit-telefone");
const clienteEditEmail = document.querySelector("#cliente-edit-email");
const clienteEditCep = document.querySelector("#cliente-edit-cep");
const clienteEditCepBuscar = document.querySelector("#cliente-edit-cep-buscar");
const clienteEditCepFeedback = document.querySelector("#cliente-edit-cep-feedback");
const clienteEditNumero = document.querySelector("#cliente-edit-numero");
const clienteEditEndereco = document.querySelector("#cliente-edit-endereco");
const clienteEditComplemento = document.querySelector("#cliente-edit-complemento");
const clienteEditBairro = document.querySelector("#cliente-edit-bairro");
const clienteEditCidade = document.querySelector("#cliente-edit-cidade");
const clienteEditEstado = document.querySelector("#cliente-edit-estado");
const clienteEditReferencia = document.querySelector("#cliente-edit-referencia");
const clienteEditCancelar = document.querySelector("#cliente-edit-cancelar");
const clienteHistoricoResumo = document.querySelector("#cliente-historico-resumo");
const clienteWhatsAppLink = document.querySelector("#cliente-whatsapp-link");

const pedidoModal = document.querySelector('#pedido-modal');
const pedidoTitulo = document.querySelector('#pedido-titulo');
const pedidoFeedback = document.querySelector('#pedido-feedback');
const pedidoConteudo = document.querySelector('#pedido-conteudo');
const pedidoFechar = document.querySelector('#pedido-fechar');
let consultaPedidoAtual = 0;
let abaPedidoAtual = "visao-geral";

const pixModal = document.querySelector("#pix-modal");
const pixConfirmacaoForm = document.querySelector("#pix-confirmacao-form");
const pixConfirmacaoDados = document.querySelector("#pix-confirmacao-dados");
const pixConfirmacaoTransacao = document.querySelector("#pix-confirmacao-transacao");
const pixConfirmacaoFeedback = document.querySelector("#pix-confirmacao-feedback");
const pixConfirmacaoCancelar = document.querySelector("#pix-confirmacao-cancelar");
const pixConfirmacaoConfirmar = document.querySelector("#pix-confirmacao-confirmar");

const novidadesAdmin = criarNovidadesAdmin({ api: apiFetch, document, window, storage: localStorage });

const viewTitles = {
    dashboard: "Dashboard",
    produtos: "Produtos",
    clientes: "Clientes",
    pedidos: "Pedidos",
    pagamentos: "Pagamentos",
    solicitacoes: "Solicitações",
    seguranca: "Segurança"
};

const viewSections = {
    dashboard: document.querySelector("#dashboard-view"),
    produtos: document.querySelector("#produtos-view"),
    clientes: document.querySelector("#clientes-view"),
    pedidos: document.querySelector("#pedidos-view"),
    pagamentos: document.querySelector("#pagamentos-view"),
    solicitacoes: document.querySelector("#solicitacoes-view"),
    seguranca: document.querySelector("#seguranca-view")
};

const statusSolicitacoes = ["recebida", "em_analise", "cotada", "aprovada", "recusada", "cancelada"];

let activeView = "dashboard";
let adminLogado = null;
let clienteCepAtual = "";
let clienteBuscaCep = null;
let produtoFiltroTimer = null;
let clienteFiltroTimer = null;
let pedidoFiltroTimer = null;
let pagamentoFiltroTimer = null;
let solicitacaoFiltroTimer = null;
let clienteOrigemSolicitacaoId = null;
let produtoOrigemSolicitacao = null;
let pedidoOrigemSolicitacaoId = null;
let pedidoFormDadosCarregados = false;
let pedidoClientesDisponiveis = [];
let pedidoProdutosDisponiveis = [];
let pedidoClienteFiltro = null;
let solicitacaoClienteFiltro = null;
let consultaClienteResumoAtual = 0;
let pixConfirmacaoPedido = null;
let pixConfirmacaoActions = null;
let pixConfirmacaoPedidoDetalheId = null;

function travarScrollPagina() {
    document.body.classList.add("modal-open");
}

function liberarScrollPagina() {
    document.body.classList.remove("modal-open");
}

function invalidarDadosFormularioPedido() {
    invalidarFretePedido();
    pedidoFormDadosCarregados = false;
    pedidoClientesDisponiveis = [];
    pedidoProdutosDisponiveis = [];
}

function limparOrigemProdutoSolicitacao() {
    produtoOrigemSolicitacao = null;
}

function limparOrigemPedidoSolicitacao() {
    pedidoOrigemSolicitacaoId = null;
    if (pedidoFreteInternacional) {
        pedidoFreteInternacional.value = "0";
    }
}

function formatarMoeda(valor) {
    return Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function formatarData(valor) {
    return new Date(valor).toLocaleString("pt-BR");
}

function formatarDataCurta(valor, timeZone) {
    return new Date(valor).toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        timeZone
    });
}

function formatarDuracao(segundos) {
    const total = Number(segundos);

    if (!Number.isFinite(total) || total < 0) {
        return "-";
    }

    const horas = Math.floor(total / 3600);
    const minutos = Math.floor((total % 3600) / 60);
    const restoSegundos = Math.floor(total % 60);

    if (horas > 0) {
        return horas + "h " + minutos + "min";
    }

    if (minutos > 0) {
        return minutos + "min " + restoSegundos + "s";
    }

    return restoSegundos + "s";
}

function formatarEnderecoCliente(cliente) {
    const partes = [
        cliente.endereco,
        cliente.numero ? `numero ${cliente.numero}` : undefined,
        cliente.complemento,
        cliente.bairro,
        cliente.cidade,
        cliente.estado,
        cliente.cep ? `CEP ${cliente.cep}` : undefined
    ].filter(Boolean);

    return partes.join(", ");
}

function clienteTemEnderecoCompleto(cliente) {
    return Boolean(
        cliente.cep &&
        cliente.endereco &&
        cliente.numero &&
        cliente.bairro &&
        cliente.cidade &&
        cliente.estado
    );
}

function obterCamposEnderecoFaltando(cliente) {
    const campos = [
        ["cep", "CEP"],
        ["endereco", "rua"],
        ["numero", "numero"],
        ["bairro", "bairro"],
        ["cidade", "cidade"],
        ["estado", "estado"]
    ];

    return campos
        .filter(([campo]) => !cliente[campo])
        .map(([, rotulo]) => rotulo);
}

function formatarEnderecoEntrega(endereco) {
    if (!endereco) return "";

    const partes = [
        endereco.endereco,
        endereco.numero ? `numero ${endereco.numero}` : undefined,
        endereco.complemento,
        endereco.bairro,
        endereco.cidade,
        endereco.estado,
        endereco.cep ? `CEP ${endereco.cep}` : undefined
    ].filter(Boolean);

    return partes.join(", ");
}

function criarLinkWhatsApp(telefone, texto = "") {
    const digitos = String(telefone ?? "").replace(/\D/g, "");

    if (digitos.length < 10) {
        return undefined;
    }

    const numero = digitos.startsWith("55") ? digitos : "55" + digitos;
    const link = document.createElement("a");
    link.className = "small-button whatsapp-button";
    link.href = "https://wa.me/" + numero + (texto ? "?text=" + encodeURIComponent(texto) : "");
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "WhatsApp";

    return link;
}

function atualizarLinkWhatsAppCliente() {
    const nome = clienteEditNome.value.trim();
    const link = criarLinkWhatsApp(
        clienteEditTelefone.value,
        "Ola, " + (nome || "tudo bem") + ". Aqui e da " + appNome + "."
    );

    if (!link) {
        clienteWhatsAppLink.classList.add("hidden");
        clienteWhatsAppLink.removeAttribute("href");
        return;
    }

    clienteWhatsAppLink.href = link.href;
    clienteWhatsAppLink.classList.remove("hidden");
}

function obterTelefoneContatoPedido(pedido) {
    return pedido.enderecoEntrega?.telefone ?? pedido.cliente?.telefone ?? "";
}

function obterNomeContatoPedido(pedido) {
    return pedido.enderecoEntrega?.nome ?? pedido.cliente?.nome ?? "";
}

function obterDescricaoStatusPedido(pedido) {
    const { status } = pedido;
    if (status === "enviado" && pedido.freteAmbiente === "local") {
        return pedido.freteServicoId === "retirada"
            ? "está pronto para retirada. Vamos combinar o horário por aqui"
            : "saiu para entrega";
    }
    const descricoes = {
        pendente: "foi recebido e aguarda pagamento",
        pago: "teve o pagamento confirmado e está em preparação",
        enviado: "foi enviado",
        entregue: "foi entregue",
        cancelado: "foi cancelado"
    };

    return descricoes[status] ?? status;
}

function montarLinkAcompanhamentoPedido(pedidoId) {
    return new URL("/loja/acompanhamento?pedido=" + pedidoId, window.location.origin).href;
}

async function copiarTexto(texto) {
    if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(texto);
        return;
    }

    const textarea = document.createElement("textarea");
    textarea.value = texto;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
}

function montarMensagemWhatsAppPedido(pedido) {
    const nome = obterNomeContatoPedido(pedido);
    const saudacao = nome ? "Olá, " + nome + "!" : "Olá!";
    const linkAcompanhamento = montarLinkAcompanhamentoPedido(pedido.id);
    const partes = [
        saudacao,
        "Seu pedido #" + pedido.id + " na " + appNome + " " + obterDescricaoStatusPedido(pedido) + ".",
        "Acompanhe por aqui: " + linkAcompanhamento,
        "Entre na sua conta da loja para consultar este pedido."
    ];

    if (pedido.status === "enviado" && pedido.transportadora && pedido.codigoRastreio) {
        partes.push("Rastreio: " + pedido.transportadora + " - " + pedido.codigoRastreio + ".");
    }

    if (pedido.tipoEnvio === "internacional_direto") {
        partes.push("Este e um envio internacional direto. Taxas de importacao, se cobradas, sao responsabilidade do cliente.");
    }

    return partes.join("\n\n");
}

function montarMensagemWhatsAppPedidoEtapa(pedido, etapa) {
    const nome = obterNomeContatoPedido(pedido);
    const saudacao = nome ? "Olá, " + nome + "!" : "Olá!";
    const acompanhamento = "Acompanhe seu pedido: " + montarLinkAcompanhamentoPedido(pedido.id);
    let texto;

    if (etapa === "pix") {
        const dadosPix = [
            "Valor: " + formatarMoeda(pedido.total),
            "Recebedor: " + pedido.pix.recebedor,
            "Chave Pix: " + pedido.pix.chave
        ];
        if (pedido.pixPrazo?.pagarAte) {
            dadosPix.push("Pague até " + formatarDataCurta(pedido.pixPrazo.pagarAte, "America/Sao_Paulo") + " (horário de Brasília).");
        }
        texto = "Dados para pagamento do pedido #" + pedido.id + " na " + appNome + ".\n\n" + dadosPix.join("\n");
        if (pedido.tipoEnvio === "internacional_direto") {
            texto += "\n\nTaxas de importação, se cobradas, ficam por conta do cliente.";
        }
        texto += "\n\nDepois de pagar, aguarde a confirmação da loja.";
    } else if (etapa === "pagamento") {
        texto = "O pagamento do pedido #" + pedido.id + " foi confirmado.";
        if (pedido.status === "pago") {
            texto += pedido.freteServicoId === "retirada"
                ? " Avisaremos quando estiver pronto para retirada."
                : " Agora vamos preparar o envio.";
        }
    } else if (etapa === "rastreio") {
        texto = "Seu pedido #" + pedido.id + " foi enviado.\n\nTransportadora: " +
            pedido.transportadora + "\nCódigo de rastreio: " + pedido.codigoRastreio;
    } else if (etapa === "reembolso") {
        texto = "Registramos a devolução do Pix de " + formatarMoeda(pedido.valorPixReembolsado) +
            " referente ao pedido #" + pedido.id + ".";
    } else if (pedido.status === "pago" && pedido.pagamentoMercadoPagoIniciado) {
        texto = "O pagamento de teste do pedido #" + pedido.id + " foi confirmado. Esta compra é uma simulação e não será enviada.";
    } else {
        return montarMensagemWhatsAppPedido(pedido);
    }
    return [saudacao, texto, acompanhamento].join("\n\n");
}

function aguardarLiberacaoLogin(segundos) {
    const email = loginEmail.value.trim().toLowerCase();
    const fim = Date.now() + segundos * 1000;
    loginSenha.value = "";
    setFeedback(loginFeedback, "Muitas tentativas. Aguarde para entrar com este e-mail.", "error");
    let timer;

    function atualizar() {
        clearTimeout(timer);
        const restante = Math.ceil((fim - Date.now()) / 1000);
        if (restante <= 0 || loginEmail.value.trim().toLowerCase() !== email) {
            loginEmail.removeEventListener("input", atualizar);
            loginSubmit.disabled = false;
            loginSubmit.textContent = "Entrar";
            setFeedback(loginFeedback, restante <= 0 ? "Você já pode tentar novamente." : "");
            return;
        }
        loginSubmit.disabled = true;
        loginSubmit.textContent = "Aguarde " + Math.floor(restante / 60) + ":" + String(restante % 60).padStart(2, "0");
        timer = setTimeout(atualizar, 1000);
    }
    loginEmail.addEventListener("input", atualizar);
    atualizar();
}

function normalizarTexto(texto) {
    return String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

function normalizarDigitos(texto) {
    return String(texto ?? "").replace(/\D/g, "");
}

function pedidoConfereBuscaLocal(pedido, busca) {
    const buscaTratada = busca.trim();

    if (!buscaTratada) {
        return true;
    }

    if (buscaTratada.startsWith("#")) {
        const buscaId = normalizarDigitos(buscaTratada);

        return buscaId ? String(pedido.id).startsWith(buscaId) : true;
    }

    const buscaTexto = normalizarTexto(buscaTratada);
    const buscaDigitos = normalizarDigitos(buscaTratada);
    const camposTexto = [
        String(pedido.id),
        pedido.status,
        pedido.cliente?.nome,
        pedido.enderecoEntrega?.nome,
        pedido.observacao,
        ...(pedido.itens ?? []).map((item) => item.nomeProduto)
    ];

    if (camposTexto.some((campo) => normalizarTexto(campo).includes(buscaTexto))) {
        return true;
    }

    if (!buscaDigitos) {
        return false;
    }

    return [
        String(pedido.id),
        pedido.cliente?.telefone,
        pedido.enderecoEntrega?.telefone
    ].some((campo) => normalizarDigitos(campo).includes(buscaDigitos));
}

function solicitacaoConfereBuscaLocal(solicitacao, busca) {
    const buscaTratada = busca.trim();

    if (!buscaTratada) {
        return true;
    }

    if (buscaTratada.startsWith("#")) {
        const buscaId = normalizarDigitos(buscaTratada);

        return buscaId ? String(solicitacao.id).startsWith(buscaId) : true;
    }

    const buscaTexto = normalizarTexto(buscaTratada);
    const buscaDigitos = normalizarDigitos(buscaTratada);
    const camposTexto = [
        String(solicitacao.id),
        String(solicitacao.clienteId ?? ""),
        String(solicitacao.produtoId ?? ""),
        String(solicitacao.pedidoId ?? ""),
        solicitacao.status,
        solicitacao.contato?.nome,
        solicitacao.nomeProduto,
        solicitacao.descricao,
        solicitacao.linkReferencia,
        solicitacao.observacaoAdmin,
        solicitacao.produto?.nome
    ];

    if (camposTexto.some((campo) => normalizarTexto(campo).includes(buscaTexto))) {
        return true;
    }

    if (!buscaDigitos) {
        return false;
    }

    return [
        String(solicitacao.id),
        String(solicitacao.clienteId ?? ""),
        String(solicitacao.produtoId ?? ""),
        String(solicitacao.pedidoId ?? ""),
        solicitacao.contato?.telefone
    ].some((campo) => normalizarDigitos(campo).includes(buscaDigitos));
}

function pagamentoConfereBuscaLocal(pagamento, busca) {
    const buscaTratada = busca.trim();

    if (!buscaTratada) {
        return true;
    }

    const buscaTexto = normalizarTexto(buscaTratada);
    const buscaDigitos = normalizarDigitos(buscaTratada);
    const camposTexto = [
        String(pagamento.id),
        "pedido " + pagamento.pedidoId,
        "#" + pagamento.pedidoId,
        pagamento.metodo,
        pagamento.status,
        formatarMoeda(pagamento.valor)
    ];

    if (camposTexto.some((campo) => normalizarTexto(campo).includes(buscaTexto))) {
        return true;
    }

    if (!buscaDigitos) {
        return false;
    }

    return [
        String(pagamento.id),
        String(pagamento.pedidoId),
        String(pagamento.valor)
    ].some((campo) => normalizarDigitos(campo).includes(buscaDigitos));
}

function atualizarContextoFiltroPedidos() {
    if (!pedidoClienteFiltro) {
        pedidoFiltroContexto.classList.add("hidden");
        pedidoFiltroContexto.textContent = "";
        return;
    }

    pedidoFiltroContexto.classList.remove("hidden");
    pedidoFiltroContexto.textContent = "Filtrando pedidos de " + pedidoClienteFiltro.nome +
        ". Use Limpar para voltar a todos os pedidos.";
}

function atualizarContextoFiltroSolicitacoes() {
    if (!solicitacaoClienteFiltro) {
        solicitacaoFiltroContexto.classList.add("hidden");
        solicitacaoFiltroContexto.textContent = "";
        return;
    }

    solicitacaoFiltroContexto.classList.remove("hidden");
    solicitacaoFiltroContexto.textContent = "Filtrando solicitacoes de " + solicitacaoClienteFiltro.nome +
        ". Use Limpar para voltar a todas as solicitacoes.";
}

function pedidoPrecisaAcao(pedido) {
    return Boolean(pedido.posVendaPendente || pedido.devolucaoPixPendente) ||
        pedido.status === "pendente" || (pedido.status === "pago" && !pedido.pagamentoMercadoPagoIniciado);
}

function obterTipoAcaoPedido(pedido) {
    if (pedido.posVendaPendente || pedido.devolucaoPixPendente) return "pos_venda";
    if (pedido.status === "pendente") {
        return "pix";
    }

    if (pedido.status === "pago" && pedido.freteAmbiente !== "local" && (!pedido.transportadora || !pedido.codigoRastreio)) {
        return "rastreio";
    }

    if (pedido.status === "pago") {
        return "envio";
    }

    return "";
}

function obterPrioridadeAcaoPedido(pedido) {
    if (pedido.posVendaPendente || pedido.devolucaoPixPendente) return 0;
    if (pedido.status === "pendente") {
        const revisar = pedido.pixPrazo?.vencido ?? (Date.now() - new Date(pedido.criadoEm).getTime() >= 86400000);
        return revisar ? 1 : 4;
    }

    if (pedido.status === "pago" && pedido.freteAmbiente !== "local" && (!pedido.transportadora || !pedido.codigoRastreio)) {
        return 2;
    }

    if (pedido.status === "pago") {
        return 3;
    }

    return 4;
}

function ordenarPedidosPorAcao(pedidos) {
    return [...pedidos].sort((pedidoA, pedidoB) => {
        const prioridadeA = obterPrioridadeAcaoPedido(pedidoA);
        const prioridadeB = obterPrioridadeAcaoPedido(pedidoB);

        if (prioridadeA !== prioridadeB) {
            return prioridadeA - prioridadeB;
        }

        return new Date(pedidoA.criadoEm).getTime() - new Date(pedidoB.criadoEm).getTime();
    });
}

function contarAcoesPedidos(pedidos) {
    return pedidos.reduce((contadores, pedido) => {
        if (pedido.status === "pendente") {
            contadores.pix++;
            return contadores;
        }

        if (pedido.status === "pago" && pedido.freteAmbiente !== "local" && (!pedido.transportadora || !pedido.codigoRastreio)) {
            contadores.rastreio++;
            return contadores;
        }

        if (pedido.status === "pago") {
            contadores.envio++;
        }

        return contadores;
    }, {
        pix: 0,
        rastreio: 0,
        envio: 0
    });
}

function atualizarResumoListaPedidos(resposta) {
    const resumo = resposta.resumo;
    const acoes = resumo.acoes;
    pedidoListaResumo.textContent = resposta.total + " pedidos encontrados | Total " + formatarMoeda(resumo.valorTotal) +
        " | Pendentes " + resumo.pendentes + " | Pagos " + resumo.pagos +
        " | Enviados " + resumo.enviados + " | Entregues " + (resumo.entregues ?? 0) + " | Cancelados " + resumo.cancelados +
        " | Pos-venda " + acoes.pos_venda + " | Pagamento pendente " + acoes.pix + " | Rastreio " + acoes.rastreio + " | Envio " + acoes.envio;
}

function atualizarResumoListaSolicitacoes(solicitacoes) {
    const quantidade = solicitacoes.length;
    const recebidas = solicitacoes.filter((solicitacao) => solicitacao.status === "recebida").length;
    const emAnalise = solicitacoes.filter((solicitacao) => solicitacao.status === "em_analise").length;
    const abertas = solicitacoes.filter((solicitacao) => {
        return ["recebida", "em_analise", "cotada"].includes(solicitacao.status);
    }).length;
    const cotadas = solicitacoes.filter((solicitacao) => solicitacao.status === "cotada").length;
    const aprovadas = solicitacoes.filter((solicitacao) => solicitacao.status === "aprovada").length;
    const recusadas = solicitacoes.filter((solicitacao) => solicitacao.status === "recusada").length;
    const canceladas = solicitacoes.filter((solicitacao) => solicitacao.status === "cancelada").length;
    const textoQuantidade = quantidade === 1 ? "1 solicitacao listada" : quantidade + " solicitacoes listadas";

    solicitacaoListaResumo.textContent = textoQuantidade + " | Abertas " + abertas +
        " | Recebidas " + recebidas + " | Em analise " + emAnalise +
        " | Cotadas " + cotadas + " | Aprovadas " + aprovadas +
        " | Recusadas " + recusadas + " | Canceladas " + canceladas;
}

function atualizarResumoListaPagamentos(pagamentos) {
    const quantidade = pagamentos.length;
    const aprovados = pagamentos.filter(pagamento => pagamento.status === "aprovado");
    // Somar em centavos evita acumular erros de ponto flutuante.
    const totalCentavos = aprovados.reduce((soma, pagamento) => soma + Math.round(Number(pagamento.valor) * 100), 0);
    const total = totalCentavos / 100;
    pagamentoResumoCards.replaceChildren(
        criarStat("Total recebido", formatarMoeda(total)),
        criarStat("Pagamentos aprovados", String(aprovados.length)),
        criarStat("Valor medio recebido", formatarMoeda(aprovados.length ? total / aprovados.length : 0))
    );
    const pix = pagamentos.filter((pagamento) => pagamento.metodo === "pix").length;
    const cartao = pagamentos.filter((pagamento) => pagamento.metodo === "cartao").length;
    const boleto = pagamentos.filter((pagamento) => pagamento.metodo === "boleto").length;
    const textoQuantidade = quantidade === 1 ? "1 pagamento listado" : quantidade + " pagamentos listados";

    pagamentoListaResumo.textContent = textoQuantidade + " | Total aprovado " + formatarMoeda(total) +
        " | Pix " + pix + " | Cartao " + cartao + " | Boleto " + boleto;
}

function atualizarResumoListaProdutos(produtos, totalPaginas) {
    const quantidade = produtos.length;
    const publicados = produtos.filter((produto) => produto.publicadoNaLoja).length;
    const internos = quantidade - publicados;
    const estoqueBaixo = produtos.filter((produto) => produto.estoque <= 5).length;
    const semMedidas = produtos.filter(produto => produto.medidasEnvioPendentes?.length > 0).length;
    const estoqueTotal = produtos.reduce((soma, produto) => soma + Number(produto.estoque), 0);
    const valorEstoque = produtos.reduce((soma, produto) => {
        return soma + (Number(produto.preco) * Number(produto.estoque));
    }, 0);
    const textoQuantidade = quantidade === 1 ? "1 produto listado" : quantidade + " produtos listados";

    const escopoResumo = totalPaginas > 1 ? " nesta página" : "";
    produtoListaResumo.textContent = textoQuantidade + escopoResumo + " | Loja " + publicados +
        " | Internos " + internos + " | Estoque baixo " + estoqueBaixo +
        " | Sem medidas de envio " + semMedidas + " | Itens em estoque " + estoqueTotal + " | Valor estoque " + formatarMoeda(valorEstoque);
}

function atualizarResumoListaClientes(clientes) {
    const quantidade = clientes.length;
    const comWhatsApp = clientes.filter((cliente) => normalizarDigitos(cliente.telefone).length >= 10).length;
    const comEmail = clientes.filter((cliente) => cliente.email).length;
    const enderecoCompleto = clientes.filter(clienteTemEnderecoCompleto).length;
    const textoQuantidade = quantidade === 1 ? "1 cliente listado" : quantidade + " clientes listados";

    clienteListaResumo.textContent = textoQuantidade + " | Com WhatsApp " + comWhatsApp +
        " | Com email " + comEmail + " | Endereco completo " + enderecoCompleto;
}

function criarLinkRastreio(transportadora, codigoRastreio) {
    if (!transportadora || !codigoRastreio) {
        return undefined;
    }

    if (!normalizarTexto(transportadora).includes("correios")) {
        return undefined;
    }

    const link = document.createElement("a");
    link.className = "small-button whatsapp-button";
    link.href = "https://rastreamento.correios.com.br/app/index.php?objeto=" + encodeURIComponent(codigoRastreio);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Abrir rastreamento";

    return link;
}

function montarMensagemWhatsAppSolicitacao(solicitacao) {
    const nome = solicitacao.contato?.nome ?? "";
    const saudacao = nome ? "Ola, " + nome + "." : "Ola.";
    if (solicitacao.pedidoId) {
        const link = new URL("/loja/acompanhamento?pedido=" + solicitacao.pedidoId, window.location.origin).href;
        return saudacao + " O pedido #" + solicitacao.pedidoId + " da sua solicitação de " + solicitacao.nomeProduto + " foi criado. Veja os dados do Pix e acompanhe: " + link + " Entre na sua conta para consultar.";
    }
    const avisoImportacao = solicitacao.produto?.tipoEnvio === "internacional_direto"
        ? " Como esse item vem direto do Japao, frete internacional e possiveis taxas de importacao ficam por conta do cliente."
        : "";

    if (solicitacao.valorCotado) {
        if (solicitacao.produto?.tipoEnvio === "internacional_direto" && solicitacao.freteInternacionalCotado != null) {
            return saudacao + " Sua cotacao para " + solicitacao.nomeProduto +
                " ficou assim: produto " + formatarMoeda(solicitacao.produto.preco) +
                " + frete internacional " + formatarMoeda(solicitacao.freteInternacionalCotado) +
                " = total " + formatarMoeda(solicitacao.valorCotado) +
                "." + avisoImportacao + " Se estiver tudo certo, me confirme por aqui para eu gerar o pedido.";
        }

        return saudacao + " Sua cotacao para " + solicitacao.nomeProduto +
            " ficou em " + formatarMoeda(solicitacao.valorCotado) +
            "." + avisoImportacao + " Se estiver tudo certo, me confirme por aqui para eu gerar o pedido.";
    }

    return saudacao + " Recebemos sua solicitacao sobre " + solicitacao.nomeProduto +
        ". Vou analisar e te retorno com a cotacao.";
}

function mostrarFeedbackCepCliente(mensagem, tipo = "") {
    clienteEditCepFeedback.textContent = mensagem;
    clienteEditCepFeedback.className = ("feedback field-wide " + tipo).trim();
}

function cancelarBuscaCepCliente() {
    clienteBuscaCep?.abort();
    clienteBuscaCep = null;
}

async function buscarEnderecoClientePorCep(opcoes = {}) {
    const forcar = opcoes.forcar === true;
    const cep = clienteEditCep.value.replace(/\D/g, "");
    clienteEditCep.value = cep.length > 5 ? cep.slice(0, 5) + "-" + cep.slice(5) : cep;

    if (cep === clienteCepAtual && !forcar) {
        return;
    }

    clienteCepAtual = cep;
    cancelarBuscaCepCliente();

    if (cep.length !== 8) {
        mostrarFeedbackCepCliente("Digite os 8 digitos do CEP.");
        return;
    }

    const consulta = new AbortController();
    clienteBuscaCep = consulta;
    mostrarFeedbackCepCliente("Buscando endereco...");
    const tempoLimite = setTimeout(() => consulta.abort(), 8000);

    try {
        const resposta = await fetch("https://viacep.com.br/ws/" + cep + "/json/", {
            signal: consulta.signal
        });

        if (!resposta.ok) {
            throw new Error("Falha na consulta");
        }

        const endereco = await resposta.json();

        if (clienteBuscaCep !== consulta) {
            return;
        }

        if (!endereco || typeof endereco !== "object") {
            throw new Error("Resposta invalida");
        }

        if (endereco.erro) {
            mostrarFeedbackCepCliente("CEP nao encontrado. Confira ou preencha manualmente.", "error");
            return;
        }

        clienteEditEndereco.value = typeof endereco.logradouro === "string" ? endereco.logradouro : "";
        clienteEditBairro.value = typeof endereco.bairro === "string" ? endereco.bairro : "";
        clienteEditCidade.value = typeof endereco.localidade === "string" ? endereco.localidade : "";
        clienteEditEstado.value = typeof endereco.uf === "string" ? endereco.uf : "";
        mostrarFeedbackCepCliente("Endereco preenchido. Confira e ajuste se precisar.", "success");
    } catch {
        if (clienteBuscaCep !== consulta) {
            return;
        }

        mostrarFeedbackCepCliente("Nao foi possivel buscar o CEP. Preencha manualmente.", "error");
    } finally {
        clearTimeout(tempoLimite);

        if (clienteBuscaCep === consulta) {
            clienteBuscaCep = null;
        }
    }
}

function arquivoParaBase64(arquivo) {
    return new Promise((resolve, reject) => {
        const leitor = new FileReader();

        leitor.addEventListener("load", () => resolve(String(leitor.result)));
        leitor.addEventListener("error", () => reject(new Error("Nao foi possivel ler a imagem")));
        leitor.readAsDataURL(arquivo);
    });
}

function obterValorOpcionalDoInput(input) {
    const texto = input.value.trim();

    return texto === "" ? undefined : texto;
}

function preencherSelect(select, itens, criarTexto, textoVazio = "Nenhum item encontrado", textoPlaceholder = "Selecione") {
    select.replaceChildren();

    const primeiraOpcao = document.createElement("option");
    primeiraOpcao.value = "";
    primeiraOpcao.textContent = itens.length > 0 ? textoPlaceholder : textoVazio;
    primeiraOpcao.disabled = true;
    primeiraOpcao.selected = true;
    select.append(primeiraOpcao);

    for (const item of itens) {
        const option = document.createElement("option");
        option.value = String(item.id);
        option.textContent = criarTexto(item);
        select.append(option);
    }
}

function setFeedback(elemento, mensagem, tipo = "") {
    elemento.textContent = mensagem;
    elemento.className = `feedback ${tipo}`.trim();
}

function obterListaPaginada(resposta) {
    return resposta.dados ?? resposta;
}

function criarCelula(texto, className = "") {
    const td = document.createElement("td");
    td.textContent = texto;

    if (className) {
        td.className = className;
    }

    return td;
}

function criarCelulaComConteudo(conteudo, className = "") {
    const td = document.createElement("td");

    if (className) {
        td.className = className;
    }

    td.append(conteudo);

    return td;
}

function criarStatusBadge(status, texto = status) {
    const badge = document.createElement("span");
    badge.className = "status-badge status-" + String(status).replace(/_/g, "-");
    badge.textContent = texto;

    return badge;
}

function criarBotao(texto, className = "small-button") {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = className;
    botao.textContent = texto;

    return botao;
}

function criarLinhaStatusSistema(rotulo, valor, destaque = undefined) {
    const linha = document.createElement("div");
    linha.className = "security-status-line";

    const nome = document.createElement("span");
    nome.textContent = rotulo;

    const conteudo = destaque
        ? criarStatusBadge(destaque, valor)
        : document.createElement("strong");

    if (!destaque) {
        conteudo.textContent = valor;
    }

    linha.append(nome, conteudo);
    return linha;
}

function criarItemConfirmacaoPix(rotulo, valor) {
    const item = document.createElement("div");
    const label = document.createElement("span");
    const conteudo = document.createElement("strong");

    label.textContent = rotulo;
    conteudo.textContent = valor || "-";
    item.append(label, conteudo);

    return item;
}

function criarCelulaFotoProduto(produto) {
    const td = document.createElement("td");

    if (!produto.imagemUrl) {
        const placeholder = document.createElement("span");
        placeholder.className = "product-thumb placeholder-thumb";
        placeholder.textContent = "Sem foto";
        td.append(placeholder);
        return td;
    }

    const imagem = document.createElement("img");
    imagem.className = "product-thumb";
    imagem.src = produto.imagemUrl;
    imagem.alt = produto.nome;

    td.append(imagem);
    return td;
}

function criarSelectStatus(opcoes, valorAtual) {
    const select = document.createElement("select");
    select.className = "status-select";

    for (const opcao of opcoes) {
        const option = document.createElement("option");
        option.value = opcao;
        option.textContent = opcao;
        option.selected = opcao === valorAtual;
        select.append(option);
    }

    return select;
}

function criarLinhaVazia(colunas, mensagem) {
    const tr = document.createElement("tr");
    const td = criarCelula(mensagem, "muted-cell");
    td.colSpan = colunas;
    tr.append(td);

    return tr;
}

async function apiFetch(caminho, opcoes = {}) {
    const headers = {
        "X-Loja-Admin": "1",
        ...(opcoes.body ? { "Content-Type": "application/json" } : {}),
        ...opcoes.headers
    };

    const resposta = await fetch(caminho, {
        ...opcoes,
        credentials: "same-origin",
        headers
    });

    const conteudo = await resposta.json().catch(() => undefined);

    if (!resposta.ok) {
        const mensagem = conteudo?.mensagem ?? "Erro ao processar requisicao";
        const erro = new Error(mensagem);
        erro.status = resposta.status;
        erro.dados = conteudo;
        if (resposta.status === 429) erro.esperaSegundos = Number(resposta.headers?.get("Retry-After"));

        if (resposta.status === 401 && adminLogado && caminho !== "/auth/sessao") {
            erro.sessaoEncerrada = true;
            mostrarLogin();
            setFeedback(loginFeedback, "Sessao expirada. Faca login novamente.", "error");
        }

        throw erro;
    }

    return conteudo;
}

function mostrarLogin() {
    if (produtoModal.open) fecharModalProduto();
    novidadesAdmin.parar();
    adminLogado = null;
    senhaForm.reset();
    setFeedback(senhaFeedback, "");
    atualizarAdminLogadoInfo();
    loginView.classList.remove("hidden");
    appView.classList.add("hidden");
}

function aplicarNomeApp(nome) {
    appNome = nome || appNome;
    document.title = appNome + " Admin";
    document.querySelectorAll("[data-app-name]").forEach((elemento) => {
        elemento.textContent = appNome;
    });
}

async function carregarNomeAppPublico() {
    try {
        const resposta = await fetch("/configuracao-publica");

        if (!resposta.ok) {
            return;
        }

        const configuracao = await resposta.json();
        aplicarNomeApp(configuracao.app?.nome);
    } catch {
        // Se a configuracao publica falhar, o admin segue com o nome padrao.
    }
}

async function mostrarApp() {
    novidadesAdmin.iniciar(adminLogado.id);
    atualizarAdminLogadoInfo();
    loginView.classList.add("hidden");
    appView.classList.remove("hidden");
    await carregarView();
}

function atualizarAdminLogadoInfo() {
    if (!adminLogado) {
        adminLogadoInfo.textContent = "Sessao nao validada.";
        return;
    }

    adminLogadoInfo.textContent = adminLogado.nome + " | " + adminLogado.email;
}

async function carregarSeguranca() {
    sistemaStatus.textContent = "Carregando status...";

    const [saude, info, configuracaoResposta] = await Promise.all([
        apiFetch("/health"),
        apiFetch("/info"),
        apiFetch("/auth/configuracao")
    ]);

    const statusBanco = saude.banco?.status === "ok" ? "ok" : "erro";
    const configuracao = configuracaoResposta.configuracao ?? {};
    aplicarNomeApp(configuracao.app?.nome);
    const pixConfigurado = configuracao.pix?.status === "configurado";
    const freteConfigurado = configuracao.frete?.status === "configurado";
    const ambienteFrete = configuracao.frete?.ambiente ? " (" + configuracao.frete.ambiente + ")" : "";
    const ambienteSistema = info.ambiente ?? saude.ambiente ?? "-";
    const contextoAmbiente = ambienteSistema === "production"
        ? "producao"
        : "desenvolvimento";

    sistemaStatus.replaceChildren(
        criarLinhaStatusSistema("API", saude.status === "ok" ? "online" : "erro", saude.status === "ok" ? "aprovado" : "cancelado"),
        criarLinhaStatusSistema("Banco", statusBanco === "ok" ? "ok" : "erro", statusBanco === "ok" ? "aprovado" : "cancelado"),
        criarLinhaStatusSistema("Modo", contextoAmbiente, ambienteSistema === "production" ? "aprovado" : "pendente"),
        criarLinhaStatusSistema("Nome da loja", appNome),
        criarLinhaStatusSistema("Titulo da vitrine", configuracao.loja?.heroTitulo ?? "-"),
        criarLinhaStatusSistema("Imagem da vitrine", configuracao.loja?.heroImagemUrl ?? "-"),
        criarLinhaStatusSistema("Cor da loja", (configuracao.loja?.corPrincipal ?? "-") + " / " + (configuracao.loja?.corPrincipalEscuro ?? "-")),
        criarLinhaStatusSistema("Texto de atendimento", configuracao.loja?.atendimentoTexto ?? "-"),
        criarLinhaStatusSistema("Pix manual", pixConfigurado ? "configurado" : "pendente", pixConfigurado ? "aprovado" : "pendente"),
        criarLinhaStatusSistema("Frete", (freteConfigurado ? "configurado" : "pendente") + ambienteFrete, freteConfigurado ? "aprovado" : "pendente"),
        criarLinhaStatusSistema("Latencia banco", String(saude.banco?.latenciaMs ?? "-") + " ms"),
        criarLinhaStatusSistema("Ambiente", ambienteSistema),
        criarLinhaStatusSistema("Versao", info.versao ?? "-"),
        criarLinhaStatusSistema("Tempo online", formatarDuracao(info.uptimeSegundos ?? saude.uptimeSegundos))
    );
}

async function iniciarAdmin() {
    try {
        localStorage.removeItem("adminToken");
    } catch {
        // A sessão agora é mantida pelo navegador via cookie.
    }

    loginSubmit.disabled = true;
    try {
        setFeedback(loginFeedback, "Validando sessão...");
        const resultado = await apiFetch("/auth/me");
        adminLogado = resultado.admin;
        setFeedback(loginFeedback, "");
        await mostrarApp();
    } catch (erro) {
        if (!erro.sessaoEncerrada) {
            mostrarLogin();
            setFeedback(loginFeedback, erro.status === 401 ? "" : erro.message, erro.status === 401 ? "" : "error");
        }
    } finally {
        loginSubmit.disabled = false;
    }
}

function trocarView(view) {
    novidadesAdmin.selecionar(view);
    activeView = view;
    viewTitle.textContent = viewTitles[view];

    for (const botao of navButtons) {
        botao.classList.toggle("active", botao.dataset.view === view);
    }

    for (const [nomeView, section] of Object.entries(viewSections)) {
        section.classList.toggle("hidden", nomeView !== view);
    }
}

async function carregarView() {
    const viewCarregada = activeView;
    void novidadesAdmin.atualizar();
    setFeedback(appFeedback, "");

    try {
        if (activeView === "dashboard") {
            await carregarDashboard();
        }

        if (activeView === "produtos") {
            await carregarProdutos();
        }

        if (activeView === "clientes") {
            await carregarClientes();
        }

        if (activeView === "pedidos") {
            await carregarPedidos();
        }

        if (activeView === "pagamentos") {
            await carregarPagamentos();
        }

        if (activeView === "solicitacoes") {
            await carregarSolicitacoes();
        }

        if (activeView === "seguranca") {
            await carregarSeguranca();
        }
        if (activeView === viewCarregada && !appFeedback.classList.contains("error")) {
            await novidadesAdmin.marcarSecaoVista(viewCarregada);
        }
    } catch (erro) {
        if (erro.sessaoEncerrada) {
            return;
        }

        if (erro.message.includes("Token")) {
            mostrarLogin();
            setFeedback(loginFeedback, erro.message, "error");
            return;
        }

        setFeedback(appFeedback, erro.message, "error");
    }
}

async function recarregarTelaAposAlterarPedido() {
    if (activeView === "dashboard") {
        await carregarDashboard();
        return;
    }

    if (activeView === "pedidos") {
        await carregarPedidos();
        return;
    }

    if (activeView === "pagamentos") {
        await carregarPagamentos();
    }
}

function criarStat(label, valor, opcoes = {}) {
    const card = document.createElement("article");
    card.className = "stat-card";

    const labelEl = document.createElement("p");
    labelEl.className = "stat-label";
    labelEl.textContent = label;

    const valueEl = document.createElement("p");
    valueEl.className = "stat-value";
    valueEl.textContent = valor;

    card.append(labelEl, valueEl);

    if (opcoes.acao) {
        const hint = document.createElement("span");
        hint.className = "stat-action";
        hint.textContent = opcoes.textoAcao ?? "Abrir";
        card.append(hint);
        card.classList.add("is-clickable");
        card.tabIndex = 0;
        card.setAttribute("role", "button");
        card.addEventListener("click", opcoes.acao);
        card.addEventListener("keydown", (evento) => {
            if (evento.key === "Enter" || evento.key === " ") {
                evento.preventDefault();
                opcoes.acao();
            }
        });
    }

    return card;
}

function criarPainelDashboard(titulo, itens, criarLinha, mensagemVazia) {
    const painel = document.createElement("section");
    painel.className = "dashboard-panel";

    const heading = document.createElement("h2");
    heading.textContent = titulo;

    const lista = document.createElement("div");
    lista.className = "dashboard-list";

    if (itens.length === 0) {
        const vazio = document.createElement("p");
        vazio.className = "muted-cell";
        vazio.textContent = mensagemVazia;
        lista.append(vazio);
    } else {
        lista.replaceChildren(...itens.map(criarLinha));
    }

    painel.append(heading, lista);

    return painel;
}

function criarLinhaPedidoDashboard(pedido) {
    const linha = document.createElement("article");
    linha.className = "dashboard-list-item";

    const info = document.createElement("div");

    const titulo = document.createElement("strong");
    titulo.textContent = "#" + pedido.id + " - " + pedido.cliente.nome;

    const detalhe = document.createElement("p");
    detalhe.className = "muted-cell";
    detalhe.textContent = pedido.status + " - " + formatarMoeda(pedido.total) + " - " + formatarData(pedido.criadoEm);

    info.append(titulo, detalhe);

    const botao = criarBotao("Abrir");
    botao.addEventListener("click", () => abrirModalPedido(pedido.id));

    linha.append(info, botao);

    return linha;
}

function criarLinhaPedidoAcaoDashboard(pedido) {
    const linha = document.createElement("article");
    linha.className = "dashboard-list-item";
    linha.dataset.prioridade = String(obterPrioridadeAcaoPedido(pedido));

    const info = document.createElement("div");
    const proximaAcao = obterProximaAcaoPedido(pedido);

    const titulo = document.createElement("strong");
    titulo.textContent = "#" + pedido.id + " - " + pedido.cliente.nome;

    const acao = document.createElement("span");
    acao.className = "dashboard-priority";
    acao.textContent = pedido.status === "pendente" && !pedido.posVendaPendente && obterPrioridadeAcaoPedido(pedido) === 1
        ? "Revisar pagamento" : proximaAcao.texto;

    const detalhe = document.createElement("p");
    detalhe.className = "muted-cell";
    detalhe.textContent = formatarMoeda(pedido.total) + " - " + formatarData(pedido.criadoEm);

    info.append(titulo, acao, detalhe);

    const botao = criarBotao("Abrir");
    botao.addEventListener("click", () => abrirModalPedido(pedido.id, pedido.devolucaoPixPendente ? { foco: "devolucao" } : {}));

    linha.append(info, botao);

    return linha;
}

function criarLinhaProdutoEstoqueDashboard(produto) {
    const linha = document.createElement("article");
    linha.className = "dashboard-list-item";

    const info = document.createElement("div");

    const titulo = document.createElement("strong");
    titulo.textContent = produto.nome;

    const detalhe = document.createElement("p");
    detalhe.className = "muted-cell";
    detalhe.textContent = "Estoque " + produto.estoque + " - " + formatarMoeda(produto.preco) +
        " - " + (produto.publicadoNaLoja ? "Publicado" : "Interno");

    info.append(titulo, detalhe);

    const botao = criarBotao("Ver produtos");
    botao.addEventListener("click", () => irParaProdutosDashboard({ estoqueBaixo: true }));

    linha.append(info, botao);

    return linha;
}

async function irParaProdutosDashboard(opcoes = {}) {
    trocarView("produtos");
    produtoFiltrosForm.reset();
    produtoPublicadoFiltro.value = opcoes.publicadoNaLoja ?? "";
    produtoTipoEnvioFiltro.value = opcoes.tipoEnvio ?? "";
    produtoEstoqueBaixoFiltro.checked = opcoes.estoqueBaixo === true;
    await carregarView();
}

async function irParaClientesDashboard() {
    trocarView("clientes");
    clienteFiltrosForm.reset();
    await carregarView();
}

async function irParaPedidosDashboard(status = "", ciclo = "ativos") {
    pedidoPaginaAtual = 1;
    trocarView("pedidos");
    pedidoFiltrosForm.reset();
    pedidoClienteFiltro = null;
    pedidoStatusFiltro.value = status;
    pedidoCicloFiltro.value = status ? "todos" : ciclo;
    pedidoPrecisaAcaoFiltro.checked = false;
    pedidoAcaoFiltro.value = "";
    await carregarView();
}

async function irParaPedidosFinalizadosDashboard() {
    await irParaPedidosDashboard("", "finalizados");
}

async function irParaPedidosComAcaoDashboard() {
    pedidoPaginaAtual = 1;
    trocarView("pedidos");
    pedidoFiltrosForm.reset();
    pedidoClienteFiltro = null;
    pedidoStatusFiltro.value = "";
    pedidoCicloFiltro.value = "todos";
    pedidoPrecisaAcaoFiltro.checked = true;
    pedidoAcaoFiltro.value = "";
    await carregarView();
}

async function irParaPedidosPorTipoAcaoDashboard(tipoAcao) {
    pedidoPaginaAtual = 1;
    trocarView("pedidos");
    pedidoFiltrosForm.reset();
    pedidoClienteFiltro = null;
    pedidoStatusFiltro.value = "";
    pedidoCicloFiltro.value = tipoAcao === "pos_venda" ? "todos" : "ativos";
    pedidoPrecisaAcaoFiltro.checked = true;
    pedidoAcaoFiltro.value = tipoAcao;
    await carregarView();
}

async function irParaPagamentosDashboard() {
    trocarView("pagamentos");
    pagamentoFiltrosForm.reset();
    await carregarView();
}

async function irParaSolicitacoesDashboard(status = "") {
    trocarView("solicitacoes");
    solicitacaoClienteFiltro = null;
    solicitacaoBuscaFiltro.value = "";
    solicitacaoStatusFiltro.value = status;
    await carregarView();
}

async function carregarPedidosDashboard(status) {
    const parametros = new URLSearchParams({ limite: "50" });

    if (status) {
        parametros.set("status", status);
    }

    const resposta = await apiFetch("/pedidos?" + parametros.toString());

    return obterListaPaginada(resposta);
}

function criarPainelResumoDashboard(titulo, linhas, acaoTexto, acao) {
    const painel = document.createElement("section");
    painel.className = "dashboard-panel";

    const heading = document.createElement("h2");
    heading.textContent = titulo;
    painel.append(heading);

    for (const linha of linhas) {
        const item = document.createElement("p");
        item.className = "dashboard-summary-line";
        item.textContent = linha;
        painel.append(item);
    }

    if (acao) {
        const botao = criarBotao(acaoTexto);
        botao.addEventListener("click", acao);
        painel.append(botao);
    }

    return painel;
}

function criarPainelAtalhosDashboard() {
    const painel = document.createElement("section");
    painel.className = "dashboard-panel";

    const heading = document.createElement("h2");
    heading.textContent = "Atalhos";

    const lista = document.createElement("div");
    lista.className = "dashboard-actions";

    const atalhos = [
        ["Produtos", () => irParaProdutosDashboard()],
        ["Clientes", irParaClientesDashboard],
        ["Pedidos ativos", () => irParaPedidosDashboard()],
        ["Finalizados", irParaPedidosFinalizadosDashboard],
        ["Pagamentos", irParaPagamentosDashboard]
    ];

    for (const [texto, acao] of atalhos) {
        const botao = criarBotao(texto);
        botao.addEventListener("click", acao);
        lista.append(botao);
    }

    painel.append(heading, lista);

    return painel;
}

function criarPainelResumoAcoesDashboard(pedidos, totaisAcoes = undefined) {
    const painel = document.createElement("section");
    painel.className = "dashboard-panel";

    const heading = document.createElement("h2");
    heading.textContent = "Resumo da fila";

    const acoes = totaisAcoes ?? contarAcoesPedidos(pedidos);
    const total = acoes.total ?? (acoes.pix + acoes.rastreio + acoes.envio);
    const lista = document.createElement("div");
    lista.className = "dashboard-actions";

    const atalhos = [
        ["Pos-venda " + (acoes.pos_venda ?? 0), () => irParaPedidosPorTipoAcaoDashboard("pos_venda")],
        ["Pagamento " + acoes.pix, () => irParaPedidosPorTipoAcaoDashboard("pix")],
        ["Rastreio " + acoes.rastreio, () => irParaPedidosPorTipoAcaoDashboard("rastreio")],
        ["Envio " + acoes.envio, () => irParaPedidosPorTipoAcaoDashboard("envio")],
        ["Todos " + total, irParaPedidosComAcaoDashboard]
    ];

    for (const [texto, acao] of atalhos) {
        const botao = criarBotao(texto);
        botao.addEventListener("click", acao);
        lista.append(botao);
    }

    painel.append(heading, lista);

    return painel;
}

async function mostrarPedidosDashboard(titulo, status, opcoes = {}) {
    setFeedback(appFeedback, "Carregando " + titulo.toLowerCase() + "...");

    const pedidos = Array.isArray(status)
        ? (await Promise.all(status.map(carregarPedidosDashboard))).flat()
        : await carregarPedidosDashboard(status);

    const pedidosOrdenados = pedidos.sort((a, b) => {
        return new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime();
    });
    const total = pedidosOrdenados.reduce((soma, pedido) => soma + Number(pedido.total), 0);
    const statusDestino = typeof status === "string" ? status : "";

    dashboardAlerts.replaceChildren(
        criarPainelDashboard(
            titulo,
            pedidosOrdenados.slice(0, 10),
            criarLinhaPedidoDashboard,
            "Nenhum pedido encontrado."
        ),
        criarPainelResumoDashboard(
            "Resumo",
            [
                "Pedidos encontrados: " + pedidosOrdenados.length,
                "Total: " + formatarMoeda(total)
            ],
            opcoes.textoAcao ?? "Ver na tela Pedidos",
            () => irParaPedidosDashboard(statusDestino)
        )
    );

    setFeedback(appFeedback, "");
}

function mostrarEstoqueDashboard(produtos) {
    dashboardAlerts.replaceChildren(
        criarPainelDashboard(
            "Itens com estoque baixo",
            produtos,
            criarLinhaProdutoEstoqueDashboard,
            "Nenhum produto com estoque baixo."
        ),
        criarPainelResumoDashboard(
            "Resumo",
            [
                "Itens exibidos: " + produtos.length,
                "Criterio atual: estoque menor ou igual a 5"
            ],
            "Ver todos em Produtos",
            () => irParaProdutosDashboard({ estoqueBaixo: true })
        )
    );
}

function renderizarPaineisDashboardPadrao(resumo) {
    const pedidosComAcao = ordenarPedidosPorAcao(resumo.pedidosComAcao ?? []);
    const fila = criarPainelDashboard(
        "Pedidos para atender",
        pedidosComAcao,
        criarLinhaPedidoAcaoDashboard,
        "Nenhum pedido aguardando ação."
    );
    fila.classList.add("dashboard-main-panel");
    const abrirFila = criarBotao("Ver fila completa");
    abrirFila.addEventListener("click", irParaPedidosComAcaoDashboard);
    fila.append(abrirFila);
    const estoque = criarPainelDashboard(
        "Estoque baixo",
        (resumo.produtosEstoqueBaixo ?? []).slice(0, 4),
        criarLinhaProdutoEstoqueDashboard,
        "Nenhum produto com estoque baixo."
    );
    dashboardAlerts.replaceChildren(fila, estoque);
}

async function carregarDashboard() {
    const resumo = await apiFetch("/dashboard/resumo");
    const acoes = resumo.pedidos.acoes ?? contarAcoesPedidos(resumo.pedidosComAcao ?? []);

    statsGrid.replaceChildren(
        criarStat("Cancelamento / devolucao", acoes.pos_venda ?? 0, {
            textoAcao: "Ver pedidos",
            acao: () => irParaPedidosPorTipoAcaoDashboard("pos_venda")
        }),
        criarStat("Pagamento pendente", acoes.pix, {
            textoAcao: "Ver pedidos",
            acao: () => irParaPedidosPorTipoAcaoDashboard("pix")
        }),
        criarStat("Informar rastreio", acoes.rastreio, {
            textoAcao: "Ver pedidos",
            acao: () => irParaPedidosPorTipoAcaoDashboard("rastreio")
        }),
        criarStat("Marcar envio", acoes.envio, {
            textoAcao: "Ver pedidos",
            acao: () => irParaPedidosPorTipoAcaoDashboard("envio")
        }),
        criarStat("Solicitacoes", resumo.solicitacoes.abertas, {
            textoAcao: "Ver solicitacoes",
            acao: () => irParaSolicitacoesDashboard()
        })
    );

    renderizarPaineisDashboardPadrao(resumo);
}

// O admin trabalha em gramas inteiras. A API mantém o peso em kg com três casas.
function pesoEmGramas(pesoKg) {
    return pesoKg == null ? "" : Math.round(pesoKg * 1000);
}

function criarCelulaMedidasProduto(produto) {
    const pendentes = produto.medidasEnvioPendentes ?? [];
    const wrapper = document.createElement("div");
    wrapper.append(criarStatusBadge(
        pendentes.length ? "incompleto" : "aprovado",
        pendentes.length ? (produto.entregaLocal ? "Opcional para entrega local" : "Completar medidas") : "Medidas completas"
    ));
    const detalhe = document.createElement("p");
    detalhe.className = "muted-cell";
    if (pendentes.length) {
        const nomes = { pesoKg: "peso", alturaCm: "altura", larguraCm: "largura", comprimentoCm: "comprimento" };
        detalhe.textContent = "Falta: " + pendentes.map(campo => nomes[campo] ?? campo).join(", ");
        const completar = criarBotao("Completar medidas");
        completar.addEventListener("click", () => {
            abrirModalProduto(produto);
            const primeiro = pendentes[0] === "pesoKg" ? "pesoGramas" : pendentes[0];
            produtoEditForm.elements[primeiro]?.focus();
        });
        wrapper.append(detalhe, completar);
    } else {
        detalhe.textContent = pesoEmGramas(produto.pesoKg) + " g | " + produto.alturaCm + " × " + produto.larguraCm + " × " + produto.comprimentoCm + " cm (A × L × C)";
        wrapper.append(detalhe);
    }
    return criarCelulaComConteudo(wrapper);
}

function criarCelulaTipoEnvioProduto(produto) {
    const internacional = produto.tipoEnvio === "internacional_direto";
    const wrapper = document.createElement("div");
    wrapper.append(criarStatusBadge(
        internacional ? "interno" : "publicado",
        internacional ? "Direto do Japao" : "Pronta entrega"
    ));
    const detalhe = document.createElement("p");
    detalhe.className = "muted-cell";
    detalhe.textContent = internacional ? "Solicitacao/cotacao" : "Carrinho com frete nacional";
    wrapper.append(detalhe);
    return criarCelulaComConteudo(wrapper);
}

let categoriasProdutosCarregadas = null;

function agruparOpcoesCategoria(categorias) {
    const grupos = [];
    for (const [legado, rotulo] of [[false, "Categorias da loja"], [true, "Categorias anteriores"]]) {
        const itens = categorias.filter(categoria => Boolean(categoria.legado) === legado);
        if (!itens.length) continue;
        const grupo = document.createElement("optgroup");
        grupo.label = rotulo;
        grupo.append(...itens.map(categoria => new Option(categoria.nome, categoria.valor)));
        grupos.push(grupo);
    }
    return grupos;
}

async function carregarCategoriasProdutos() {
    if (!categoriasProdutosCarregadas) {
        categoriasProdutosCarregadas = apiFetch("/produtos/categorias").then(categorias => {
            for (const campo of [produtoCategoria, produtoEditCategoria, produtoCategoriaFiltro]) {
                const valor = campo.value;
                const iniciais = campo === produtoCategoriaFiltro
                    ? [new Option("Todas", ""), new Option("Sem categoria", "sem_categoria")]
                    : [new Option("Sem categoria", "")];
                campo.replaceChildren(...iniciais, ...agruparOpcoesCategoria(categorias));
                campo.value = valor;
            }
        }).catch(erro => { categoriasProdutosCarregadas = null; throw erro; });
    }
    return categoriasProdutosCarregadas;
}

function criarCelulaIdentificacaoProduto(produto) {
    const caixa = document.createElement("div");
    const nome = document.createElement("strong");
    nome.textContent = produto.nome;
    const legenda = document.createElement("span");
    legenda.className = "produto-legenda";
    legenda.textContent = [produto.marca, produto.categoriaNome || "Sem categoria"].filter(Boolean).join(" · ");
    caixa.append(nome, legenda);
    return criarCelulaComConteudo(caixa);
}

function criarLinhaProduto(produto) {
    const tr = document.createElement("tr");
    const actions = document.createElement("div");
    actions.className = "actions";

    const editar = criarBotao("Editar");
    const foto = criarBotao("Foto");
    const excluir = criarBotao("Excluir", "small-button danger-button");

    editar.addEventListener("click", () => editarProduto(produto));
    foto.addEventListener("click", () => selecionarFotoProduto(produto));
    excluir.addEventListener("click", () => excluirProduto(produto));
    actions.append(editar, foto);

    if (produto.imagemUrl) {
        const removerFoto = criarBotao("Remover foto");
        removerFoto.addEventListener("click", () => removerFotoProduto(produto));
        actions.append(removerFoto);
    }

    actions.append(excluir);

    const tdActions = document.createElement("td");
    tdActions.append(actions);

    tr.append(
        criarCelula(produto.id),
        criarCelulaFotoProduto(produto),
        criarCelulaIdentificacaoProduto(produto),
        criarCelula(formatarMoeda(produto.preco)),
        criarCelula(produto.estoque),
        criarCelulaComConteudo(
            criarStatusBadge(
                produto.publicadoNaLoja ? "publicado" : "interno",
                produto.publicadoNaLoja ? "Publicado" : "Interno"
            )
        ),
        criarCelulaTipoEnvioProduto(produto),
        criarCelulaMedidasProduto(produto),
        tdActions
    );

    return tr;
}

function validarArquivoFotoProduto(arquivo) {
    if (!arquivo) return "";
    if (arquivo.size === 0) return "Escolha um arquivo de imagem que não esteja vazio.";

    if (!["image/jpeg", "image/png", "image/webp"].includes(arquivo.type)) {
        return "A imagem deve ser JPG, PNG ou WEBP.";
    }

    if (arquivo.size > 3 * 1024 * 1024) {
        return "A imagem deve ter até 3 MB.";
    }

    return "";
}

async function prepararFotoProduto(arquivo) {
    const erro = validarArquivoFotoProduto(arquivo);
    if (erro) throw new Error(erro);
    return arquivoParaBase64(arquivo);
}

function atualizarPreviaFotoProduto(foto) {
    if (foto.urlPrevia) URL.revokeObjectURL(foto.urlPrevia);
    const arquivo = foto.input.files[0];
    const erro = validarArquivoFotoProduto(arquivo);
    foto.urlPrevia = arquivo && !erro ? URL.createObjectURL(arquivo) : "";
    const url = foto.urlPrevia || (foto.remover ? "" : foto.urlSalva);

    if (url) foto.imagem.src = url;
    else foto.imagem.removeAttribute("src");
    foto.imagem.classList.toggle("hidden", !url);
    foto.placeholder.textContent = foto.remover ? "Remoção ao salvar" : "Sem foto";
    foto.placeholder.classList.toggle("hidden", Boolean(url));

    const acao = arquivo ? "Descartar seleção" : foto.remover ? "Desfazer remoção" : "Remover foto";
    foto.botao.textContent = acao;
    foto.botao.setAttribute("aria-label", `${acao} (${foto.titulo})`);
    foto.botao.classList.toggle("hidden", !arquivo && !foto.urlSalva);
    foto.input.setCustomValidity(erro);
    setFeedback(foto.feedback, erro, erro ? "error" : "");
}

function preencherFotoProduto(foto, urlSalva = "") {
    foto.urlSalva = urlSalva;
    foto.remover = false;
    foto.input.value = "";
    atualizarPreviaFotoProduto(foto);
}

function montarCamposFotosProduto(form) {
    const container = form.querySelector("[data-produto-fotos]");
    const modelo = document.querySelector("#produto-foto-template");
    const configuracoes = [
        { posicao: "principal", campo: "imagemUrl", titulo: "Foto principal" },
        { posicao: "adicional1", campo: "imagemAdicional1Url", titulo: "Foto adicional 1" },
        { posicao: "adicional2", campo: "imagemAdicional2Url", titulo: "Foto adicional 2" }
    ];
    const fotos = configuracoes.map(configuracao => {
        const bloco = modelo.content.firstElementChild.cloneNode(true);
        bloco.querySelector("[data-foto-titulo]").textContent = configuracao.titulo;
        const foto = {
            ...configuracao,
            imagem: bloco.querySelector("img"),
            placeholder: bloco.querySelector(".produto-foto-previa span"),
            input: bloco.querySelector("input"),
            botao: bloco.querySelector("button"),
            feedback: bloco.querySelector(".feedback"),
            urlSalva: "",
            urlPrevia: "",
            remover: false
        };
        foto.input.addEventListener("change", () => {
            if (foto.input.files.length) foto.remover = false;
            atualizarPreviaFotoProduto(foto);
        });
        foto.botao.addEventListener("click", () => {
            if (foto.input.files.length) foto.input.value = "";
            else foto.remover = !foto.remover;
            atualizarPreviaFotoProduto(foto);
        });
        container.append(bloco);
        return foto;
    });
    form.addEventListener("reset", () => fotos.forEach(foto => preencherFotoProduto(foto)));
    return fotos;
}

async function prepararAlteracoesFotosProduto(fotos) {
    const alteracoes = [];
    for (const foto of fotos) {
        const arquivo = foto.input.files[0];
        if (arquivo || foto.remover) {
            const imagem = arquivo ? await prepararFotoProduto(arquivo) : null;
            alteracoes.push({ foto, imagem });
        }
    }
    return alteracoes;
}

function desabilitarFotosProduto(fotos, desabilitar) {
    for (const foto of fotos) {
        foto.input.disabled = desabilitar;
        foto.botao.disabled = desabilitar;
    }
}

function salvarFotoProduto(produtoId, posicao, imagem) {
    const rota = `/produtos/${produtoId}/imagem/${posicao}`;
    if (imagem === null) return apiFetch(rota, { method: "DELETE" });
    return apiFetch(rota, {
        method: "POST",
        body: JSON.stringify({ imagem })
    });
}

async function salvarFotosProduto(produtoId, alteracoes, atualizarPrevias = false) {
    for (const { foto, imagem } of alteracoes) {
        try {
            const produto = await salvarFotoProduto(produtoId, foto.posicao, imagem);
            if (atualizarPrevias) preencherFotoProduto(foto, produto[foto.campo]);
        } catch (erro) {
            if (!erro.sessaoEncerrada) {
                if (atualizarPrevias) setFeedback(foto.feedback, erro.message, "error");
                erro.message = `${foto.titulo}. ${erro.message}`;
            }
            throw erro;
        }
    }
}

function selecionarFotoProduto(produto) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/png,image/jpeg,image/webp";

    input.addEventListener("change", async () => {
        const arquivo = input.files?.[0];

        if (!arquivo) {
            return;
        }

        try {
            const imagem = await prepararFotoProduto(arquivo);
            await salvarFotoProduto(produto.id, "principal", imagem);
            setFeedback(appFeedback, "Foto do produto atualizada", "success");
            await carregarProdutos();
        } catch (erro) {
            setFeedback(appFeedback, erro.message, "error");
        }
    });

    input.click();
}

async function removerFotoProduto(produto) {
    const confirmou = window.confirm("Remover a foto de " + produto.nome + "?");

    if (!confirmou) {
        return;
    }

    try {
        await salvarFotoProduto(produto.id, "principal", null);
        setFeedback(appFeedback, "Foto do produto removida", "success");
        await carregarProdutos();
    } catch (erro) {
        if (!erro.sessaoEncerrada) setFeedback(appFeedback, erro.message, "error");
    }
}

function abrirModalProduto(produto) {
    setFeedback(produtoEditFeedback, "");
    // Preserva a classificação mesmo se o modal abrir antes da lista de categorias.
    if (produto.categoria && !Array.from(produtoEditCategoria.options).some(opcao => opcao.value === produto.categoria)) {
        produtoEditCategoria.add(new Option(produto.categoriaNome || produto.categoria, produto.categoria));
    }
    produtoEditCategoria.value = produto.categoria ?? "";
    void carregarCategoriasProdutos().catch(erro => setFeedback(produtoEditFeedback, erro.message, "error"));
    produtoEditId.value = String(produto.id);
    const camposEditaveis = ["nome", "marca", "conteudo", "validade", "descricao", "estoque", ...camposDimensoesProduto];
    for (const campo of camposEditaveis) {
        produtoEditForm.elements[campo].value = produto[campo] ?? "";
    }
    produtoEditForm.elements.pesoGramas.value = pesoEmGramas(produto.pesoKg);
    produtoEditForm.elements.preco.value = produto.preco.toFixed(2);
    produtoEditForm.elements.precoCusto.value = produto.precoCusto?.toFixed(2) ?? "";
    produtoEditForm.elements.publicadoNaLoja.checked = produto.publicadoNaLoja;
    produtoEditForm.elements.tipoEnvio.value = produto.tipoEnvio ?? "nacional";
    fotosEdicaoProduto.forEach(foto => preencherFotoProduto(foto, produto[foto.campo]));
    travarScrollPagina();
    produtoModal.showModal();
}

function fecharModalProduto() {
    produtoModal.close();
    produtoEditForm.reset();
    liberarScrollPagina();
}

async function carregarProdutos(paginaSolicitada) {
    window.clearTimeout(produtoFiltroTimer);
    const consulta = ++produtoConsultaAtual;
    const parametros = new URLSearchParams({ limite: "50" });
    if (produtoCategoriaFiltro.value) parametros.set("categoria", produtoCategoriaFiltro.value);
    const nome = produtoNomeFiltro.value.trim();
    const marca = produtoMarcaFiltro.value.trim();
    const publicadoNaLoja = produtoPublicadoFiltro.value;
    const tipoEnvio = produtoTipoEnvioFiltro.value;

    if (nome) {
        parametros.set("nome", nome);
    }
    if (marca) parametros.set("marca", marca);

    if (publicadoNaLoja) {
        parametros.set("publicadoNaLoja", publicadoNaLoja);
    }

    if (tipoEnvio) {
        parametros.set("tipoEnvio", tipoEnvio);
    }

    if (produtoEstoqueBaixoFiltro.checked) {
        parametros.set("estoqueBaixo", "true");
    }

    if (produtoMedidasIncompletasFiltro.checked) {
        parametros.set("medidasIncompletas", "true");
    }

    const filtros = parametros.toString();
    const pagina = filtros === produtoFiltrosAtuais ? (paginaSolicitada ?? produtoPaginaAtual) : 1;
    parametros.set("pagina", String(pagina));
    produtoPaginaAnterior.disabled = true;
    produtoPaginaProxima.disabled = true;
    produtoPaginaInfo.textContent = "Carregando produtos…";
    produtosTbody.setAttribute("aria-busy", "true");

    try {
        await carregarCategoriasProdutos();
        if (consulta !== produtoConsultaAtual) return;
        const resposta = await apiFetch("/produtos?" + parametros.toString());
        if (consulta !== produtoConsultaAtual) return;

        const { dados: produtos, totalPaginas, total } = resposta;
        const ultimaPagina = Math.max(1, totalPaginas);
        if (pagina > ultimaPagina) return await carregarProdutos(ultimaPagina);

        produtoFiltrosAtuais = filtros;
        produtoPaginaAtual = pagina;
        produtosTbody.replaceChildren(
            ...(produtos.length ? produtos.map(criarLinhaProduto) : [criarLinhaVazia(9, "Nenhum produto encontrado")])
        );
        atualizarResumoListaProdutos(produtos, totalPaginas);

        produtoPaginacao.classList.toggle("hidden", totalPaginas <= 1);
        produtoPaginaInfo.textContent = `Página ${pagina} de ${totalPaginas} · ${total} produtos encontrados`;
        produtoPaginaAnterior.disabled = pagina <= 1;
        produtoPaginaProxima.disabled = pagina >= ultimaPagina;
    } catch (erro) {
        if (consulta !== produtoConsultaAtual || erro.sessaoEncerrada) return;
        produtosTbody.replaceChildren(criarLinhaVazia(9, "Não foi possível carregar os produtos. Tente Buscar novamente."));
        produtoListaResumo.textContent = "";
        produtoPaginacao.classList.add("hidden");
        if (activeView === "produtos") setFeedback(appFeedback, erro.message, "error");
    } finally {
        if (consulta === produtoConsultaAtual) produtosTbody.removeAttribute("aria-busy");
    }
}

async function preencherProdutoPorSolicitacao(solicitacao) {
    produtoOrigemSolicitacao = solicitacao;
    trocarView("produtos");
    await carregarView();
    document.querySelector("#produto-cadastro").open = true;
    produtoForm.reset();
    setFeedback(produtoFormFeedback, "");
    produtoNome.value = solicitacao.nomeProduto;
    produtoPreco.value = String(solicitacao.valorCotado ?? "");
    produtoEstoque.value = "";
    produtoPublicadoNaLoja.checked = false;
    produtoTipoEnvio.value = "internacional_direto";
    produtoEstoque.focus();
    setFeedback(
        appFeedback,
        "Produto preenchido como item interno. Informe estoque, foto se quiser, e cadastre para vincular a solicitacao.",
        "success"
    );
}

function montarObservacaoPedidoSolicitacao(solicitacao) {
    const partes = [
        "Solicitacao #" + solicitacao.id,
        "Produto solicitado: " + solicitacao.nomeProduto
    ];

    if (solicitacao.descricao) {
        partes.push("Descricao: " + solicitacao.descricao);
    }

    if (solicitacao.valorCotado) {
        partes.push("Valor cotado: " + formatarMoeda(solicitacao.valorCotado));
    }

    if (solicitacao.freteInternacionalCotado != null) {
        partes.push("Frete internacional: " + formatarMoeda(solicitacao.freteInternacionalCotado));
    }

    if (solicitacao.linkReferencia) {
        partes.push("Referencia: " + solicitacao.linkReferencia);
    }

    return partes.join(" | ");
}

async function preencherPedidoPorSolicitacao(solicitacao) {
    if (solicitacao.status === "aprovada" || solicitacao.pedidoId) {
        setFeedback(appFeedback, "Esta solicitacao ja esta aprovada. Confira o pedido vinculado ou procure o pedido criado.", "error");
        return;
    }

    if (!solicitacao.clienteId) {
        setFeedback(appFeedback, "Crie ou vincule o cliente antes de preparar o pedido.", "error");
        return;
    }

    if (!solicitacao.valorCotado) {
        setFeedback(appFeedback, "Salve a cotacao antes de preparar o pedido.", "error");
        return;
    }

    if (!solicitacao.produtoId) {
        setFeedback(appFeedback, "Cadastre o produto interno da solicitacao antes de preparar o pedido.", "error");
        return;
    }

    trocarView("pedidos");
    await carregarView();
    document.querySelector("#pedido-criacao").open = true;

    pedidoCliente.value = String(solicitacao.clienteId);
    pedidoQuantidade.value = "1";
    pedidoObservacao.value = montarObservacaoPedidoSolicitacao(solicitacao);

    let produtoEncontrado = pedidoProdutosDisponiveis.find((produto) => produto.id === solicitacao.produtoId);

    if (!produtoEncontrado) {
        produtoEncontrado = await apiFetch("/produtos/" + solicitacao.produtoId);
        pedidoProdutosDisponiveis.push(produtoEncontrado);

        const option = document.createElement("option");
        option.value = String(produtoEncontrado.id);
        option.textContent = "#" + produtoEncontrado.id + " - " + produtoEncontrado.nome + " - " +
            formatarMoeda(produtoEncontrado.preco) + " - estoque " + produtoEncontrado.estoque;
        pedidoProduto.append(option);
    }

    pedidoProduto.value = String(produtoEncontrado.id);
    pedidoTipoEnvio.value = produtoEncontrado.tipoEnvio === "internacional_direto" ? "internacional_direto" : "nacional";
    pedidoFreteInternacional.value = String(
        solicitacao.freteInternacionalCotado ??
        (produtoEncontrado.tipoEnvio === "internacional_direto"
            ? Math.max(Number(solicitacao.valorCotado) - Number(produtoEncontrado.preco), 0)
            : 0)
    );
    atualizarTipoEnvioPedido();
    pedidoOrigemSolicitacaoId = solicitacao.id;
    pedidoQuantidade.focus();
    setFeedback(appFeedback, "Pedido preparado com cliente e produto. Confira a quantidade e clique em Criar pedido.", "success");
}

async function vincularPedidoEncontradoPorSolicitacao(solicitacao) {
    try {
        setFeedback(appFeedback, "Procurando pedido criado para a solicitacao #" + solicitacao.id + "...");
        const resposta = await apiFetch("/pedidos?limite=50");
        const pedidos = obterListaPaginada(resposta);
        const marcador = "Solicitacao #" + solicitacao.id;
        const encontrados = pedidos.filter((pedido) => {
            return typeof pedido.observacao === "string" && pedido.observacao.includes(marcador);
        });

        if (encontrados.length === 0) {
            setFeedback(appFeedback, "Nao encontrei pedido com a observacao " + marcador + ".", "error");
            return;
        }

        const pedidoMaisRecente = encontrados.reduce((maisRecente, pedido) => {
            return pedido.id > maisRecente.id ? pedido : maisRecente;
        }, encontrados[0]);

        if (encontrados.length > 1) {
            const ids = encontrados.map((pedido) => "#" + pedido.id).join(", ");
            const confirmou = window.confirm(
                "Encontrei mais de um pedido para esta solicitacao: " + ids + ". " +
                "Vincular ao mais recente, pedido #" + pedidoMaisRecente.id + "?"
            );

            if (!confirmou) {
                setFeedback(appFeedback, "Vinculo cancelado. Confira os pedidos manualmente.", "error");
                return;
            }
        }

        await apiFetch(`/solicitacoes/${solicitacao.id}/pedido`, {
            method: "PATCH",
            body: JSON.stringify({
                pedidoId: pedidoMaisRecente.id
            })
        });

        await carregarSolicitacoes();
        setFeedback(appFeedback, "Solicitacao vinculada ao pedido #" + pedidoMaisRecente.id + ".", "success");
    } catch (erro) {
        setFeedback(appFeedback, "Nao foi possivel vincular o pedido: " + erro.message, "error");
    }
}

async function editarProduto(produto) {
    abrirModalProduto(produto);
}

function agendarBuscaProdutos() {
    window.clearTimeout(produtoFiltroTimer);

    produtoFiltroTimer = window.setTimeout(async () => {
        if (activeView === "produtos") {
            await carregarProdutos();
        }
    }, 350);
}

async function excluirProduto(produto) {
    const confirmou = window.confirm(
        "Excluir " + produto.nome + "?\n\n" +
        "Se este produto ja tiver pedidos vinculados, o sistema vai bloquear a exclusao. " +
        "Nesse caso, edite o produto e desmarque Visível na loja."
    );

    if (!confirmou) {
        return;
    }

    try {
        await apiFetch(`/produtos/${produto.id}`, {
            method: "DELETE"
        });

        setFeedback(appFeedback, "Produto removido", "success");
        invalidarDadosFormularioPedido();
        await carregarProdutos();
    } catch (erro) {
        const mensagem = erro.status === 409
            ? erro.message + " Use Editar e desmarque Publicado na loja."
            : erro.message;

        setFeedback(appFeedback, mensagem, "error");
    }
}

function criarCelulaEnderecoCliente(cliente) {
    const endereco = formatarEnderecoCliente(cliente);
    const faltando = obterCamposEnderecoFaltando(cliente);
    const wrapper = document.createElement("div");
    wrapper.className = "cliente-endereco";

    const texto = document.createElement("span");
    texto.textContent = endereco || "Endereco nao informado";
    wrapper.append(texto);

    if (faltando.length > 0) {
        const aviso = criarStatusBadge("incompleto", "Endereco incompleto");
        const detalhe = document.createElement("small");
        detalhe.textContent = "Falta: " + faltando.join(", ");
        wrapper.append(aviso, detalhe);
    }

    return criarCelulaComConteudo(wrapper);
}

function criarLinhaCliente(cliente) {
    const tr = document.createElement("tr");
    const enderecoIncompleto = !clienteTemEnderecoCompleto(cliente);
    const actions = document.createElement("div");
    actions.className = "actions";

    if (enderecoIncompleto) {
        tr.classList.add("linha-alerta");
    }

    const editar = criarBotao(enderecoIncompleto ? "Completar endereco" : "Editar");
    const excluir = criarBotao("Excluir", "small-button danger-button");
    const whatsapp = criarLinkWhatsApp(cliente.telefone, "Ola, " + cliente.nome + ". Aqui e da " + appNome + ".");

    editar.addEventListener("click", () => editarCliente(cliente));
    excluir.addEventListener("click", () => excluirCliente(cliente));
    actions.append(editar, excluir);

    if (whatsapp) {
        actions.append(whatsapp);
    }

    const tdActions = document.createElement("td");
    tdActions.append(actions);

    tr.append(
        criarCelula(cliente.id),
        criarCelula(cliente.nome),
        criarCelula(cliente.telefone),
        criarCelulaEnderecoCliente(cliente),
        tdActions
    );

    return tr;
}

async function carregarClientes() {
    const parametros = new URLSearchParams({ limite: "50" });
    const nome = clienteNomeFiltro.value.trim();
    const telefone = clienteTelefoneFiltro.value.trim();

    if (nome) {
        parametros.set("nome", nome);
    }

    if (telefone) {
        parametros.set("telefone", telefone);
    }

    const resposta = await apiFetch("/clientes?" + parametros.toString());
    let clientes = obterListaPaginada(resposta);

    if (clienteEnderecoIncompletoFiltro.checked) {
        clientes = clientes.filter((cliente) => !clienteTemEnderecoCompleto(cliente));
    }

    clientesTbody.replaceChildren(
        ...(clientes.length > 0 ? clientes.map(criarLinhaCliente) : [criarLinhaVazia(5, "Nenhum cliente encontrado")])
    );

    atualizarResumoListaClientes(clientes);
}

function agendarBuscaClientes() {
    window.clearTimeout(clienteFiltroTimer);

    clienteFiltroTimer = window.setTimeout(async () => {
        if (activeView === "clientes") {
            await carregarClientes();
        }
    }, 350);
}

function agendarBuscaPedidos() {
    window.clearTimeout(pedidoFiltroTimer);

    pedidoFiltroTimer = window.setTimeout(async () => {
        if (activeView === "pedidos") {
            await carregarPedidos();
        }
    }, 350);
}

function agendarBuscaSolicitacoes() {
    window.clearTimeout(solicitacaoFiltroTimer);

    solicitacaoFiltroTimer = window.setTimeout(async () => {
        if (activeView === "solicitacoes") {
            await carregarSolicitacoes();
        }
    }, 350);
}

function esconderHistoricoCliente() {
    consultaClienteResumoAtual++;
    clienteHistoricoResumo.classList.add("hidden");
    clienteHistoricoResumo.replaceChildren();
}

function criarCardPedidoCliente(pedido) {
    const card = document.createElement("article");
    card.className = "cliente-pedido-card";

    const info = document.createElement("div");

    const titulo = document.createElement("strong");
    titulo.textContent = "Pedido #" + pedido.id;

    const detalhe = document.createElement("p");
    detalhe.className = "muted-cell";
    detalhe.textContent = pedido.status + " - " + formatarMoeda(pedido.total) + " - " + formatarData(pedido.criadoEm);

    info.append(titulo, detalhe);

    const abrir = criarBotao("Ver pedido");
    abrir.addEventListener("click", async () => {
        fecharModalCliente();
        await irParaPedido(pedido.id);
    });

    card.append(info, abrir);

    return card;
}

async function irParaSolicitacoesDoCliente(clienteId, clienteNome, status = "") {
    solicitacaoClienteFiltro = {
        id: clienteId,
        nome: clienteNome || "Cliente #" + clienteId
    };
    solicitacaoBuscaFiltro.value = "";
    solicitacaoStatusFiltro.value = status;
    trocarView("solicitacoes");
    await carregarView();
}

function criarCardSolicitacaoCliente(solicitacao, clienteId, clienteNome) {
    const card = document.createElement("article");
    card.className = "cliente-pedido-card";

    const info = document.createElement("div");

    const titulo = document.createElement("strong");
    titulo.textContent = "Solicitacao #" + solicitacao.id;

    const detalhe = document.createElement("p");
    detalhe.className = "muted-cell";
    detalhe.textContent = solicitacao.status + " - " + solicitacao.nomeProduto + " - " + formatarData(solicitacao.criadoEm);

    if (solicitacao.valorCotado) {
        detalhe.textContent += " - " + formatarMoeda(solicitacao.valorCotado);
    }

    info.append(titulo, detalhe);

    const abrir = criarBotao("Ver na lista");
    abrir.addEventListener("click", async () => {
        fecharModalCliente();
        await irParaSolicitacoesDoCliente(clienteId, clienteNome, solicitacao.status);
    });

    card.append(info, abrir);

    return card;
}

function criarGrupoResumoCliente(tituloTexto, vazioTexto, itens, criarCard, opcoes = {}) {
    const grupo = document.createElement("section");
    grupo.className = "cliente-resumo-grupo";

    const cabecalho = document.createElement("div");
    cabecalho.className = "cliente-resumo-grupo-cabecalho";

    const titulo = document.createElement("h4");
    titulo.textContent = tituloTexto;
    cabecalho.append(titulo);

    if (itens.length === 0) {
        const vazio = document.createElement("p");
        vazio.className = "muted-cell";
        vazio.textContent = vazioTexto;
        grupo.append(cabecalho, vazio);
        return grupo;
    }

    if (opcoes.textoAcao && opcoes.acao) {
        const botao = criarBotao(opcoes.textoAcao);
        botao.addEventListener("click", opcoes.acao);
        cabecalho.append(botao);
    }

    const lista = document.createElement("div");
    lista.className = "cliente-pedidos-lista";
    lista.replaceChildren(...itens.map((item) => criarCard(item)));

    grupo.append(cabecalho, lista);

    return grupo;
}

function criarMetricaCliente(rotulo, valor) {
    const card = document.createElement("article");
    card.className = "cliente-metrica-card";

    const titulo = document.createElement("span");
    titulo.textContent = rotulo;

    const numero = document.createElement("strong");
    numero.textContent = valor;

    card.append(titulo, numero);

    return card;
}

function criarMetricasCliente(pedidos, solicitacoes) {
    const faturados = pedidos.filter((pedido) => {
        return !pedido.pixManualReembolsado && ["pago", "enviado", "entregue"].includes(pedido.status);
    });

    const totalConfirmado = faturados.reduce((soma, pedido) => soma + Number(pedido.total), 0);
    const pedidosAbertos = pedidos.filter((pedido) => pedido.status === "pendente").length;
    const solicitacoesAbertas = solicitacoes.filter((solicitacao) => {
        return ["recebida", "em_analise", "cotada"].includes(solicitacao.status);
    }).length;

    const metricas = document.createElement("div");
    metricas.className = "cliente-metricas-grid";
    metricas.append(
        criarMetricaCliente("Pedidos", String(pedidos.length)),
        criarMetricaCliente("Faturamento confirmado", formatarMoeda(totalConfirmado)),
        criarMetricaCliente("Pedidos em aberto", String(pedidosAbertos)),
        criarMetricaCliente("Solicitacoes abertas", String(solicitacoesAbertas))
    );

    return metricas;
}

async function irParaPedidosDoCliente(clienteId, clienteNome) {
    pedidoPaginaAtual = 1;
    pedidoClienteFiltro = {
        id: clienteId,
        nome: clienteNome || "Cliente #" + clienteId
    };
    pedidoFiltrosForm.reset();
    pedidoCicloFiltro.value = "todos";
    trocarView("pedidos");
    await carregarView();
}

function criarCabecalhoHistoricoCliente(clienteId, clienteNome, totalPedidos) {
    const cabecalho = document.createElement("div");
    cabecalho.className = "cliente-historico-cabecalho";

    const titulo = document.createElement("h3");
    titulo.textContent = "Historico do cliente";

    cabecalho.append(titulo);

    if (totalPedidos > 0) {
        const botao = criarBotao("Ver todos os pedidos");
        botao.addEventListener("click", async () => {
            fecharModalCliente();
            await irParaPedidosDoCliente(clienteId, clienteNome);
        });
        cabecalho.append(botao);
    }

    return cabecalho;
}

function renderizarResumoCliente(clienteId, clienteNome, pedidos, solicitacoes) {
    const cabecalho = criarCabecalhoHistoricoCliente(clienteId, clienteNome, pedidos.length);

    const pedidosRecentes = pedidos
        .slice()
        .sort((pedidoA, pedidoB) => new Date(pedidoB.criadoEm) - new Date(pedidoA.criadoEm))
        .slice(0, 5);

    const solicitacoesRecentes = solicitacoes
        .slice()
        .sort((solicitacaoA, solicitacaoB) => new Date(solicitacaoB.criadoEm) - new Date(solicitacaoA.criadoEm))
        .slice(0, 5);

    const grupos = document.createElement("div");
    grupos.className = "cliente-resumo-grid";
    grupos.append(
        criarGrupoResumoCliente("Pedidos recentes", "Nenhum pedido encontrado para este cliente.", pedidosRecentes, criarCardPedidoCliente),
        criarGrupoResumoCliente(
            "Solicitacoes recentes",
            "Nenhuma solicitacao encontrada para este cliente.",
            solicitacoesRecentes,
            (solicitacao) => criarCardSolicitacaoCliente(solicitacao, clienteId, clienteNome),
            {
                textoAcao: "Ver todas",
                acao: async () => {
                    fecharModalCliente();
                    await irParaSolicitacoesDoCliente(clienteId, clienteNome);
                }
            }
        )
    );

    clienteHistoricoResumo.replaceChildren(cabecalho, criarMetricasCliente(pedidos, solicitacoes), grupos);
}

async function carregarHistoricoCliente(clienteId, clienteNome) {
    const consulta = ++consultaClienteResumoAtual;
    clienteHistoricoResumo.classList.remove("hidden");
    clienteHistoricoResumo.replaceChildren();

    const carregando = document.createElement("p");
    carregando.className = "muted-cell";
    carregando.textContent = "Carregando historico do cliente...";
    clienteHistoricoResumo.append(carregando);

    try {
        const [pedidosResposta, solicitacoesResposta] = await Promise.all([
            apiFetch("/pedidos/cliente/" + clienteId + "?limite=50"),
            apiFetch("/solicitacoes/cliente/" + clienteId + "?limite=50")
        ]);

        if (consulta !== consultaClienteResumoAtual) {
            return;
        }

        renderizarResumoCliente(
            clienteId,
            clienteNome,
            obterListaPaginada(pedidosResposta),
            obterListaPaginada(solicitacoesResposta)
        );
    } catch (erro) {
        if (consulta !== consultaClienteResumoAtual) {
            return;
        }

        const mensagem = document.createElement("p");
        mensagem.className = "feedback error";
        mensagem.textContent = "Nao foi possivel carregar o historico: " + erro.message;
        clienteHistoricoResumo.replaceChildren(mensagem);
    }
}

function abrirModalCliente(cliente) {
    clienteOrigemSolicitacaoId = null;
    clienteModalTitulo.textContent = "Editar cliente";
    clienteEditId.value = String(cliente.id);
    clienteEditNome.value = cliente.nome ?? "";
    clienteEditCpf.value = cliente.cpf ?? "";
    clienteEditTelefone.value = cliente.telefone ?? "";
    clienteEditEmail.value = cliente.email ?? "";
    clienteEditCep.value = cliente.cep ?? "";
    clienteEditNumero.value = cliente.numero ?? "";
    clienteEditEndereco.value = cliente.endereco ?? "";
    clienteEditComplemento.value = cliente.complemento ?? "";
    clienteEditBairro.value = cliente.bairro ?? "";
    clienteEditCidade.value = cliente.cidade ?? "";
    clienteEditEstado.value = cliente.estado ?? "";
    clienteEditReferencia.value = cliente.referencia ?? "";
    clienteCepAtual = clienteEditCep.value.replace(/\D/g, "");
    mostrarFeedbackCepCliente("Altere o CEP ou clique em Buscar CEP.");
    travarScrollPagina();
    clienteModal.classList.remove("hidden");
    atualizarLinkWhatsAppCliente();
    void carregarHistoricoCliente(cliente.id, cliente.nome);
    clienteEditNome.focus();
}

function abrirModalClienteParaCadastro(dados = {}) {
    clienteOrigemSolicitacaoId = dados.solicitacaoId ?? null;
    clienteModalTitulo.textContent = "Cadastrar cliente";
    clienteEditId.value = "";
    clienteEditNome.value = dados.nome ?? "";
    clienteEditCpf.value = "";
    clienteEditTelefone.value = dados.telefone ?? "";
    clienteEditEmail.value = "";
    clienteEditCep.value = "";
    clienteEditNumero.value = "";
    clienteEditEndereco.value = "";
    clienteEditComplemento.value = "";
    clienteEditBairro.value = "";
    clienteEditCidade.value = "";
    clienteEditEstado.value = "";
    clienteEditReferencia.value = "";
    clienteCepAtual = "";
    mostrarFeedbackCepCliente("Informe o CEP para buscar o endereco.");
    esconderHistoricoCliente();
    travarScrollPagina();
    clienteModal.classList.remove("hidden");
    atualizarLinkWhatsAppCliente();
    (clienteEditNome.value && clienteEditTelefone.value ? clienteEditCep : clienteEditNome).focus();
}

function fecharModalCliente() {
    cancelarBuscaCepCliente();
    esconderHistoricoCliente();
    clienteCepAtual = "";
    clienteOrigemSolicitacaoId = null;
    mostrarFeedbackCepCliente("");
    clienteEditForm.reset();
    clienteWhatsAppLink.classList.add("hidden");
    clienteWhatsAppLink.removeAttribute("href");
    clienteModal.classList.add("hidden");
    liberarScrollPagina();
}

async function editarCliente(cliente) {
    abrirModalCliente(cliente);
}

async function excluirCliente(cliente) {
    const confirmou = window.confirm(
        "Excluir " + cliente.nome + "?\n\n" +
        "Se este cliente ja tiver pedidos ou solicitacoes vinculadas, o sistema vai bloquear a exclusao para preservar o historico."
    );

    if (!confirmou) {
        return;
    }

    try {
        await apiFetch(`/clientes/${cliente.id}`, {
            method: "DELETE"
        });

        setFeedback(appFeedback, "Cliente removido", "success");
        invalidarDadosFormularioPedido();
        await carregarClientes();
    } catch (erro) {
        const mensagem = erro.status === 409
            ? erro.message + " O cadastro pode continuar ativo para consulta."
            : erro.message;

        setFeedback(appFeedback, mensagem, "error");
    }
}

function criarDetalhePedido(rotulo, valor) {
    const paragrafo = document.createElement('p');
    const titulo = document.createElement('strong');
    titulo.textContent = rotulo + ': ';
    paragrafo.append(titulo, document.createTextNode(valor || 'Não informado'));
    return paragrafo;
}

async function abrirClientePorId(clienteId) {
    try {
        setFeedback(appFeedback, "Carregando cliente...");
        const cliente = await apiFetch("/clientes/" + clienteId);
        abrirModalCliente(cliente);
        setFeedback(appFeedback, "");
    } catch (erro) {
        setFeedback(appFeedback, "Nao foi possivel carregar o cliente: " + erro.message, "error");
    }
}

function criarSecaoPedido(titulo) {
    const secao = document.createElement('section');
    secao.className = 'pedido-secao';
    const heading = document.createElement('h3');
    heading.textContent = titulo;
    secao.append(heading);
    return secao;
}

function criarLinhaValorPedido(rotulo, valor, destaque = false) {
    const linha = document.createElement("p");
    linha.className = destaque ? "pedido-valor-linha pedido-valor-total" : "pedido-valor-linha";

    const label = document.createElement("span");
    label.textContent = rotulo;

    const preco = document.createElement("strong");
    preco.textContent = formatarMoeda(valor);

    linha.append(label, preco);
    return linha;
}

function criarResumoValoresPedido(pedido) {
    const secao = criarSecaoPedido("Valores");
    const lista = document.createElement("div");
    lista.className = "pedido-valores-lista";
    const freteRotulo = pedido.tipoEnvio === "internacional_direto" ? "Frete internacional" : "Frete";

    lista.append(
        criarLinhaValorPedido("Produtos", pedido.subtotalProdutos),
        criarLinhaValorPedido(freteRotulo, pedido.freteValor),
        criarLinhaValorPedido("Total do pedido", pedido.total, true)
    );

    secao.append(lista);

    if (pedido.tipoEnvio === "internacional_direto") {
        const aviso = document.createElement("p");
        aviso.className = "pedido-aviso-importacao";
        aviso.textContent = "Possiveis taxas de importacao nao entram no total e ficam por conta do cliente.";
        secao.append(aviso);
    }

    return secao;
}

function criarWhatsAppPedido(pedido, cliente, pixReembolsado) {
    const secao = criarSecaoPedido("WhatsApp");
    const pedidoComCliente = { ...pedido, cliente, valorPixReembolsado: pixReembolsado?.valor };
    const telefone = obterTelefoneContatoPedido(pedidoComCliente);
    const modelos = [];

    if (pedido.status === "pendente" && !pedido.pagamentoMercadoPagoIniciado && pedido.pix?.chave && pedido.pix?.recebedor) {
        modelos.push(["pix", "Instruções de Pix"]);
    }
    if (!pixReembolsado && pedido.status === "enviado" && pedido.transportadora && pedido.codigoRastreio) {
        modelos.push(["rastreio", "Envio e rastreio"]);
    }
    if (pixReembolsado) {
        modelos.push(["reembolso", "Pix devolvido"]);
    }
    if (!pixReembolsado && (pedido.status === "pago" || pedido.status === "enviado") && !pedido.pagamentoMercadoPagoIniciado) {
        modelos.push(["pagamento", "Pagamento confirmado"]);
    }
    if (!pixReembolsado) modelos.push(["status", "Situação do pedido"]);

    const destino = document.createElement("p");
    destino.className = "pedido-mensagem-destino";
    const nomeContato = obterNomeContatoPedido(pedidoComCliente) || "cliente";
    destino.textContent = criarLinkWhatsApp(telefone)
        ? "Para " + nomeContato + " · " + telefone
        : "O pedido não tem telefone válido para WhatsApp. Você pode copiar a mensagem.";

    const rotuloModelo = document.createElement("label");
    rotuloModelo.textContent = "Modelo de mensagem";
    const selecionarModelo = document.createElement("select");
    for (const [etapa, texto] of modelos) {
        const opcao = document.createElement("option");
        opcao.value = etapa;
        opcao.textContent = texto;
        selecionarModelo.append(opcao);
    }
    selecionarModelo.value = modelos[0][0];
    rotuloModelo.append(selecionarModelo);

    const previa = document.createElement("blockquote");
    previa.className = "pedido-mensagem-previa";
    previa.setAttribute("aria-label", "Prévia da mensagem");
    previa.setAttribute("aria-live", "polite");
    const acoes = document.createElement("div");
    acoes.className = "actions pedido-mensagem-acoes";
    const copiar = criarBotao("Copiar mensagem");
    const feedback = document.createElement("p");
    feedback.className = "feedback";
    feedback.setAttribute("role", "status");

    function atualizarPrevia() {
        const mensagem = montarMensagemWhatsAppPedidoEtapa(pedidoComCliente, selecionarModelo.value);
        previa.textContent = mensagem;
        const link = criarLinkWhatsApp(telefone, mensagem);
        if (link) {
            link.textContent = "Abrir WhatsApp";
            link.classList.add("pedido-mensagem-whatsapp");
        }
        acoes.replaceChildren(...(link ? [link, copiar] : [copiar]));
        setFeedback(feedback, "");
    }
    selecionarModelo.addEventListener("change", atualizarPrevia);
    copiar.addEventListener("click", async () => {
        try {
            await copiarTexto(previa.textContent);
            setFeedback(feedback, "Mensagem copiada.", "success");
        } catch {
            setFeedback(feedback, "Não foi possível copiar a mensagem.", "error");
        }
    });

    atualizarPrevia();
    secao.append(destino, rotuloModelo, previa, acoes, feedback);
    return secao;
}

function tituloEnvioLocal(pedido) {
    return pedido.freteServicoId === "retirada" ? "Pronto para retirada" : "Saiu para entrega";
}

function botaoEnvioLocal(pedido, acoes, modal = false) {
    const titulo = tituloEnvioLocal(pedido);
    const botao = criarBotao(titulo, "small-button");
    botao.addEventListener("click", async () => {
        if (!window.confirm("Pedido #" + pedido.id + ": confirmar “" + titulo + "”? O cliente será avisado.")) return;
        const consulta = consultaPedidoAtual;
        const ok = await atualizarStatusPedido(pedido.id, "enviado", acoes);
        if (ok && modal && consulta === consultaPedidoAtual) await carregarDetalhesPedidoNoModal(pedido.id, consulta);
    });
    return botao;
}

function criarRastreioPedido(pedido) {
    const secao = criarSecaoPedido("Entrega e rastreio");
    secao.dataset.secaoPedido = "rastreio";
    secao.append(criarDetalhePedido("Tipo de envio", pedido.tipoEnvio === "internacional_direto" ? "Envio internacional direto" : "Pronta entrega Brasil"));
    if (pedido.freteTransportadora && pedido.freteServico) {
        secao.append(criarDetalhePedido(
            "Entrega escolhida pelo cliente",
            pedido.freteTransportadora + " / " + pedido.freteServico + " - " + formatarMoeda(pedido.freteValor) +
                (pedido.freteAmbiente === "sandbox" ? " (SIMULAÇÃO)" : "")
        ));
    }
    if (pedido.fretePrazoDias != null) {
        secao.append(criarDetalhePedido("Prazo de transporte", pedido.fretePrazoDias + " dias úteis após a postagem"));
    }
    if (pedido.status === "pago" && pedido.pagamentoMercadoPagoIniciado) {
        const aviso = document.createElement("p");
        aviso.textContent = "Pagamento Mercado Pago de teste: nao postar nem enviar mercadoria real.";
        secao.append(aviso);
        return secao;
    }
    if (pedido.freteAmbiente === "local") {
        secao.append(criarDetalhePedido("Atendimento", pedido.freteServicoId === "retirada"
            ? "Combine o horário pelo WhatsApp. Avise quando o pedido estiver pronto."
            : "Combine a entrega pelo WhatsApp. Avise quando o pedido sair."));
        if (pedido.status === "pago" && !pedido.envioPausadoPorCancelamento) secao.append(botaoEnvioLocal(pedido, secao, true));
        return secao;
    }
    if (pedido.status !== "pago" && pedido.status !== "enviado") {
        secao.append(
            criarDetalhePedido("Transportadora", pedido.transportadora),
            criarDetalhePedido("Código de rastreio", pedido.codigoRastreio)
        );
        const linkRastreio = criarLinkRastreio(pedido.transportadora, pedido.codigoRastreio);

        if (linkRastreio) {
            secao.append(linkRastreio);
        }

        return secao;
    }

    const form = document.createElement("form");
    form.className = "modal-grid";
    const links = document.createElement("div");
    links.className = "actions field-wide";

    function atualizarLinkRastreio() {
        const linkRastreio = criarLinkRastreio(transportadora.value.trim(), codigo.value.trim());
        links.replaceChildren();

        if (linkRastreio) {
            links.append(linkRastreio);
        }
    }

    function criarCampo(rotulo, valor) {
        const label = document.createElement("label");
        label.textContent = rotulo;
        const input = document.createElement("input");
        input.type = "text";
        input.required = true;
        input.maxLength = 100;
        input.value = valor ?? "";
        label.append(input);
        form.append(label);
        return input;
    }
    // O rastreio salvo tem prioridade sobre a transportadora da cotação.
    const transportadora = criarCampo("Transportadora do envio", pedido.transportadora || pedido.freteTransportadora);
    transportadora.name = "transportadora";
    const codigo = criarCampo("Código de rastreio", pedido.codigoRastreio);
    codigo.name = "codigoRastreio";
    codigo.dataset.focoRastreio = "true";
    const aviso = document.createElement("p");
    aviso.className = "field-wide";
    aviso.textContent = "A cotação não emite a etiqueta. Após a postagem, informe o código e salve o rastreio antes de marcar como enviado. " +
        (pedido.freteTransportadora ? "A transportadora foi preenchida automaticamente; confira e corrija se necessário. " : "Informe também a transportadora. ") +
        "O frete escolhido pelo cliente permanece registrado no pedido.";
    if (pedido.envioPausadoPorCancelamento) {
        aviso.textContent = "Envio pausado. Atenda ao pedido de cancelamento na aba Visão geral antes de postar.";
    }
    const mensagem = document.createElement("p");
    mensagem.className = "feedback";
    mensagem.setAttribute("role", "status");
    const salvar = criarBotao("Salvar rastreio");
    salvar.type = "submit";
    const acoesEnvio = document.createElement("div");
    acoesEnvio.className = "actions field-wide";
    let operacaoEmAndamento = false;
    let marcarEnviado;
    let transportadoraSalva = pedido.transportadora ?? "";
    let codigoSalvo = pedido.codigoRastreio ?? "";
    const avisoAlteracoes = document.createElement("p");
    avisoAlteracoes.className = "feedback field-wide";
    avisoAlteracoes.setAttribute("role", "status");

    function rastreioAlterado() {
        return transportadora.value.trim() !== transportadoraSalva || codigo.value.trim() !== codigoSalvo;
    }

    function atualizarAcoesRastreio() {
        salvar.disabled = operacaoEmAndamento;
        transportadora.disabled = operacaoEmAndamento;
        codigo.disabled = operacaoEmAndamento;
        if (marcarEnviado) marcarEnviado.disabled = operacaoEmAndamento || rastreioAlterado();
        avisoAlteracoes.textContent = marcarEnviado && rastreioAlterado()
            ? "Salve as alterações do rastreio antes de marcar como enviado." : "";
        atualizarLinkRastreio();
    }
    for (const campo of [transportadora, codigo]) {
        campo.addEventListener("input", atualizarAcoesRastreio);
        campo.addEventListener("change", atualizarAcoesRastreio);
    }

    if (pedido.status === "pago" && !pedido.pagamentoMercadoPagoIniciado && !pedido.envioPausadoPorCancelamento && pedido.transportadora && pedido.codigoRastreio) {
        marcarEnviado = criarBotao("Marcar como enviado");
        marcarEnviado.addEventListener("click", async () => {
            if (operacaoEmAndamento || rastreioAlterado()) return;

            const confirmou = window.confirm(
                "Marcar o pedido #" + pedido.id + " como enviado? " +
                "Confira se o rastreio salvo esta correto antes de continuar."
            );

            if (!confirmou) return;

            operacaoEmAndamento = true;
            atualizarAcoesRastreio();
            setFeedback(mensagem, "Marcando pedido como enviado...");

            try {
                await apiFetch("/pedidos/" + pedido.id + "/status", {
                    method: "PATCH",
                    body: JSON.stringify({ status: "enviado" })
                });

                await recarregarTelaAposAlterarPedido();

                await carregarDetalhesPedidoNoModal(pedido.id, consultaPedidoAtual);
                setFeedback(appFeedback, "Pedido #" + pedido.id + " marcado como enviado.", "success");
            } catch (erro) {
                setFeedback(mensagem, erro.message, "error");
            } finally {
                operacaoEmAndamento = false;
                atualizarAcoesRastreio();
            }
        });
        acoesEnvio.append(marcarEnviado);
    }

    atualizarAcoesRastreio();
    form.append(
        aviso,
        avisoAlteracoes,
        links,
        salvar,
        ...(acoesEnvio.children.length > 0 ? [acoesEnvio] : []),
        mensagem
    );
    form.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        if (operacaoEmAndamento) return;
        if (!transportadora.value.trim() || !codigo.value.trim()) {
            setFeedback(mensagem, "Informe a transportadora e o código.", "error");
            return;
        }
        operacaoEmAndamento = true;
        atualizarAcoesRastreio();
        setFeedback(mensagem, "Salvando rastreio...");
        try {
            const atualizado = await apiFetch("/pedidos/" + pedido.id + "/rastreio", {
                method: "PATCH",
                body: JSON.stringify({
                    transportadora: transportadora.value.trim(),
                    codigoRastreio: codigo.value.trim()
                })
            });
            transportadoraSalva = atualizado.transportadora;
            codigoSalvo = atualizado.codigoRastreio;
            transportadora.value = transportadoraSalva;
            codigo.value = codigoSalvo;
            atualizarLinkRastreio();
            setFeedback(mensagem, "Rastreio salvo.", "success");

            await recarregarTelaAposAlterarPedido();

            await carregarDetalhesPedidoNoModal(pedido.id, consultaPedidoAtual);
        } catch (erro) {
            setFeedback(mensagem, erro.message, "error");
        } finally {
            operacaoEmAndamento = false;
            atualizarAcoesRastreio();
        }
    });
    secao.append(form);
    return secao;
}

function descreverStatusPedido(status) {
    return { pendente: "Aguardando pagamento", pago: "Pago", enviado: "Enviado", entregue: "Entregue", cancelado: "Cancelado" }[status] || status;
}

function descreverEstadoMercadoPago(status, detalhe) {
    const especificos = {
        accredited: "Pagamento aprovado e creditado",
        rejected_by_issuer: "Recusado pelo banco emissor",
        insufficient_amount: "Recusado por limite insuficiente",
        bad_filled_card_data: "Recusado por dados do cartão",
        processing_error: "Falha no processamento",
        refunded: "Pagamento reembolsado",
        partially_refunded: "Pagamento parcialmente reembolsado",
        pending_review_manual: "Em análise pelo Mercado Pago",
        in_process: "Em processamento",
        max_attempts_exceeded: "Limite de tentativas atingido"
    };
    if (detalhe && especificos[detalhe]) return especificos[detalhe];
    const gerais = {
        created: "Aguardando pagamento", processing: "Em processamento",
        processed: "Pagamento processado", failed: "Pagamento recusado",
        canceled: "Cancelado ou expirado", refunded: "Pagamento reembolsado",
        action_required: "Aguardando ação do cliente"
    };
    return gerais[status] || "Estado informado pelo Mercado Pago: " + status + (detalhe ? " (" + detalhe + ")" : "");
}

function criarHistoricoPedido(pedido) {
    const secao = criarSecaoPedido("Histórico");
    const historico = Array.isArray(pedido.historico) ? pedido.historico : [];

    if (historico.length === 0) {
        const vazio = document.createElement("p");
        vazio.textContent = "Nenhum evento registrado.";
        secao.append(vazio);
        return secao;
    }

    const eventos = document.createElement("ol");
    eventos.className = "pedido-historico";
    for (const item of [...historico].reverse()) {
        const linha = document.createElement("li");
        linha.className = "timeline-line";
        const cabecalho = document.createElement("div");
        const estado = document.createElement("strong");
        estado.textContent = descreverStatusPedido(item.status);
        const data = document.createElement("time");
        data.dateTime = item.criadoEm;
        data.textContent = formatarData(item.criadoEm);
        const descricao = document.createElement("p");
        descricao.textContent = item.descricao;
        cabecalho.append(estado, data);
        linha.append(cabecalho, descricao);
        eventos.append(linha);
    }
    secao.append(eventos);

    return secao;
}

function criarEstadoEmailPedido(email, assunto) {
    const estados = {
        pendente: "aguardando envio",
        enviando: "em envio",
        enviado: "enviado",
        falhou: "falhou. Avise o cliente pelo atendimento.",
        sem_destinatario: "cliente sem e-mail de conta. Avise pelo atendimento.",
        sem_configuracao: "aguardando configuração do e-mail da loja"
    };
    const linha = document.createElement("small");
    linha.textContent = assunto + " — " + (estados[email.estado] ?? "status indisponível");
    if (email.enviadoEm) linha.textContent += " em " + formatarData(email.enviadoEm);
    return linha;
}

function criarOrientacaoPosVenda(pedidoId, item) {
    const painel = document.createElement("div");
    painel.className = "pos-venda-orientacao";
    const rotulo = document.createElement("label");
    rotulo.textContent = "Orientação para o cliente";
    const campo = document.createElement("textarea");
    campo.maxLength = 500;
    campo.value = item.orientacao ?? "";
    campo.placeholder = "Explique o próximo passo ao cliente.";
    rotulo.append(campo);
    const publicar = criarBotao("Publicar orientação");
    const aviso = document.createElement("p");
    aviso.setAttribute("role", "status");
    aviso.textContent = "Visível no acompanhamento do pedido. Não envia e-mail nem encerra o atendimento.";
    publicar.addEventListener("click", async () => {
        const orientacao = campo.value.trim();
        if (!orientacao) {
            aviso.textContent = "Escreva uma orientação antes de publicar.";
            campo.focus();
            return;
        }
        publicar.disabled = true;
        campo.readOnly = true;
        aviso.textContent = "Publicando…";
        try {
            await apiFetch("/pedidos/" + pedidoId + "/pos-venda/" + item.id, {
                method: "PATCH", body: JSON.stringify({ orientacao })
            });
            campo.value = orientacao;
            aviso.textContent = "Orientação publicada no acompanhamento. Atendimento continua aberto.";
        } catch (erro) {
            aviso.textContent = erro.message;
        } finally {
            publicar.disabled = false;
            campo.readOnly = false;
        }
    });
    painel.append(rotulo, publicar, aviso);
    return painel;
}

function criarSecaoPosVendaPedido(pedido, solicitacoes) {
    const secao = criarSecaoPedido("Atendimento do pedido");
    const tipos = { cancelamento: "Cancelamento", devolucao: "Devolução", problema: "Problema com o pedido" };
    const estados = { aberta: "Recebida", em_atendimento: "Em atendimento", encerrada: "Encerrada" };
    for (const item of [...solicitacoes].sort((a, b) => Number(a.status === "encerrada") - Number(b.status === "encerrada"))) {
        const encerrada = item.status === "encerrada";
        const bloco = document.createElement(encerrada ? "details" : "div");
        bloco.className = "pedido-pos-venda-item";
        const cabecalho = document.createElement(encerrada ? "summary" : "div");
        cabecalho.className = "pos-venda-cabecalho";
        const titulo = document.createElement("strong");
        titulo.textContent = (tipos[item.tipo] || item.tipo) + " #" + item.id;
        cabecalho.append(titulo, criarStatusBadge(encerrada ? "ok" : "pendente", estados[item.status] || item.status));
        const data = document.createElement("small");
        data.textContent = "Solicitação recebida em " + formatarData(item.criadoEm);
        const mensagem = document.createElement("p");
        mensagem.className = "pos-venda-motivo";
        mensagem.textContent = item.descricao ? "Mensagem do cliente — " + item.descricao : "Cliente não informou o motivo.";
        bloco.append(cabecalho, data, mensagem);
        if (!encerrada) {
            const passo = document.createElement("p");
            passo.className = "pos-venda-passo";
            if (item.status === "aberta") {
                passo.textContent = "Inicie para avisar no acompanhamento que a loja está analisando o caso. O pedido e o pagamento continuam como estão.";
            } else if (pedido.pixManualReembolsado) {
                passo.textContent = "Pix devolvido. Confira o estoque se o produto voltou e registre a resposta final.";
            } else if (item.tipo === "problema") {
                passo.textContent = "Oriente o cliente sobre a solução. Encerre quando o problema estiver resolvido.";
            } else if (pedido.status === "pendente") {
                passo.textContent = "Confira o extrato antes de cancelar o pedido. Encerrar o atendimento mantém o pedido como está.";
            } else if (pedido.pagamentoMercadoPagoIniciado) {
                passo.textContent = "Confira a transação no Mercado Pago antes de encerrar.";
            } else if (pedido.status === "pago") {
                passo.textContent = "Para aceitar o cancelamento, abra Pagamento e cancele o pedido. Depois de devolver o Pix pelo banco, registre o reembolso.";
            } else {
                passo.textContent = pedido.status === "cancelado" ? "Confira o reembolso na aba Pagamento." :
                    "Combine o retorno do produto. Registre o Pix na aba Pagamento após a devolução pelo banco. Confira o estoque quando o item voltar.";
            }
            bloco.append(passo);
        }
        if (item.status === "em_atendimento") bloco.append(criarOrientacaoPosVenda(pedido.id, item));
        if (item.status === "encerrada" && item.orientacao) {
            const anterior = document.createElement("p");
            anterior.textContent = "Última orientação: " + item.orientacao;
            bloco.append(anterior);
        }
        if (item.emailRecebimento) bloco.append(criarEstadoEmailPedido(item.emailRecebimento, "E-mail de recebimento"));
        if (item.resolucao) {
            const resposta = document.createElement("p");
            resposta.textContent = "Resposta registrada: " + item.resolucao;
            bloco.append(resposta);
        }
        if (item.status !== "encerrada") {
            const acoes = document.createElement("div");
            acoes.className = "actions";
            const feedback = document.createElement("p");
            feedback.setAttribute("role", "status");
            async function atualizar(status, resolucao) {
                try {
                    bloco.querySelectorAll("button").forEach(botao => { botao.disabled = true; });
                    feedback.textContent = "Salvando...";
                    await apiFetch("/pedidos/" + pedido.id + "/pos-venda/" + item.id, {
                        method: "PATCH", body: JSON.stringify({ status, ...(resolucao ? { resolucao } : {}) })
                    });
                    await carregarDetalhesPedidoNoModal(pedido.id, consultaPedidoAtual);
                    if (activeView === "pedidos") await carregarPedidos();
                } catch (erro) {
                    feedback.textContent = erro.message;
                    bloco.querySelectorAll("button").forEach(botao => { botao.disabled = false; });
                }
            }
            if (item.status === "aberta") {
                const atender = criarBotao("Iniciar atendimento");
                atender.addEventListener("click", () => {
                    if (window.confirm("Iniciar atendimento de " + titulo.textContent + " no pedido #" + pedido.id +
                        "?\n\nO cliente verá “Em atendimento” no site. O pedido, o pagamento e o estoque permanecem como estão.")) {
                        atualizar("em_atendimento");
                    }
                });
                acoes.append(atender);
            }
            const fechamento = document.createElement("details");
            fechamento.className = "pos-venda-fechamento";
            const resumo = document.createElement("summary");
            resumo.textContent = "Resolver e encerrar atendimento";
            const instrucao = document.createElement("p");
            instrucao.textContent = "A resposta final fica no histórico do cliente. Encerrar não cancela o pedido, não movimenta dinheiro nem altera o estoque.";
            const resolucao = document.createElement("textarea");
            resolucao.placeholder = "Descreva a solução final (mínimo de 10 caracteres).";
            resolucao.setAttribute("aria-label", "Resposta final para encerrar o atendimento");
            resolucao.maxLength = 500;
            resolucao.rows = 3;
            const encerrar = criarBotao(item.tipo === "cancelamento" && pedido.status === "pago" && pedido.envioPausadoPorCancelamento
                ? "Encerrar e liberar envio" : "Encerrar atendimento");
            encerrar.addEventListener("click", () => {
                const texto = resolucao.value.trim();
                if (texto.length < 10) {
                    feedback.textContent = "Escreva uma resposta final com pelo menos 10 caracteres.";
                    resolucao.focus();
                    return;
                }
                const efeito = pedido.envioPausadoPorCancelamento ? " O envio será liberado." : "";
                if (window.confirm("Encerrar " + titulo.textContent + " do pedido #" + pedido.id + "?" + efeito +
                    "\n\nResposta visível ao cliente:\n" + texto)) atualizar("encerrada", texto);
            });
            fechamento.append(resumo, instrucao, resolucao, encerrar);
            if (item.tipo === "cancelamento" && pedido.status === "pago" && pedido.pagamentoMercadoPagoIniciado &&
                !pedido.pagamentoMercadoPagoEmRevisao) {
                const reembolsar = criarBotao("Preparar reembolso de TESTE");
                let confirmado = false;
                reembolsar.addEventListener("click", async () => {
                    if (!confirmado) {
                        confirmado = true;
                        reembolsar.textContent = "Confirmar reembolso total de " + formatarMoeda(pedido.total);
                        return;
                    }
                    reembolsar.disabled = true;
                    feedback.textContent = "Consultando a cobranca e solicitando o reembolso de teste...";
                    try {
                        const resposta = await apiFetch("/mercado-pago/admin/pedidos/" + pedido.id + "/reembolsar", {
                            method: "POST", body: JSON.stringify({ solicitacaoId: item.id })
                        });
                        await carregarDetalhesPedidoNoModal(pedido.id, consultaPedidoAtual);
                        if (activeView === "pedidos") await carregarPedidos();
                        setFeedback(pedidoFeedback, resposta.mensagem, resposta.confirmado ? "success" : "");
                        setFeedback(appFeedback, resposta.mensagem, resposta.confirmado ? "success" : "");
                    } catch (erro) {
                        feedback.textContent = erro.message;
                        reembolsar.disabled = false;
                    }
                });
                acoes.append(reembolsar);
            }
            if (acoes.childElementCount) bloco.append(acoes);
            bloco.append(fechamento, feedback);
        }
        secao.append(bloco);
    }
    return secao;
}

function criarConferenciaEstoque(pedido) {
    const secao = criarSecaoPedido("Estoque da devolução");
    const aviso = document.createElement("p");
    aviso.textContent = "Confira o produto recebido antes de decidir. Reponha apenas unidades próprias para revenda, sem contar as que já foram ajustadas manualmente.";
    secao.append(aviso);

    for (const item of pedido.itens) {
        const bloco = document.createElement("div");
        bloco.className = "pedido-pos-venda-item";
        const titulo = document.createElement("strong");
        titulo.textContent = item.nomeProduto + " · " + item.quantidade + " un. no pedido";
        const feedback = document.createElement("p");
        feedback.setAttribute("role", "status");
        function exibirResultado(registro) {
            const qtd = registro.quantidadeReposta;
            feedback.textContent = (qtd === 0 ? "Sem reposição" : qtd + " un. devolvida(s) ao estoque") +
                " · " + formatarData(registro.estoqueConferidoEm);
            bloco.replaceChildren(titulo, feedback);
        }
        secao.append(bloco);
        if (item.estoqueConferidoEm) {
            exibirResultado(item);
            continue;
        }

        const form = document.createElement("form");
        form.className = "reposicao-item";
        const rotulo = document.createElement("label");
        rotulo.textContent = "Unidades para revenda";
        const campo = document.createElement("input");
        campo.type = "number";
        campo.min = "1";
        campo.max = String(item.quantidade);
        campo.required = true;
        campo.placeholder = "Até " + item.quantidade;
        rotulo.append(campo);
        const repor = criarBotao("Repor no estoque");
        repor.type = "submit";
        const descartar = criarBotao("Não repor");
        descartar.type = "button";
        async function registrar(quantidade) {
            const acao = quantidade === 0 ? "Não repor nenhuma unidade de " :
                "Repor " + quantidade + " de " + item.quantidade + " unidade(s) de ";
            if (repor.disabled || !window.confirm(acao + item.nomeProduto + "? A decisão vale para todo este item e só pode ser registrada uma vez.")) return;
            repor.disabled = descartar.disabled = campo.disabled = true;
            feedback.textContent = "Registrando…";
            try {
                const registro = await apiFetch("/pedidos/" + pedido.id + "/itens/" + item.itemId + "/reposicao", {
                    method: "PATCH", body: JSON.stringify({ quantidade })
                });
                exibirResultado(registro);
            } catch (erro) {
                feedback.textContent = erro.message;
                repor.disabled = descartar.disabled = campo.disabled = false;
            }
        }
        form.addEventListener("submit", evento => {
            evento.preventDefault();
            void registrar(campo.valueAsNumber);
        });
        descartar.addEventListener("click", () => registrar(0));
        form.append(rotulo, repor, descartar);
        bloco.append(titulo, form, feedback);
    }
    return secao;
}

function criarFormularioDevolucaoPix(pedido, pagamento) {
    const detalhes = document.createElement("details");
    detalhes.className = "pedido-devolucao-pix";
    const titulo = document.createElement("summary");
    titulo.textContent = pagamento ? "Registrar devolução do Pix" : "Registrar devolução de Pix recebido no pedido cancelado";
    const form = document.createElement("form");
    const orientacao = document.createElement("p");
    orientacao.textContent = "No seu banco, confirme que a devolução integral foi concluída na transação original. Informe os dados abaixo para registrar o que já aconteceu.";

    function campo(texto, valor = "") {
        const label = document.createElement("label");
        label.textContent = texto;
        const input = document.createElement("input");
        input.type = "text";
        input.required = true;
        input.autocomplete = "off";
        input.spellcheck = false;
        input.value = valor;
        label.append(input);
        form.append(label);
        return input;
    }

    form.append(orientacao);
    const original = campo("ID do Pix original (EndToEndId)", pagamento?.pixEndToEndId ?? "");
    original.readOnly = Boolean(pagamento?.pixEndToEndId);
    const devolucao = campo("ID da devolução (RtrId)");
    const valor = campo("Valor total devolvido (R$)", pagamento ? Number(pagamento.valor).toFixed(2).replace(".", ",") : "");
    valor.inputMode = "decimal";
    const feedback = document.createElement("p");
    feedback.setAttribute("role", "status");
    const salvar = criarBotao("Registrar devolução concluída");
    salvar.type = "submit";
    form.append(salvar, feedback);
    detalhes.append(titulo, form);

    form.addEventListener("submit", async evento => {
        evento.preventDefault();
        if (salvar.disabled) return;
        const consulta = consultaPedidoAtual;
        salvar.disabled = true;
        setFeedback(feedback, "Registrando devolução...");
        try {
            const resposta = await apiFetch("/pagamentos/pedido/" + pedido.id + "/devolucao-pix", {
                method: "POST",
                body: JSON.stringify({
                    pixEndToEndId: original.value.trim(),
                    pixDevolucaoId: devolucao.value.trim(),
                    valor: valor.value.trim()
                })
            });
            setFeedback(feedback, resposta.mensagem, "success");
            setFeedback(appFeedback, resposta.mensagem, "success");
            if (pedidoModal.open && consulta === consultaPedidoAtual) {
                await carregarDetalhesPedidoNoModal(pedido.id, consulta);
                if (pedidoModal.open && consulta === consultaPedidoAtual) {
                    setFeedback(pedidoFeedback, resposta.mensagem, "success");
                }
            }
            if (activeView === "pedidos") await carregarPedidos();
        } catch (erro) {
            setFeedback(feedback, erro.message, "error");
            salvar.disabled = false;
        }
    });
    return detalhes;
}

function renderizarDetalhesPedido(pedido, cliente, pagamentos, solicitacoesPosVenda) {
    const resumo = document.createElement("section");
    resumo.className = "pedido-resumo";
    resumo.setAttribute("aria-label", "Resumo do pedido");
    const identificacao = document.createElement("div");
    identificacao.className = "pedido-resumo-identificacao";
    const nome = document.createElement("strong");
    nome.textContent = pedido.enderecoEntrega?.nome || cliente.nome;
    const data = document.createElement("p");
    data.className = "pedido-resumo-legenda";
    data.textContent = "Criado em " + formatarData(pedido.criadoEm);
    const estados = document.createElement("div");
    estados.className = "pedido-resumo-estados";
    estados.append(criarStatusBadge(pedido.status, descreverStatusPedido(pedido.status)));
    const pixReembolsado = pagamentos.find(item => item.pixDevolucaoId);
    if (pixReembolsado) estados.append(criarStatusBadge("reembolsado", "Pix reembolsado"));
    if (pedido.pagamentoMercadoPagoIniciado) {
        estados.append(criarStatusBadge("incompleto", pedido.pagamentoMercadoPagoEmRevisao ? "Mercado Pago em revisão" : "Mercado Pago de teste"));
    }
    identificacao.append(nome, data, estados);
    const total = document.createElement("div");
    total.className = "pedido-resumo-total";
    const legendaTotal = document.createElement("span");
    legendaTotal.textContent = "Total do pedido";
    const valorTotal = document.createElement("strong");
    valorTotal.textContent = formatarMoeda(pedido.total);
    total.append(legendaTotal, valorTotal);
    resumo.append(identificacao, total);

    const entrega = criarSecaoPedido('Cliente e entrega');
    const entregaPedido = pedido.enderecoEntrega;
    const enderecoAtual = formatarEnderecoCliente(cliente);
    const enderecoSalvo = entregaPedido ? formatarEnderecoEntrega(entregaPedido) : enderecoAtual;

    entrega.append(
        criarDetalhePedido('Cliente cadastrado', '#' + cliente.id + ' - ' + cliente.nome),
        criarDetalhePedido('Nome completo no pedido', entregaPedido?.nome ?? cliente.nome),
        criarDetalhePedido('CPF no pedido', entregaPedido?.cpf ?? 'Nao informado neste pedido'),
        criarDetalhePedido('Telefone no pedido', entregaPedido?.telefone ?? cliente.telefone),
        criarDetalhePedido('Email no pedido', entregaPedido?.email ?? cliente.email),
        criarDetalhePedido(
            entregaPedido ? 'Endereco salvo no pedido' : 'Endereco atual do cliente',
            enderecoSalvo
        ),
        criarDetalhePedido('Referencia no pedido', entregaPedido?.referencia ?? cliente.referencia)
    );

    if (entregaPedido && enderecoAtual && enderecoAtual !== enderecoSalvo) {
        entrega.append(criarDetalhePedido('Endereço atual do cliente', enderecoAtual));
    }

    const acompanhamentoActions = document.createElement("div");
    acompanhamentoActions.className = "actions";

    const linkAcompanhamento = document.createElement("a");
    linkAcompanhamento.className = "small-button";
    linkAcompanhamento.href = montarLinkAcompanhamentoPedido(pedido.id);
    linkAcompanhamento.target = "_blank";
    linkAcompanhamento.rel = "noopener noreferrer";
    linkAcompanhamento.textContent = "Abrir acompanhamento";

    const copiarLink = criarBotao("Copiar link");
    copiarLink.addEventListener("click", async () => {
        try {
            await copiarTexto(montarLinkAcompanhamentoPedido(pedido.id));
            setFeedback(pedidoFeedback, "Link de acompanhamento copiado.", "success");
        } catch (erro) {
            setFeedback(pedidoFeedback, "Nao foi possivel copiar o link.", "error");
        }
    });

    acompanhamentoActions.append(linkAcompanhamento, copiarLink);
    entrega.append(acompanhamentoActions);

    const itens = criarSecaoPedido('Itens do pedido');
    const listaItens = document.createElement("ul");
    listaItens.className = "pedido-itens-resumo";
    for (const item of pedido.itens) {
        const linha = document.createElement("li");
        const info = document.createElement("div");
        const produto = document.createElement("strong");
        produto.textContent = item.nomeProduto;
        const quantidade = document.createElement("small");
        quantidade.textContent = item.quantidade + " × " + formatarMoeda(item.precoUnitario);
        const subtotal = document.createElement("strong");
        subtotal.textContent = formatarMoeda(item.subtotal);
        info.append(produto, quantidade);
        linha.append(info, subtotal);
        listaItens.append(linha);
    }
    itens.append(listaItens);
    const financeiro = criarSecaoPedido('Pagamentos');
    if (pagamentos.length === 0) {
        const aviso = document.createElement('p');
        aviso.textContent = 'Nenhum pagamento registrado.';
        financeiro.append(aviso);
    }
    for (const pagamento of pagamentos) {
        const registro = document.createElement("article");
        registro.className = "pedido-pagamento-registro";
        const cabecalho = document.createElement("div");
        const valor = document.createElement("strong");
        const metodo = { cartao: "Cartão de crédito", pix: "Pix", boleto: "Boleto" }[pagamento.metodo] || pagamento.metodo;
        const estado = { aprovado: "Aprovado", reembolsado: "Reembolsado", em_revisao: "Em revisão" }[pagamento.status] || pagamento.status;
        valor.textContent = metodo + " · " + formatarMoeda(pagamento.valor);
        cabecalho.append(valor, criarStatusBadge(pagamento.status, estado));
        registro.append(cabecalho, criarDetalhePedido("Registro #" + pagamento.id, formatarData(pagamento.criadoEm)));
        if (pagamento.pixEndToEndId) registro.append(criarDetalhePedido("ID do Pix", pagamento.pixEndToEndId));
        if (pagamento.pixDevolucaoId) {
            registro.append(
                criarDetalhePedido("Devolução registrada em", formatarData(pagamento.pixDevolucaoRegistradaEm)),
                criarDetalhePedido("ID da devolução", pagamento.pixDevolucaoId)
            );
        }
        if (pagamento.emailDevolucao) registro.append(criarEstadoEmailPedido(pagamento.emailDevolucao, "E-mail de devolução do Pix"));
        financeiro.append(registro);
    }
    const [pagamento] = pagamentos;
    const temPixManualAprovado = !pedido.pagamentoMercadoPagoIniciado && pagamentos.length === 1 &&
        pagamento.metodo === "pix" && pagamento.status === "aprovado" && !pagamento.origemMercadoPago;
    const devolucaoAposEnvio = ["enviado", "entregue"].includes(pedido.status) &&
        solicitacoesPosVenda.some(item => item.tipo === "devolucao" ||
            (item.tipo === "cancelamento" && (item.status !== "encerrada" || pixReembolsado)));
    const podeRegistrarDevolucaoPix = (pedido.status === "cancelado" && !pedido.pagamentoMercadoPagoIniciado && (!pagamento || temPixManualAprovado)) ||
        (devolucaoAposEnvio && temPixManualAprovado);
    const formularioDevolucao = podeRegistrarDevolucaoPix ? criarFormularioDevolucaoPix(pedido, pagamento) : null;
    if (formularioDevolucao) {
        formularioDevolucao.open = Boolean(pagamento);
        financeiro.append(formularioDevolucao);
    } else if (pedido.devolucaoPixPendente) {
        const aviso = document.createElement("p");
        aviso.textContent = "Confira os pagamentos registrados neste pedido antes de concluir a devolução do Pix.";
        financeiro.append(aviso);
    } else if (pedido.status === "pago" && temPixManualAprovado) {
        const aviso = document.createElement("p");
        aviso.textContent = "Cancele o pedido para liberar o registro da devolução. A devolução do dinheiro é feita no seu banco.";
        const cancelar = criarBotao("Cancelar pedido para registrar devolução", "danger-button");
        const feedback = document.createElement("p");
        feedback.setAttribute("role", "status");
        cancelar.addEventListener("click", async () => {
            const consulta = consultaPedidoAtual;
            const cancelado = await atualizarStatusPedido(pedido.id, "cancelado", financeiro, false, feedback);
            if (!cancelado || !pedidoModal.open || consulta !== consultaPedidoAtual) return;
            abaPedidoAtual = "pagamento";
            await carregarDetalhesPedidoNoModal(pedido.id, consulta);
            if (consulta === consultaPedidoAtual) {
                focarSecaoPedidoModal(pedidoConteudo.querySelector(".pedido-devolucao-pix"));
            }
        });
        financeiro.append(aviso, cancelar, feedback);
    }
    if (pedido.status === "pendente" && pedido.pagamentoMercadoPagoIniciado) {
        const aviso = document.createElement("p");
        aviso.textContent = pedido.pagamentoMercadoPagoEmRevisao
            ? "Pagamento do Mercado Pago em revisao. Confira a cobranca antes de tomar outra acao."
            : "Pagamento iniciado no Mercado Pago. Consulte o status antes de tomar outra acao.";
        financeiro.append(aviso);
        const verificarMp = criarBotao("Verificar no Mercado Pago");
        verificarMp.addEventListener("click", () => consultarPagamentoMercadoPago(pedido.id, verificarMp));
        financeiro.append(verificarMp);
    } else if (pedido.status === "pendente") {
        const confirmarPix = criarBotao("Confirmar recebimento do Pix");
        confirmarPix.addEventListener("click", () => abrirModalConfirmacaoPix(pedido, null, pedido.id));
        financeiro.append(confirmarPix);
    }
    if (pedido.pagamentoMercadoPagoIniciado) {
        const verTentativas = criarBotao("Ver tentativas de pagamento");
        const resultadoTentativas = document.createElement("div");
        verTentativas.addEventListener("click", async () => {
            verTentativas.disabled = true;
            resultadoTentativas.textContent = "Consultando o Mercado Pago...";
            try {
                const dados = await apiFetch("/mercado-pago/admin/pedidos/" + pedido.id + "/tentativas");
                resultadoTentativas.replaceChildren();
                for (const tentativa of dados.tentativas) {
                    const titulo = document.createElement("p");
                    titulo.textContent = "Tentativa " + tentativa.numero + (tentativa.atual ? " (atual)" : " (anterior)") +
                        ": " + descreverEstadoMercadoPago(tentativa.status, tentativa.statusDetalhe) +
                        (tentativa.totalPago == null ? "" : " — valor recebido: " + formatarMoeda(tentativa.totalPago));
                    resultadoTentativas.append(titulo);
                    for (const [indice, transacao] of tentativa.transacoes.entries()) {
                        const linha = document.createElement("p");
                        linha.textContent = "Transação " + (indice + 1) + ": " +
                            descreverEstadoMercadoPago(transacao.status, transacao.statusDetalhe) +
                            (transacao.valorPago == null ? (transacao.status === "failed" ? " — sem valor pago" : "") :
                                " — valor recebido: " + formatarMoeda(transacao.valorPago));
                        resultadoTentativas.append(linha);
                    }
                }
                if (dados.revisao) {
                    const aviso = document.createElement("p");
                    aviso.textContent = "Em revisao: confira as cobrancas no painel do Mercado Pago antes de qualquer acao.";
                    resultadoTentativas.append(aviso);
                }
            } catch (erro) {
                resultadoTentativas.textContent = "Nao foi possivel consultar as tentativas: " + erro.message;
            } finally {
                verTentativas.disabled = false;
            }
        });
        financeiro.append(verTentativas, resultadoTentativas);
    }
    const visaoGeral = document.createElement("div");
    visaoGeral.className = "pedido-visao-geral";
    visaoGeral.append(itens, criarResumoValoresPedido(pedido));
    const secoesGerais = [visaoGeral];
    if (pedido.observacao) {
        const observacao = criarSecaoPedido("Observação");
        const texto = document.createElement("p");
        texto.textContent = pedido.observacao;
        observacao.append(texto);
        secoesGerais.push(observacao);
    }
    const secaoPosVenda = solicitacoesPosVenda.length ? criarSecaoPosVendaPedido(pedido, solicitacoesPosVenda) : null;
    if (devolucaoAposEnvio && pixReembolsado && pedido.tipoEnvio === "nacional") {
        secoesGerais.push(criarConferenciaEstoque(pedido));
    }
    const atendimento = solicitacoesPosVenda.find(item => item.status !== "encerrada");
    if (atendimento) secoesGerais.unshift(secaoPosVenda);
    else if (secaoPosVenda) secoesGerais.push(secaoPosVenda);

    const abas = criarAbasPedido([
        { id: "visao-geral", titulo: "Visão geral", conteudo: secoesGerais },
        { id: "pagamento", titulo: "Pagamento", conteudo: [financeiro] },
        { id: "envio", titulo: "Envio", conteudo: [criarRastreioPedido(pedido), entrega] },
        { id: "mensagens", titulo: "Mensagens", conteudo: [criarWhatsAppPedido(pedido, cliente, pixReembolsado)] },
        { id: "historico", titulo: "Histórico", conteudo: [criarHistoricoPedido(pedido)] }
    ], abaPedidoAtual, id => { abaPedidoAtual = id; });

    let atalho;
    if (atendimento?.status === "aberta") {
        atalho = criarBotao("Ver solicitação");
        atalho.addEventListener("click", () => {
            abas.selecionar("visao-geral");
            focarSecaoPedidoModal(secaoPosVenda);
        });
    } else if (formularioDevolucao && pagamento) {
        atalho = criarBotao("Registrar devolução");
        atalho.addEventListener("click", () => {
            abas.selecionar("pagamento");
            formularioDevolucao.open = true;
            focarSecaoPedidoModal(formularioDevolucao);
        });
    } else if (pedido.envioPausadoPorCancelamento) {
        atalho = criarBotao("Atender cancelamento");
        atalho.addEventListener("click", () => {
            abas.selecionar("visao-geral");
            focarSecaoPedidoModal(secaoPosVenda);
        });
    } else if (pedido.status === "pendente") {
        atalho = criarBotao("Ver pagamento");
        atalho.addEventListener("click", () => abas.selecionar("pagamento", true));
    } else if (pedido.status === "pago" && !pedido.pagamentoMercadoPagoIniciado) {
        atalho = criarBotao("Preparar envio");
        atalho.addEventListener("click", () => {
            abas.selecionar("envio");
            focarSecaoPedidoModal(pedidoConteudo.querySelector('[data-secao-pedido="rastreio"]'));
        });
    }
    if (atalho) total.append(atalho);
    const manterFoco = pedidoConteudo.contains(document.activeElement);
    pedidoConteudo.replaceChildren(resumo, abas.elemento);
    if (manterFoco) abas.selecionar(abaPedidoAtual, true);
}

async function carregarDetalhesPedidoNoModal(pedidoId, consulta) {
    setFeedback(pedidoFeedback, 'Carregando detalhes...');
    pedidoConteudo.setAttribute('aria-busy', 'true');

    try {
        const pedido = await apiFetch('/pedidos/' + pedidoId);
        if (consulta !== consultaPedidoAtual) return;
        // Cliente e pagamentos podem ser consultados ao mesmo tempo.
        const [cliente, pagamentos, solicitacoesPosVenda] = await Promise.all([
            apiFetch('/clientes/' + pedido.clienteId),
            apiFetch('/pagamentos/pedido/' + pedidoId),
            apiFetch('/pedidos/' + pedidoId + '/pos-venda')
        ]);
        if (consulta !== consultaPedidoAtual) return;
        renderizarDetalhesPedido(pedido, cliente, pagamentos, solicitacoesPosVenda);
        setFeedback(pedidoFeedback, '');
    } catch (erro) {
        if (consulta !== consultaPedidoAtual) return;
        setFeedback(pedidoFeedback, 'Não foi possível carregar os detalhes: ' + erro.message, 'error');
    } finally {
        if (consulta === consultaPedidoAtual) pedidoConteudo.setAttribute('aria-busy', 'false');
    }
}

function focarSecaoPedidoModal(secao) {
    if (!secao) return;

    secao.scrollIntoView({ block: "center" });
    const campo = secao.querySelector("[data-foco-rastreio]") || secao.querySelector("input, button, select, textarea");

    if (campo) {
        campo.focus();
    }
}

async function abrirModalPedido(pedidoId, opcoes = {}) {
    const consulta = ++consultaPedidoAtual;
    abaPedidoAtual = opcoes.foco === "devolucao" ? "pagamento" : opcoes.foco === "rastreio" ? "envio" : "visao-geral";
    pedidoTitulo.textContent = 'Pedido #' + pedidoId;
    pedidoConteudo.replaceChildren();
    travarScrollPagina();
    pedidoModal.showModal();
    pedidoFechar.focus();
    await carregarDetalhesPedidoNoModal(pedidoId, consulta);

    if (opcoes.foco === "rastreio" && consulta === consultaPedidoAtual) {
        focarSecaoPedidoModal(pedidoConteudo.querySelector('[data-secao-pedido="rastreio"]'));
    }
}

async function irParaPedido(pedidoId) {
    trocarView("pedidos");
    await carregarView();
    await abrirModalPedido(pedidoId);
}

pedidoFechar.addEventListener('click', () => pedidoModal.close());
pedidoModal.addEventListener('close', () => {
    // Ignora respostas que chegarem depois que o modal foi fechado.
    consultaPedidoAtual++;
    pedidoConteudo.replaceChildren();
    pedidoConteudo.setAttribute('aria-busy', 'false');
    liberarScrollPagina();
});

pixConfirmacaoCancelar.addEventListener("click", () => pixModal.close());
pixConfirmacaoForm.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    await registrarPagamentoPedido();
});
pixModal.addEventListener("cancel", (evento) => {
    if (pixConfirmacaoConfirmar.disabled) {
        evento.preventDefault();
    }
});
pixModal.addEventListener("close", () => {
    pixConfirmacaoPedido = null;
    pixConfirmacaoActions = null;
    pixConfirmacaoPedidoDetalheId = null;
    pixConfirmacaoDados.replaceChildren();
    pixConfirmacaoTransacao.value = "";
    pixConfirmacaoConfirmar.disabled = false;
    pixConfirmacaoCancelar.disabled = false;
    setFeedback(pixConfirmacaoFeedback, "");
    if (!pedidoModal.open) {
        liberarScrollPagina();
    }
});

function criarCelulaClientePedido(pedido) {
    const td = criarCelula("", "pedido-cliente-cell");
    const botao = criarBotao(pedido.cliente ? pedido.cliente.nome : "Cliente #" + pedido.clienteId);
    botao.classList.add("pedido-cliente-botao");
    botao.addEventListener("click", () => abrirClientePorId(pedido.clienteId));
    td.append(botao);

    return td;
}

function tempoEsperaPagamento(pedido, agora = Date.now()) {
    const minutos = Math.max(0, Math.floor((agora - new Date(pedido.criadoEm).getTime()) / 60000));
    if (!Number.isFinite(minutos)) return "Tempo de espera indisponível";
    if (minutos < 1) return "Aguardando pagamento há menos de 1 min";
    if (minutos < 60) return "Aguardando pagamento há " + minutos + " min";
    const horas = Math.floor(minutos / 60);
    return "Aguardando pagamento há " + (horas < 24 ? horas + " h" : Math.floor(horas / 24) + " d " + (horas % 24) + " h");
}

function obterProximaAcaoPedido(pedido) {
    if (pedido.devolucaoPixPendente) {
        return { texto: "Devolução do Pix pendente", detalhe: "Abra Pagamento para registrar a devolução.", status: "pendente", prioridade: "pix" };
    }
    if (pedido.posVendaPendente && pedido.tipoPosVenda) {
        const assunto = { cancelamento: "cancelamento", devolucao: "devolução", problema: "problema" }[pedido.tipoPosVenda] || "solicitação";
        const iniciou = pedido.statusPosVenda === "em_atendimento";
        const detalhe = (iniciou ? "Em atendimento" : "Nova solicitação") + (pedido.envioPausadoPorCancelamento ? " · Envio pausado" : "");
        return { texto: (iniciou ? "Ver " : "Atender ") + assunto, detalhe, status: "pendente", prioridade: "pix" };
    }
    if (pedido.envioPausadoPorCancelamento) {
        return { texto: "Envio pausado", detalhe: "Atenda ao pedido de cancelamento antes de postar.", status: "pendente", prioridade: "pix" };
    }
    if (pedido.posVendaPendente) {
        return { texto: "Atender solicitacao", detalhe: "Cliente solicitou cancelamento, devolucao ou relatou um problema.", status: "pendente", prioridade: "pix" };
    }
    if (pedido.pixManualReembolsado) {
        return { texto: "Pix devolvido", detalhe: "A devolução foi registrada na aba Pagamento.", status: "reembolsado", prioridade: "ok" };
    }
    if (pedido.status === "pendente") {
        if (pedido.pagamentoMercadoPagoIniciado) {
            return {
                texto: pedido.pagamentoMercadoPagoEmRevisao ? "Mercado Pago em revisao" : "Verificar Mercado Pago",
                detalhe: tempoEsperaPagamento(pedido) + ". Consulte o pagamento no Mercado Pago.",
                status: "pendente",
                prioridade: "pix"
            };
        }
        return {
            texto: "Confirmar Pix",
            detalhe: tempoEsperaPagamento(pedido) + ". Confira o recebimento na conta antes de confirmar.",
            status: "pendente",
            prioridade: "pix"
        };
    }

    if (pedido.status === "pago") {
        if (pedido.pagamentoMercadoPagoIniciado) {
            return {
                texto: "Pagamento de teste",
                detalhe: "Pagamento Mercado Pago de teste confirmado. Nao enviar mercadoria real.",
                status: "pago",
                prioridade: "ok"
            };
        }
        if (pedido.freteAmbiente === "local") {
            return { texto: tituloEnvioLocal(pedido), detalhe: "Combine o horário pelo WhatsApp.", status: "pago", prioridade: "envio" };
        }
        if (pedido.transportadora && pedido.codigoRastreio) {
            return {
                texto: "Marcar enviado",
                detalhe: "Rastreio salvo. Falta atualizar o status.",
                status: "pago",
                prioridade: "envio"
            };
        }

        return {
            texto: "Informar rastreio",
            detalhe: pedido.freteTransportadora
                ? "Entrega: " + pedido.freteTransportadora + (pedido.freteServico ? " / " + pedido.freteServico : "") + ". Falta salvar o código de rastreio."
                : "Pagamento confirmado. Falta transportadora e codigo.",
            status: "cotada",
            prioridade: "rastreio"
        };
    }

    if (pedido.status === "entregue") {
        return {
            texto: "Entrega confirmada",
            detalhe: "O cliente confirmou o recebimento.",
            status: "entregue",
            prioridade: "ok"
        };
    }

    if (pedido.status === "enviado") {
        return {
            texto: pedido.freteServicoId === "retirada" ? "Aguardar retirada" : "Acompanhar entrega",
            detalhe: pedido.freteAmbiente === "local" ? tituloEnvioLocal(pedido) : pedido.codigoRastreio ? pedido.codigoRastreio : "Pedido ja saiu para envio.",
            status: "enviado",
            prioridade: "ok"
        };
    }

    return {
        texto: "Encerrado",
        detalhe: "Pedido cancelado.",
        status: "cancelado",
        prioridade: "ok"
    };
}

function criarCelulaProximaAcaoPedido(pedido) {
    const proximaAcao = obterProximaAcaoPedido(pedido);
    const wrapper = document.createElement("div");
    wrapper.className = "pedido-proxima-acao";
    wrapper.title = proximaAcao.detalhe;

    const badge = criarStatusBadge(proximaAcao.status, proximaAcao.texto);

    wrapper.append(badge);
    if (pedido.posVendaPendente && pedido.tipoPosVenda && !pedido.devolucaoPixPendente) {
        const etapa = document.createElement("small");
        etapa.textContent = proximaAcao.detalhe;
        wrapper.append(etapa);
    }
    if (pedido.status === "pendente" && !pedido.posVendaPendente) {
        const espera = document.createElement("small");
        espera.textContent = tempoEsperaPagamento(pedido);
        wrapper.append(espera);
        if (pedido.pixPrazo?.vencido ?? (Date.now() - new Date(pedido.criadoEm).getTime() >= 86400000)) {
            wrapper.classList.add("pedido-pix-revisar");
            const aviso = document.createElement("strong");
            aviso.textContent = pedido.pixPrazo?.vencido ? "Prazo Pix encerrado" : "Revisar pagamento";
            wrapper.append(aviso);
        }
    }
    return criarCelulaComConteudo(wrapper);
}

function criarLinhaPedido(pedido) {
    const tr = document.createElement("tr");
    const proximaAcao = obterProximaAcaoPedido(pedido);
    const actions = document.createElement("div");
    actions.className = "actions";

    if (pedidoPrecisaAcao(pedido)) {
        tr.classList.add("pedido-linha-acao", "pedido-linha-" + proximaAcao.prioridade);
    }

    const detalhes = criarBotao("Detalhes", "small-button");
    detalhes.addEventListener("click", () => abrirModalPedido(pedido.id, pedido.devolucaoPixPendente ? { foco: "devolucao" } : {}));
    actions.append(detalhes);

    function adicionarAcao(texto, status, classe = "small-button") {
        const botao = criarBotao(texto, classe);
        botao.addEventListener("click", () => atualizarStatusPedido(pedido.id, status, actions, pedido.pagamentoMercadoPagoIniciado));
        actions.append(botao);
    }

    if (pedido.status === "pendente" && !pedido.pagamentoMercadoPagoIniciado) {
        const registrarPagamento = criarBotao("Confirmar Pix", "small-button");
        registrarPagamento.addEventListener("click", () => abrirModalConfirmacaoPix(pedido, actions));
        actions.append(registrarPagamento);
    }
    if (pedido.status === "pendente" && pedido.pagamentoMercadoPagoIniciado) {
        const verificarMp = criarBotao("Verificar MP", "small-button");
        verificarMp.addEventListener("click", () => consultarPagamentoMercadoPago(pedido.id, verificarMp));
        actions.append(verificarMp);
    }
    if (pedido.status === "pago" && !pedido.pagamentoMercadoPagoIniciado && !pedido.envioPausadoPorCancelamento) {
        if (pedido.freteAmbiente === "local") {
            actions.append(botaoEnvioLocal(pedido, actions));
        } else if (pedido.transportadora && pedido.codigoRastreio) {
            adicionarAcao("Enviar", "enviado");
        } else {
            const adicionarRastreio = criarBotao("Rastreio", "small-button");
            adicionarRastreio.addEventListener("click", () => abrirModalPedido(pedido.id, { foco: "rastreio" }));
            actions.append(adicionarRastreio);
        }
    }
    if (pedido.status === "pendente" && pedido.pagamentoMercadoPagoIniciado && !pedido.pagamentoMercadoPagoEmRevisao) {
        adicionarAcao("Cancelar no MP", "cancelado", "danger-button");
    } else if ((pedido.status === "pendente" || pedido.status === "pago") && !pedido.pagamentoMercadoPagoIniciado) {
        adicionarAcao("Cancelar", "cancelado", "danger-button");
    }

    const tdActions = document.createElement("td");
    tdActions.append(actions);

    const situacao = document.createElement("div");
    situacao.className = "pedido-status-lista";
    situacao.append(criarStatusBadge(pedido.status, pedido.status === "enviado" && pedido.freteAmbiente === "local" ? tituloEnvioLocal(pedido) : undefined));
    if (pedido.pixManualReembolsado) {
        situacao.append(criarStatusBadge("reembolsado", "Pix reembolsado"));
    }

    tr.append(
        criarCelula(pedido.id),
        criarCelulaClientePedido(pedido),
        criarCelula(formatarMoeda(pedido.total)),
        criarCelulaComConteudo(situacao),
        criarCelulaProximaAcaoPedido(pedido),
        criarCelula(formatarDataCurta(pedido.criadoEm), "pedido-data-cell"),
        tdActions
    );

    return tr;
}

async function carregarPedidos(paginaSolicitada) {
    const consulta = ++pedidoConsultaAtual;
    const parametros = new URLSearchParams({ limite: pedidoLimite.value });
    if (pedidoStatusFiltro.value) parametros.set("status", pedidoStatusFiltro.value);
    if (pedidoCicloFiltro.value && pedidoCicloFiltro.value !== "todos") parametros.set("ciclo", pedidoCicloFiltro.value);
    if (pedidoBuscaFiltro.value.trim()) parametros.set("busca", pedidoBuscaFiltro.value.trim());
    if (pedidoPrecisaAcaoFiltro.checked) parametros.set("precisaAcao", "true");
    if (pedidoAcaoFiltro.value) parametros.set("acao", pedidoAcaoFiltro.value);
    if (pedidoEsperaPixFiltro.value) parametros.set("esperaPixHoras", pedidoEsperaPixFiltro.value);
    const rota = pedidoClienteFiltro ? "/pedidos/cliente/" + pedidoClienteFiltro.id : "/pedidos";
    const assinatura = rota + "?" + parametros.toString();
    const pagina = assinatura !== pedidoFiltrosAtuais ? 1 : (paginaSolicitada ?? pedidoPaginaAtual);
    pedidoFiltrosAtuais = assinatura;
    parametros.set("pagina", String(pagina));
    pedidoPaginaAnterior.disabled = true;
    pedidoPaginaProxima.disabled = true;
    pedidoPaginaInfo.textContent = "Carregando pedidos...";
    pedidosTbody.setAttribute("aria-busy", "true");
    try {
        await carregarDadosFormularioPedido();
        if (consulta !== pedidoConsultaAtual) return;
        const resposta = await apiFetch(rota + "?" + parametros.toString());
        if (consulta !== pedidoConsultaAtual) return;
        const ultimaPagina = Math.max(1, resposta.totalPaginas);
        if (pagina > ultimaPagina) return await carregarPedidos(ultimaPagina);
        pedidoPaginaAtual = resposta.pagina;
        pedidoTotalPaginas = resposta.totalPaginas;
        const pedidos = resposta.dados;
        pedidosTbody.replaceChildren(
            ...(pedidos.length ? pedidos.map(criarLinhaPedido) : [criarLinhaVazia(7, "Nenhum pedido encontrado")])
        );
        atualizarContextoFiltroPedidos();
        atualizarResumoListaPedidos(resposta);
        const inicio = resposta.total ? (resposta.pagina - 1) * resposta.limite + 1 : 0;
        const fim = inicio ? inicio + pedidos.length - 1 : 0;
        pedidoPaginaInfo.textContent = resposta.total
            ? "Pagina " + resposta.pagina + " de " + resposta.totalPaginas + " | " + inicio + " a " + fim + " de " + resposta.total
            : "Nenhum pedido encontrado";
        pedidoPaginaAnterior.disabled = pedidoPaginaAtual <= 1;
        pedidoPaginaProxima.disabled = pedidoPaginaAtual >= pedidoTotalPaginas;
    } catch (erro) {
        if (consulta !== pedidoConsultaAtual) return;
        pedidosTbody.replaceChildren(criarLinhaVazia(7, "Nao foi possivel carregar os pedidos. Tente Buscar novamente."));
        pedidoListaResumo.textContent = "";
        pedidoPaginaInfo.textContent = "Falha ao carregar";
        setFeedback(appFeedback, erro.message, "error");
    } finally {
        if (consulta === pedidoConsultaAtual) pedidosTbody.removeAttribute("aria-busy");
    }
}

async function carregarDadosFormularioPedido(forcar = false) {
    if (pedidoFormDadosCarregados && !forcar) {
        return;
    }

    const [clientesResposta, produtosResposta] = await Promise.all([
        apiFetch("/clientes?limite=50"),
        apiFetch("/produtos?limite=50")
    ]);

    const clientes = obterListaPaginada(clientesResposta);
    const produtos = obterListaPaginada(produtosResposta);
    pedidoClientesDisponiveis = clientes;
    pedidoProdutosDisponiveis = produtos;

    preencherSelect(pedidoCliente, clientes, (cliente) => {
        const endereco = clienteTemEnderecoCompleto(cliente) ? "" : " - endereco incompleto";

        return "#" + cliente.id + " - " + cliente.nome + " - " + cliente.telefone + endereco;
    }, "Nenhum cliente cadastrado", "Selecione um cliente");

    preencherSelect(pedidoProduto, produtos, (produto) => {
        const tipo = produto.tipoEnvio === "internacional_direto" ? " - direto do Japao" : "";
        return "#" + produto.id + " - " + produto.nome + " - " +
            formatarMoeda(produto.preco) + " - estoque " + produto.estoque + tipo;
    }, "Nenhum produto cadastrado", "Selecione um produto");

    pedidoFormDadosCarregados = true;
    atualizarTipoEnvioPedidoPeloProduto();
}

function abrirModalConfirmacaoPix(pedido, actions = null, pedidoDetalheId = null) {
    if (actions?.dataset.atualizando === "true") return;

    pixConfirmacaoPedido = pedido;
    pixConfirmacaoActions = actions;
    pixConfirmacaoPedidoDetalheId = pedidoDetalheId;
    const nomeContato = obterNomeContatoPedido(pedido) || (pedido.cliente ? pedido.cliente.nome : "Cliente #" + pedido.clienteId);
    const telefoneContato = obterTelefoneContatoPedido(pedido) || "-";

    pixConfirmacaoDados.replaceChildren(
        criarItemConfirmacaoPix("Pedido", "#" + pedido.id),
        criarItemConfirmacaoPix("Cliente", nomeContato),
        criarItemConfirmacaoPix("Telefone", telefoneContato),
        criarItemConfirmacaoPix("Valor", formatarMoeda(pedido.total))
    );
    setFeedback(pixConfirmacaoFeedback, "");
    travarScrollPagina();
    pixModal.showModal();
    pixConfirmacaoTransacao.focus();
}

async function registrarPagamentoPedido() {
    const pedido = pixConfirmacaoPedido;
    const actions = pixConfirmacaoActions;
    const pedidoDetalheId = pixConfirmacaoPedidoDetalheId;

    if (!pedido || pixConfirmacaoConfirmar.disabled || actions?.dataset.atualizando === "true") return;

    const pixEndToEndId = pixConfirmacaoTransacao.value.trim();

    if (actions) {
        actions.dataset.atualizando = "true";
    }
    const botoes = actions ? actions.querySelectorAll("button, a") : [];
    botoes.forEach(botao => { botao.disabled = true; });
    pixConfirmacaoConfirmar.disabled = true;
    pixConfirmacaoCancelar.disabled = true;
    setFeedback(pixConfirmacaoFeedback, "Confirmando recebimento...");

    try {
        await apiFetch("/pagamentos", {
            method: "POST",
            body: JSON.stringify({
                pedidoId: pedido.id,
                metodo: "pix",
                pixEndToEndId
            })
        });

        pixModal.close();
        await recarregarTelaAposAlterarPedido();

        if (pedidoDetalheId && pedidoModal.open) {
            await carregarDetalhesPedidoNoModal(pedidoDetalheId, consultaPedidoAtual);
        }

        setFeedback(appFeedback, "Recebimento do Pix confirmado e pedido #" + pedido.id + " marcado como pago.", "success");
    } catch (erro) {
        setFeedback(pixConfirmacaoFeedback, erro.message, "error");
        if (actions) {
            actions.dataset.atualizando = "false";
        }
        botoes.forEach(botao => { botao.disabled = false; });
        pixConfirmacaoConfirmar.disabled = false;
        pixConfirmacaoCancelar.disabled = false;
    }
}

async function consultarPagamentoMercadoPago(pedidoId, botao) {
    if (botao.disabled) return;
    botao.disabled = true;
    setFeedback(appFeedback, "Consultando o Mercado Pago...");
    try {
        const resultado = await apiFetch("/mercado-pago/admin/pedidos/" + pedidoId + "/consultar", { method: "POST" });
        await recarregarTelaAposAlterarPedido();
        if (pedidoModal.open && pedidoTitulo.textContent === "Pedido #" + pedidoId) {
            await carregarDetalhesPedidoNoModal(pedidoId, consultaPedidoAtual);
        }
        setFeedback(appFeedback, "Pedido #" + pedidoId + ": " + resultado.mensagem, resultado.status === "pago" ? "success" : "");
    } catch (erro) {
        setFeedback(appFeedback, "Nao foi possivel verificar o pagamento: " + erro.message, "error");
        botao.disabled = false;
    }
}

async function atualizarStatusPedido(pedidoId, status, actions, pagamentoMercadoPagoIniciado = false, feedback = appFeedback) {
    if (actions.dataset.atualizando === "true") return;

    if (status === "cancelado") {
        const confirmou = window.confirm(pagamentoMercadoPagoIniciado
            ? "Cancelar a cobrança no Mercado Pago e o pedido #" + pedidoId + "? " +
              "Só será concluído se o Mercado Pago confirmar que não houve pagamento. O estoque voltará."
            : "Cancelar o pedido #" + pedidoId + "? Os itens voltarão ao estoque. " +
              "O pedido não poderá ser reaberto e nenhum estorno será realizado automaticamente.");
        if (!confirmou) return;
    }

    actions.dataset.atualizando = "true";
    const botoes = actions.querySelectorAll("button");
    botoes.forEach(botao => { botao.disabled = true; });
    setFeedback(feedback, "Atualizando pedido...");

    try {
        if (status === "cancelado" && pagamentoMercadoPagoIniciado) {
            await apiFetch("/mercado-pago/admin/pedidos/" + pedidoId + "/cancelar", { method: "POST" });
        } else {
            await apiFetch("/pedidos/" + pedidoId + "/status", {
                method: "PATCH",
                body: JSON.stringify({ status })
            });
        }
    } catch (erro) {
        setFeedback(feedback, "Não foi possível atualizar o pedido: " + erro.message, "error");
        actions.dataset.atualizando = "false";
        botoes.forEach(botao => { botao.disabled = false; });
        return;
    }

    try {
        await recarregarTelaAposAlterarPedido();
        setFeedback(appFeedback, "Pedido #" + pedidoId + " atualizado para " + status + ".", "success");
    } catch {
        // O status foi salvo: mantém as ações antigas bloqueadas até recarregar.
        setFeedback(appFeedback, "Status salvo, mas não foi possível recarregar a lista. Clique em Atualizar.", "error");
    }
    return true;
}

function criarLinhaPagamento(pagamento) {
    const tr = document.createElement("tr");
    const pedidoBotao = criarBotao("Pedido #" + pagamento.pedidoId);
    pedidoBotao.addEventListener("click", () => irParaPedido(pagamento.pedidoId));

    tr.append(
        criarCelula(pagamento.id),
        (() => {
            const td = criarCelula("");
            td.append(pedidoBotao);
            return td;
        })(),
        criarCelula(formatarMoeda(pagamento.valor)),
        criarCelula(pagamento.metodo),
        criarCelulaComConteudo(criarStatusBadge(pagamento.status)),
        criarCelula(new Date(pagamento.criadoEm).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }))
    );

    return tr;
}

function dataPagamentoBrasilia(valor) {
    const data = new Date(valor);
    if (Number.isNaN(data.getTime())) return "";
    const partes = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(data);
    const obter = tipo => partes.find(parte => parte.type === tipo).value;
    return obter("year") + "-" + obter("month") + "-" + obter("day");
}

async function aplicarPeriodoPagamentos(periodo) {
    const hoje = dataPagamentoBrasilia(new Date());
    pagamentoDataInicio.value = periodo === "mes" ? hoje.slice(0, 7) + "-01" : hoje;
    pagamentoDataFim.value = hoje;
    window.clearTimeout(pagamentoFiltroTimer);
    if (activeView === "pagamentos") await carregarPagamentos();
}

async function carregarPagamentos() {
    const consulta = ++pagamentoConsultaAtual;
    const busca = pagamentoBuscaFiltro.value.trim();
    const metodo = pagamentoMetodoFiltro.value;
    const status = pagamentoStatusFiltro.value;
    const inicio = pagamentoDataInicio.value;
    const fim = pagamentoDataFim.value;
    pagamentoResumoCards.replaceChildren();
    pagamentoListaResumo.textContent = "";
    if (inicio && fim && inicio > fim) {
        pagamentoPeriodoFeedback.textContent = "A data inicial deve ser anterior ou igual a data final.";
        pagamentosTbody.replaceChildren(criarLinhaVazia(6, "Corrija o periodo para consultar os pagamentos"));
        return;
    }
    pagamentoPeriodoFeedback.textContent = "Carregando recebimentos...";
    pagamentosTbody.replaceChildren(criarLinhaVazia(6, "Carregando..."));
    try {
        let pagamentos = await apiFetch("/pagamentos");
        if (consulta !== pagamentoConsultaAtual) return;
        if (busca) pagamentos = pagamentos.filter(pagamento => pagamentoConfereBuscaLocal(pagamento, busca));
        if (metodo) pagamentos = pagamentos.filter(pagamento => pagamento.metodo === metodo);
        if (status) pagamentos = pagamentos.filter(pagamento => pagamento.status === status);
        if (inicio || fim) {
            pagamentos = pagamentos.filter(pagamento => {
                const dia = dataPagamentoBrasilia(pagamento.criadoEm);
                return dia && (!inicio || dia >= inicio) && (!fim || dia <= fim);
            });
        }
        pagamentos.sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm) || b.id - a.id);
        pagamentosTbody.replaceChildren(
            ...(pagamentos.length ? pagamentos.map(criarLinhaPagamento) : [criarLinhaVazia(6, "Nenhum pagamento encontrado")])
        );
        atualizarResumoListaPagamentos(pagamentos);
        pagamentoPeriodoFeedback.textContent = "";
    } catch (erro) {
        if (consulta !== pagamentoConsultaAtual) return;
        pagamentoPeriodoFeedback.textContent = "Nao foi possivel carregar os recebimentos. Clique em Buscar para tentar novamente.";
        pagamentosTbody.replaceChildren(criarLinhaVazia(6, "Falha ao carregar pagamentos"));
    }
}

function criarCelulaContatoSolicitacao(solicitacao) {
    const td = criarCelula("");
    td.className = "solicitacao-contato-cell";

    if (solicitacao.contato) {
        const nome = document.createElement("p");
        nome.className = "cell-title";
        nome.textContent = solicitacao.contato.nome;
        const telefone = document.createElement("p");
        telefone.className = "muted-cell";
        telefone.textContent = solicitacao.contato.telefone;
        td.append(nome, telefone);

        const whatsapp = criarLinkWhatsApp(
            solicitacao.contato.telefone,
            montarMensagemWhatsAppSolicitacao(solicitacao)
        );

        if (whatsapp) {
            whatsapp.textContent = solicitacao.pedidoId ? "Enviar link do pedido" : solicitacao.valorCotado ? "Enviar cotação" : "WhatsApp";
            td.append(whatsapp);
        }
    } else {
        const origem = document.createElement("p");
        origem.textContent = solicitacao.clienteId ? "Cliente #" + solicitacao.clienteId : "Visitante";
        td.append(origem);
    }

    if (solicitacao.clienteId) {
        const abrirCliente = criarBotao("Abrir cliente");
        abrirCliente.addEventListener("click", () => abrirClientePorId(solicitacao.clienteId));
        td.append(abrirCliente);
    } else if (solicitacao.contato) {
        const criarCliente = criarBotao("Criar cliente");
        criarCliente.addEventListener("click", () => abrirModalClienteParaCadastro({
            solicitacaoId: solicitacao.id,
            nome: solicitacao.contato.nome,
            telefone: solicitacao.contato.telefone
        }));
        td.append(criarCliente);
    }

    return td;
}

function criarCelulaProdutoSolicitado(solicitacao) {
    const td = criarCelula("");
    td.className = "solicitacao-produto-cell";

    const tituloProduto = document.createElement("p");
    tituloProduto.className = "cell-title";
    tituloProduto.textContent = solicitacao.nomeProduto;
    td.append(tituloProduto);

    const detalhes = document.createElement("details");
    detalhes.className = "solicitacao-detalhes";
    const resumo = document.createElement("summary");
    const detalhesGrid = document.createElement("div");
    detalhesGrid.className = "solicitacao-detalhes-grid";
    resumo.textContent = "Detalhes da solicitação";
    const descricao = document.createElement("p");
    descricao.className = "solicitacao-info-box";
    descricao.textContent = solicitacao.descricao;
    detalhes.append(resumo, detalhesGrid);
    detalhesGrid.append(descricao);
    if (solicitacao.linkReferencia) {
        try {
            const url = new URL(solicitacao.linkReferencia);
            if (["http:", "https:"].includes(url.protocol)) {
                const link = document.createElement("a");
                link.href = url.href;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                link.textContent = "Abrir referência do produto";
                link.className = "solicitacao-info-box";
                detalhesGrid.append(link);
            }
        } catch { /* Referências antigas podem não ser URLs. */ }
    }
    const cotacaoAtual = document.createElement("p");
    cotacaoAtual.className = "solicitacao-info-box";
    if (solicitacao.valorCotado && solicitacao.produto?.tipoEnvio === "internacional_direto" && solicitacao.freteInternacionalCotado != null) {
        cotacaoAtual.textContent = "Cotacao atual: produto " + formatarMoeda(solicitacao.produto.preco) +
            " + frete " + formatarMoeda(solicitacao.freteInternacionalCotado) +
            " = " + formatarMoeda(solicitacao.valorCotado);
    } else {
        cotacaoAtual.textContent = solicitacao.valorCotado
            ? "Cotacao atual: " + formatarMoeda(solicitacao.valorCotado)
            : "Cotacao ainda nao informada.";
    }
    detalhesGrid.append(cotacaoAtual);

    if (solicitacao.produto) {
        const produtoVinculado = document.createElement("p");
        produtoVinculado.className = "solicitacao-info-box";
        const tipoProduto = solicitacao.produto.tipoEnvio === "internacional_direto"
            ? "direto do Japao"
            : "pronta entrega Brasil";
        produtoVinculado.textContent = "Produto cadastrado: #" + solicitacao.produto.id + " - " +
            solicitacao.produto.nome + " - " + tipoProduto + " - estoque " + solicitacao.produto.estoque;
        detalhesGrid.append(produtoVinculado);
    }

    if (solicitacao.pedidoId) {
        const pedidoVinculado = document.createElement("p");
        pedidoVinculado.className = "solicitacao-info-box";
        const abrirPedido = criarBotao("Pedido #" + solicitacao.pedidoId);
        abrirPedido.addEventListener("click", () => irParaPedido(solicitacao.pedidoId));
        pedidoVinculado.append("Pedido criado: ", abrirPedido);
        detalhesGrid.append(pedidoVinculado);
    }

    if (solicitacao.observacaoAdmin) {
        const observacao = document.createElement("p");
        observacao.className = "solicitacao-info-box";
        observacao.textContent = "Observacao interna: " + solicitacao.observacaoAdmin;
        detalhesGrid.append(observacao);
    }

    const proximoPasso = document.createElement("p");
    proximoPasso.className = "solicitacao-info-box muted-cell";
    proximoPasso.textContent = obterProximaAcaoSolicitacao(solicitacao);
    detalhesGrid.append(proximoPasso);

    const acoesSolicitacao = document.createElement("div");
    acoesSolicitacao.className = "actions";

    const copiarMensagem = criarBotao(solicitacao.pedidoId ? "Copiar link e mensagem do pedido" : solicitacao.valorCotado ? "Copiar cotação" : "Copiar mensagem");
    copiarMensagem.addEventListener("click", async () => {
        try {
            await copiarTexto(montarMensagemWhatsAppSolicitacao(solicitacao));
            setFeedback(appFeedback, "Mensagem da solicitacao copiada.", "success");
        } catch (erro) {
            setFeedback(appFeedback, "Nao foi possivel copiar a mensagem.", "error");
        }
    });
    acoesSolicitacao.append(copiarMensagem);

    if (solicitacao.valorCotado && !solicitacao.produtoId) {
        const criarProduto = criarBotao("Produto interno");
        criarProduto.addEventListener("click", () => preencherProdutoPorSolicitacao(solicitacao));
        acoesSolicitacao.append(criarProduto);
    }

    if (solicitacao.status === "aprovada" && !solicitacao.pedidoId) {
        const procurarPedido = criarBotao("Procurar pedido criado");
        procurarPedido.addEventListener("click", () => vincularPedidoEncontradoPorSolicitacao(solicitacao));
        acoesSolicitacao.append(procurarPedido);
    }

    if (solicitacaoPodePrepararPedido(solicitacao)) {
        const prepararPedido = criarBotao("Preparar pedido");
        prepararPedido.addEventListener("click", () => preencherPedidoPorSolicitacao(solicitacao));
        acoesSolicitacao.append(prepararPedido);
    }

    if (acoesSolicitacao.childElementCount > 0) {
        detalhes.append(acoesSolicitacao);
    }

    const previa = document.createElement("details");
    const previaTitulo = document.createElement("summary"); previaTitulo.textContent = "Ver mensagem para o cliente";
    const mensagemCliente = document.createElement("textarea"); mensagemCliente.readOnly = true; mensagemCliente.className = "solicitacao-mensagem";
    mensagemCliente.setAttribute("aria-label", "Mensagem para o cliente"); mensagemCliente.value = montarMensagemWhatsAppSolicitacao(solicitacao);
    previa.append(previaTitulo, mensagemCliente); detalhes.append(previa);
    // O atendimento continua no pedido. Nao oferecemos recotacao de uma venda ja gerada.
    if (solicitacao.pedidoId) { td.append(detalhes); return td; }
    const editorCotacao = document.createElement("details"); editorCotacao.className = "solicitacao-cotacao-editor"; editorCotacao.open = !solicitacao.valorCotado;
    const tituloCotacao = document.createElement("summary"); tituloCotacao.textContent = solicitacao.valorCotado ? "Editar cotação" : "Preparar cotação";
    editorCotacao.append(tituloCotacao);
    const form = document.createElement("form");
    form.className = "quote-form";
    const cotacaoInternacional = solicitacao.produto?.tipoEnvio === "internacional_direto";

    let valorInput;
    let valorProdutoResumo;

    if (cotacaoInternacional) {
        valorProdutoResumo = document.createElement("p");
        valorProdutoResumo.className = "solicitacao-info-box cotacao-total-box";
        valorProdutoResumo.textContent = "Produto: " + formatarMoeda(solicitacao.produto.preco);
    } else {
        const valorLabel = document.createElement("label");
        valorLabel.textContent = "Valor cotado";
        valorInput = document.createElement("input");
        valorInput.type = "number";
        valorInput.min = "0.01";
        valorInput.step = "0.01";
        valorInput.required = true;
        valorInput.value = solicitacao.valorCotado ?? "";
        valorLabel.append(valorInput);
        form.append(valorLabel);
    }

    const freteInternacionalLabel = document.createElement("label");
    freteInternacionalLabel.textContent = "Frete internacional";
    const freteInternacionalInput = document.createElement("input");
    freteInternacionalInput.type = "number";
    freteInternacionalInput.min = "0";
    freteInternacionalInput.step = "0.01";
    freteInternacionalInput.value = String(
        solicitacao.freteInternacionalCotado ??
        (solicitacao.valorCotado ? Math.max(Number(solicitacao.valorCotado) - Number(solicitacao.produto?.preco ?? 0), 0) : 0)
    );
    freteInternacionalLabel.append(freteInternacionalInput);

    const totalCotacao = document.createElement("p");
    totalCotacao.className = "solicitacao-info-box cotacao-total-box";

    function atualizarTotalCotacao() {
        if (!cotacaoInternacional) {
            return;
        }

        const valorProduto = Number(solicitacao.produto.preco);
        const frete = Number(freteInternacionalInput.value || 0);
        totalCotacao.textContent = "Total do Pix: " + formatarMoeda(valorProduto + (Number.isFinite(frete) ? frete : 0));
    }

    const ajudaCotacao = document.createElement("p");
    ajudaCotacao.className = "muted-cell";
    ajudaCotacao.textContent = cotacaoInternacional
        ? "Digite apenas o frete internacional. O sistema soma com o valor do produto. Taxas de importacao ficam por conta do cliente se forem cobradas."
        : "Use o valor combinado com o cliente para esta solicitacao.";

    const observacaoLabel = document.createElement("label");
    observacaoLabel.textContent = "Anotação interna (opcional)";
    const observacaoInput = document.createElement("textarea");
    observacaoInput.rows = 3;
    observacaoInput.value = solicitacao.observacaoAdmin ?? "";
    observacaoInput.placeholder = "Ex.: fornecedor consultado, custo ou pendência para conferir.";
    const ajudaObservacao = document.createElement("small"); ajudaObservacao.textContent = "Somente para a loja. Não aparece na mensagem ao cliente nem no pedido. Confira o texto em Ver mensagem para o cliente.";
    observacaoLabel.append(observacaoInput, ajudaObservacao);

    const salvarCotacao = criarBotao("Salvar cotacao");
    salvarCotacao.type = "submit";
    const mensagem = document.createElement("p");
    mensagem.className = "feedback";
    mensagem.setAttribute("role", "status");

    if (cotacaoInternacional) {
        freteInternacionalInput.addEventListener("input", atualizarTotalCotacao);
        atualizarTotalCotacao();
        form.append(valorProdutoResumo, freteInternacionalLabel, totalCotacao, ajudaCotacao, observacaoLabel, salvarCotacao, mensagem);
    } else {
        form.append(ajudaCotacao, observacaoLabel, salvarCotacao, mensagem);
    }
    form.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        const freteInternacionalCotado = cotacaoInternacional ? Number(freteInternacionalInput.value || 0) : undefined;
        const valorCotado = cotacaoInternacional
            ? Number((Number(solicitacao.produto.preco) + freteInternacionalCotado).toFixed(2))
            : Number(valorInput.value);
        const observacaoAdmin = observacaoInput.value.trim();

        if (!Number.isFinite(valorCotado) || valorCotado <= 0) {
            setFeedback(mensagem, "Informe um valor maior que zero.", "error");
            return;
        }

        if (cotacaoInternacional && (!Number.isFinite(freteInternacionalCotado) || freteInternacionalCotado < 0)) {
            setFeedback(mensagem, "Informe um frete internacional maior ou igual a zero.", "error");
            return;
        }

        salvarCotacao.disabled = true;
        setFeedback(mensagem, "Salvando cotacao...");

        try {
            await apiFetch("/solicitacoes/" + solicitacao.id + "/cotacao", {
                method: "PATCH",
                body: JSON.stringify({
                    valorCotado,
                    ...(cotacaoInternacional ? { freteInternacionalCotado } : {}),
                    observacaoAdmin: observacaoAdmin || undefined
                })
            });

            setFeedback(appFeedback, "Cotacao salva e solicitacao marcada como cotada.", "success");
            await carregarSolicitacoes();
        } catch (erro) {
            setFeedback(mensagem, erro.message, "error");
        } finally {
            salvarCotacao.disabled = false;
        }
    });
    editorCotacao.append(form); detalhes.append(editorCotacao);

    td.append(detalhes);
    return td;
}

function criarEtapaSolicitacao(rotulo, concluida) {
    const etapa = document.createElement("span");
    etapa.className = concluida ? "solicitacao-etapa concluida" : "solicitacao-etapa pendente";
    etapa.textContent = (concluida ? "OK: " : "Falta: ") + rotulo;
    return etapa;
}

function obterProximaAcaoSolicitacao(solicitacao) {
    if (solicitacao.pedidoId) {
        return "Concluido: solicitacao vinculada ao pedido #" + solicitacao.pedidoId + ".";
    }

    if (solicitacao.status === "aprovada") {
        return "Proxima acao: procurar o pedido criado e vincular nesta solicitacao.";
    }

    if (!solicitacao.valorCotado) {
        return "Proxima acao: salvar a cotacao.";
    }

    if (!solicitacao.clienteId && !solicitacao.produtoId) {
        return "Proxima acao: aguardar aprovacao do cliente; depois criar cliente e produto.";
    }

    if (!solicitacao.clienteId) {
        return "Proxima acao: criar ou vincular o cadastro do cliente.";
    }

    if (!solicitacao.produtoId) {
        return "Proxima acao: cadastrar ou vincular o produto interno.";
    }

    return "Proxima acao: preparar o pedido depois da confirmacao do cliente.";
}

function criarFluxoSolicitacao(solicitacao) {
    const fluxo = document.createElement("div");
    fluxo.className = "solicitacao-fluxo";
    fluxo.setAttribute("aria-label", "Etapas da solicitacao");

    fluxo.append(
        criarEtapaSolicitacao("Cotacao", Boolean(solicitacao.valorCotado)),
        criarEtapaSolicitacao("Cliente", Boolean(solicitacao.clienteId)),
        criarEtapaSolicitacao("Produto", Boolean(solicitacao.produtoId)),
        criarEtapaSolicitacao("Pedido", Boolean(solicitacao.pedidoId))
    );

    return fluxo;
}

function criarProximaAcaoSolicitacao(solicitacao) {
    const aviso = document.createElement("p");
    aviso.className = solicitacao.pedidoId
        ? "solicitacao-proxima-acao concluida"
        : "solicitacao-proxima-acao";
    aviso.textContent = obterProximaAcaoSolicitacao(solicitacao);
    return aviso;
}

function solicitacaoPodePrepararPedido(solicitacao) {
    return solicitacao.status !== "aprovada" &&
        Boolean(solicitacao.valorCotado) &&
        Boolean(solicitacao.clienteId) &&
        Boolean(solicitacao.produtoId) &&
        !solicitacao.pedidoId;
}

function criarAcoesRapidasSolicitacao(solicitacao) {
    const acoes = document.createElement("div");
    acoes.className = "solicitacao-acoes-rapidas";
    if (solicitacao.pedidoId) {
        const abrir = criarBotao("Abrir pedido #" + solicitacao.pedidoId);
        abrir.addEventListener("click", () => irParaPedido(solicitacao.pedidoId)); acoes.append(abrir);
    }

    if (solicitacaoPodePrepararPedido(solicitacao)) {
        const prepararPedido = criarBotao("Preparar pedido");
        prepararPedido.addEventListener("click", () => preencherPedidoPorSolicitacao(solicitacao));
        acoes.append(prepararPedido);
    }

    if (solicitacao.status === "aprovada" && !solicitacao.pedidoId) {
        const procurarPedido = criarBotao("Procurar pedido");
        procurarPedido.addEventListener("click", () => vincularPedidoEncontradoPorSolicitacao(solicitacao));
        acoes.append(procurarPedido);
    }

    return acoes;
}

function criarLinhaSolicitacao(solicitacao) {
    const tr = document.createElement("tr");
    const actions = document.createElement("div");
    actions.className = "actions";
    const produtoSolicitado = criarCelulaProdutoSolicitado(solicitacao);
    const acoesRapidas = criarAcoesRapidasSolicitacao(solicitacao);
    produtoSolicitado.prepend(
        criarFluxoSolicitacao(solicitacao),
        criarProximaAcaoSolicitacao(solicitacao),
        ...(acoesRapidas.childElementCount > 0 ? [acoesRapidas] : [])
    );

    if (solicitacao.pedidoId) {
        const concluida = document.createElement("p"); concluida.textContent = "Atendimento continua no pedido."; actions.append(concluida);
    } else {
        const statusSelect = criarSelectStatus(statusSolicitacoes, solicitacao.status);
        const salvar = criarBotao("Salvar");
        salvar.addEventListener("click", () => atualizarStatusSolicitacao(solicitacao.id, statusSelect.value));
        actions.append(statusSelect, salvar);
    }

    const tdActions = document.createElement("td");
    tdActions.append(actions);

    tr.append(
        criarCelula(solicitacao.id),
        criarCelulaContatoSolicitacao(solicitacao),
        produtoSolicitado,
        criarCelulaComConteudo(criarStatusBadge(solicitacao.status)),
        criarCelula(formatarDataCurta(solicitacao.criadoEm), "pedido-data-cell"),
        tdActions
    );

    return tr;
}

async function carregarSolicitacoes() {
    const status = solicitacaoStatusFiltro.value;
    const busca = solicitacaoBuscaFiltro.value.trim();
    const parametros = new URLSearchParams({ limite: "50" });

    if (busca) {
        parametros.set("busca", busca);
    }

    if (!solicitacaoClienteFiltro && status) {
        parametros.set("status", status);
    }

    const caminho = solicitacaoClienteFiltro
        ? "/solicitacoes/cliente/" + solicitacaoClienteFiltro.id + "?" + parametros.toString()
        : "/solicitacoes?" + parametros.toString();

    const resposta = await apiFetch(caminho);
    let solicitacoes = obterListaPaginada(resposta);

    if (solicitacaoClienteFiltro && status) {
        solicitacoes = solicitacoes.filter((solicitacao) => solicitacao.status === status);
    }

    if (busca) {
        solicitacoes = solicitacoes.filter((solicitacao) => solicitacaoConfereBuscaLocal(solicitacao, busca));
    }

    solicitacoesTbody.replaceChildren(
        ...(solicitacoes.length > 0 ? solicitacoes.map(criarLinhaSolicitacao) : [criarLinhaVazia(6, "Nenhuma solicitacao encontrada")])
    );

    atualizarContextoFiltroSolicitacoes();
    atualizarResumoListaSolicitacoes(solicitacoes);
}

async function atualizarStatusSolicitacao(solicitacaoId, status) {
    await apiFetch(`/solicitacoes/${solicitacaoId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
            status
        })
    });

    setFeedback(appFeedback, "Status da solicitacao atualizado", "success");
    await carregarSolicitacoes();
}

loginForm.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (loginSubmit.disabled) return;
    loginSubmit.disabled = true;
    setFeedback(loginFeedback, "");

    try {
        const resultado = await apiFetch("/auth/sessao", {
            method: "POST",
            body: JSON.stringify({
                email: loginEmail.value,
                senha: loginSenha.value
            })
        });

        adminLogado = resultado.admin;
        loginForm.reset();
        await mostrarApp();
    } catch (erro) {
        if (erro.status === 429 && erro.esperaSegundos > 0) {
            aguardarLiberacaoLogin(erro.esperaSegundos);
            return;
        }
        setFeedback(loginFeedback, erro.message, "error");
    }
    loginSubmit.disabled = false;
});

senhaForm.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    setFeedback(senhaFeedback, "");

    if (novaSenha.value.length < 10) {
        setFeedback(senhaFeedback, "Nova senha deve ter pelo menos 10 caracteres", "error");
        return;
    }

    if (novaSenha.value !== confirmarSenha.value) {
        setFeedback(senhaFeedback, "Confirmacao da senha nao confere", "error");
        return;
    }

    try {
        await apiFetch("/auth/senha", {
            method: "PATCH",
            body: JSON.stringify({
                senhaAtual: senhaAtual.value,
                novaSenha: novaSenha.value,
                confirmacaoSenha: confirmarSenha.value
            })
        });

        senhaForm.reset();
        mostrarLogin();
        setFeedback(loginFeedback, "Senha alterada. Entre novamente.", "success");
    } catch (erro) {
        setFeedback(senhaFeedback, erro.message, "error");
    }
});

function lerDadosProduto(form) {
    const campos = form.elements;
    const nome = campos.nome.value.trim();
    if (!nome) {
        campos.nome.focus();
        throw new Error("Informe o nome do produto.");
    }

    const dados = {
        nome,
        categoria: campos.categoria.value || null,
        marca: campos.marca.value.trim() || null,
        conteudo: campos.conteudo.value.trim() || null,
        validade: campos.validade.value || null,
        descricao: campos.descricao.value.trim() || null,
        precoCusto: campos.precoCusto.value === "" ? null : campos.precoCusto.valueAsNumber,
        pesoKg: campos.pesoGramas.value === "" ? null : campos.pesoGramas.valueAsNumber / 1000,
        preco: campos.preco.valueAsNumber,
        estoque: campos.estoque.valueAsNumber,
        publicadoNaLoja: campos.publicadoNaLoja.checked,
        tipoEnvio: campos.tipoEnvio.value
    };
    for (const campo of camposDimensoesProduto) {
        const medida = campos[campo];
        dados[campo] = medida.value === "" ? null : medida.valueAsNumber;
    }
    return dados;
}

produtoForm.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (produtoSubmit.disabled) return;
    const solicitacaoOrigem = produtoOrigemSolicitacao;
    let produto;
    produtoSubmit.disabled = true;
    desabilitarFotosProduto(fotosCadastroProduto, true);
    setFeedback(produtoFormFeedback, "Cadastrando produto…");

    try {
        const dados = lerDadosProduto(produtoForm);
        const fotos = await prepararAlteracoesFotosProduto(fotosCadastroProduto);
        produto = await apiFetch("/produtos", {
            method: "POST",
            body: JSON.stringify(dados)
        });
        produtoForm.reset();
        limparOrigemProdutoSolicitacao();
        invalidarDadosFormularioPedido();

        if (solicitacaoOrigem) {
            await apiFetch("/solicitacoes/" + solicitacaoOrigem.id + "/produto", {
                method: "PATCH",
                body: JSON.stringify({
                    produtoId: produto.id
                })
            });
        }

        await salvarFotosProduto(produto.id, fotos);

        if (solicitacaoOrigem) {
            setFeedback(produtoFormFeedback, "");
            trocarView("solicitacoes");
            await carregarView();
            setFeedback(appFeedback, "Produto interno cadastrado. Depois da confirmacao do cliente, prepare o pedido.", "success");
            return;
        }

        await carregarProdutos();
        setFeedback(produtoFormFeedback, "Produto cadastrado.", "success");
    } catch (erro) {
        if (erro.sessaoEncerrada) return;
        const mensagem = produto ? `Produto #${produto.id} cadastrado. ${erro.message}` : erro.message;
        setFeedback(produtoFormFeedback, mensagem, "error");
        if (produto && activeView === "produtos") await carregarProdutos().catch(() => {});
    } finally {
        produtoSubmit.disabled = false;
        desabilitarFotosProduto(fotosCadastroProduto, false);
    }
});

produtoFiltrosForm.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    if (activeView === "produtos") {
        await carregarProdutos();
    }
});

produtoFiltrosLimpar.addEventListener("click", async () => {
    produtoFiltrosForm.reset();

    if (activeView === "produtos") {
        await carregarProdutos(1);
    }
});

produtoCategoriaFiltro.addEventListener("change", async () => {
    if (activeView === "produtos") await carregarProdutos();
});
produtoNomeFiltro.addEventListener("input", agendarBuscaProdutos);
produtoMarcaFiltro.addEventListener("input", agendarBuscaProdutos);
produtoPublicadoFiltro.addEventListener("change", async () => {
    if (activeView === "produtos") {
        await carregarProdutos();
    }
});
produtoTipoEnvioFiltro.addEventListener("change", async () => {
    if (activeView === "produtos") {
        await carregarProdutos();
    }
});
produtoMedidasIncompletasFiltro.addEventListener("change", agendarBuscaProdutos);
produtoEstoqueBaixoFiltro.addEventListener("change", async () => {
    if (activeView === "produtos") {
        await carregarProdutos();
    }
});
produtoPaginaAnterior.addEventListener("click", () => {
    if (!produtoPaginaAnterior.disabled) void carregarProdutos(produtoPaginaAtual - 1);
});
produtoPaginaProxima.addEventListener("click", () => {
    if (!produtoPaginaProxima.disabled) void carregarProdutos(produtoPaginaAtual + 1);
});

clienteFiltrosForm.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    if (activeView === "clientes") {
        await carregarClientes();
    }
});

clienteFiltrosLimpar.addEventListener("click", async () => {
    clienteFiltrosForm.reset();
    window.clearTimeout(clienteFiltroTimer);

    if (activeView === "clientes") {
        await carregarClientes();
    }
});
clienteNomeFiltro.addEventListener("input", agendarBuscaClientes);
clienteTelefoneFiltro.addEventListener("input", agendarBuscaClientes);
clienteEnderecoIncompletoFiltro.addEventListener("change", async () => {
    if (activeView === "clientes") {
        await carregarClientes();
    }
});

produtoEditCancelar.addEventListener("click", fecharModalProduto);

produtoModal.addEventListener("cancel", (evento) => {
    evento.preventDefault();
    if (!produtoEditSubmit.disabled) fecharModalProduto();
});

produtoEditForm.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (produtoEditSubmit.disabled) return;

    const id = Number(produtoEditId.value);
    let dadosSalvos = false;
    produtoEditSubmit.disabled = true;
    produtoEditCancelar.disabled = true;
    desabilitarFotosProduto(fotosEdicaoProduto, true);
    setFeedback(produtoEditFeedback, "Salvando alterações…");

    try {
        const dados = lerDadosProduto(produtoEditForm);
        const fotos = await prepararAlteracoesFotosProduto(fotosEdicaoProduto);
        await apiFetch(`/produtos/${id}`, {
            method: "PATCH",
            body: JSON.stringify(dados)
        });
        dadosSalvos = true;
        invalidarDadosFormularioPedido();
        await salvarFotosProduto(id, fotos, true);
        await carregarProdutos();
        fecharModalProduto();
        setFeedback(appFeedback, "Produto atualizado", "success");
    } catch (erro) {
        if (erro.sessaoEncerrada) return;
        const mensagem = dadosSalvos ? `Dados do produto salvos. ${erro.message}` : erro.message;
        setFeedback(produtoEditFeedback, mensagem, "error");
        if (dadosSalvos && activeView === "produtos") await carregarProdutos().catch(() => {});
    } finally {
        produtoEditSubmit.disabled = false;
        produtoEditCancelar.disabled = false;
        desabilitarFotosProduto(fotosEdicaoProduto, false);
    }
});

clienteEditCancelar.addEventListener("click", fecharModalCliente);

clienteEditNome.addEventListener("input", atualizarLinkWhatsAppCliente);
clienteEditTelefone.addEventListener("input", atualizarLinkWhatsAppCliente);
clienteEditCep.addEventListener("input", buscarEnderecoClientePorCep);
clienteEditCep.addEventListener("change", buscarEnderecoClientePorCep);
clienteEditCepBuscar.addEventListener("click", () => buscarEnderecoClientePorCep({ forcar: true }));
function assinaturaFretePedido() {
    return JSON.stringify([pedidoCliente.value, pedidoProduto.value, pedidoQuantidade.value]);
}
function pedidoUsaEnvioInternacional() {
    return pedidoTipoEnvio.value === "internacional_direto";
}

function calcularSubtotalPedidoAtual() {
    const produto = pedidoProdutosDisponiveis.find((item) => item.id === Number(pedidoProduto.value));
    const quantidade = Number(pedidoQuantidade.value);

    if (!produto || !Number.isInteger(quantidade) || quantidade <= 0) {
        return undefined;
    }

    return Number((Number(produto.preco) * quantidade).toFixed(2));
}

function atualizarResumoPedidoInternacional() {
    const subtotal = calcularSubtotalPedidoAtual();
    const frete = Number(pedidoFreteInternacional.value || 0);

    if (subtotal === undefined || !Number.isFinite(frete) || frete < 0) {
        pedidoFreteFeedback.textContent = "Informe produto, quantidade e frete internacional.";
        return;
    }

    pedidoFreteFeedback.textContent = "Produtos " + formatarMoeda(subtotal) +
        " + frete internacional " + formatarMoeda(frete) +
        " = " + formatarMoeda(subtotal + frete) +
        ". Taxas de importacao ficam por conta do cliente se forem cobradas.";
}

function obterFreteManualPedido() {
    const valor = pedidoFreteManual.value.trim();

    if (valor === "") {
        return undefined;
    }

    return Number(valor.replace(",", "."));
}

function atualizarResumoFreteManualPedido() {
    if (pedidoUsaEnvioInternacional()) {
        return;
    }

    const subtotal = calcularSubtotalPedidoAtual();
    const freteManual = obterFreteManualPedido();

    if (freteManual === undefined) {
        return;
    }

    pedidoFreteSelect.value = "";

    if (subtotal === undefined || !Number.isFinite(freteManual) || freteManual < 0) {
        pedidoFreteFeedback.textContent = "Informe produto, quantidade e um frete manual valido.";
        return;
    }

    pedidoFreteFeedback.textContent = "Produtos " + formatarMoeda(subtotal) +
        " + frete combinado " + formatarMoeda(freteManual) +
        " = " + formatarMoeda(subtotal + freteManual) + ".";
}

function atualizarTipoEnvioPedidoPeloProduto() {
    const produto = pedidoProdutosDisponiveis.find((item) => item.id === Number(pedidoProduto.value));

    if (produto) {
        pedidoTipoEnvio.value = produto.tipoEnvio === "internacional_direto" ? "internacional_direto" : "nacional";
    }

    atualizarTipoEnvioPedido();
}
function invalidarFretePedido() {
    pedidoFreteConsulta++;
    pedidoFreteOpcoes = [];
    pedidoFreteAssinatura = "";
    pedidoFreteSelect.replaceChildren(new Option("Clique em Calcular frete", ""));
    pedidoFreteSelect.disabled = true;
    pedidoCalcularFrete.disabled = pedidoUsaEnvioInternacional();
    if (!pedidoUsaEnvioInternacional()) {
        pedidoFreteManual.value = "";
    }

    if (pedidoUsaEnvioInternacional()) {
        atualizarResumoPedidoInternacional();
    } else {
        pedidoFreteFeedback.textContent = "Calcule o frete automatico ou digite o frete manual combinado.";
    }
}
function atualizarTipoEnvioPedido() {
    const internacional = pedidoUsaEnvioInternacional();
    pedidoTaxasImportacaoGrupo.classList.toggle("hidden", !internacional);
    pedidoFreteInternacionalGrupo.classList.toggle("hidden", !internacional);
    pedidoFreteManualGrupo.classList.toggle("hidden", internacional);

    if (!internacional) {
        pedidoClienteCienteTaxas.checked = false;
        pedidoFreteInternacional.value = "0";
    } else {
        pedidoFreteManual.value = "";
    }

    invalidarFretePedido();
}
for (const campo of [pedidoCliente, pedidoQuantidade]) campo.addEventListener("input", invalidarFretePedido);
pedidoFreteInternacional.addEventListener("input", atualizarResumoPedidoInternacional);
pedidoFreteManual.addEventListener("input", atualizarResumoFreteManualPedido);
pedidoProduto.addEventListener("change", atualizarTipoEnvioPedidoPeloProduto);
pedidoTipoEnvio.addEventListener("change", atualizarTipoEnvioPedido);
pedidoForm.addEventListener("reset", () => setTimeout(atualizarTipoEnvioPedido, 0));
pedidoFreteSelect.addEventListener("change", () => {
    const f = pedidoFreteOpcoes.find(f => f.token === pedidoFreteSelect.value);
    if (f) {
        pedidoFreteManual.value = "";
    }
    pedidoFreteFeedback.textContent = f ? "Produtos " + formatarMoeda(pedidoFreteSubtotal) + " + frete " + formatarMoeda(f.valor) + " = " + formatarMoeda(pedidoFreteSubtotal + f.valor) + (f.ambiente === "sandbox" ? " (SIMULACAO)" : "") : "Selecione uma entrega.";
});
pedidoCalcularFrete.addEventListener("click", async () => {
    if (pedidoUsaEnvioInternacional()) {
        setFeedback(pedidoFreteFeedback, "Envio internacional direto nao usa frete nacional automatico.", "error");
        return;
    }

    invalidarFretePedido();
    const consulta = pedidoFreteConsulta;
    const assinatura = assinaturaFretePedido();
    const clienteId = Number(pedidoCliente.value), produtoId = Number(pedidoProduto.value), quantidade = Number(pedidoQuantidade.value);
    if (!clienteId || !produtoId || !Number.isInteger(quantidade) || quantidade <= 0) {
        setFeedback(pedidoFreteFeedback, "Selecione cliente, produto e quantidade validos.", "error"); return;
    }
    pedidoCalcularFrete.disabled = true;
    setFeedback(pedidoFreteFeedback, "Consultando frete...");
    try {
        const cliente = await apiFetch("/clientes/" + clienteId);
        if (consulta !== pedidoFreteConsulta || assinatura !== assinaturaFretePedido()) return;
        const resposta = await apiFetch("/fretes/cotacao", {method:"POST",body:JSON.stringify({cep:cliente.cep,itens:[{produtoId,quantidade}]})});
        if (consulta !== pedidoFreteConsulta || assinatura !== assinaturaFretePedido()) return;
        pedidoFreteOpcoes = resposta.opcoes;
        pedidoFreteSubtotal = resposta.subtotalProdutos;
        pedidoFreteAssinatura = assinatura;
        pedidoFreteSelect.replaceChildren(new Option("Selecione a entrega", ""), ...resposta.opcoes.map(f => new Option(f.transportadora + " / " + f.servico + " - " + formatarMoeda(f.valor) + (f.ambiente === "local" ? " - horário combinado" : " - " + f.prazoDias + " dias uteis apos postagem") + (f.ambiente === "sandbox" ? " (SIMULACAO)" : ""), f.token)));
        pedidoFreteSelect.disabled = false;
        setFeedback(pedidoFreteFeedback, "Escolha uma opcao. Cotacao valida por 15 minutos.");
    } catch (erro) {
        if (consulta === pedidoFreteConsulta) {
            pedidoFreteSelect.replaceChildren(new Option("Frete automatico indisponivel", ""));
            pedidoFreteSelect.disabled = true;
            setFeedback(pedidoFreteFeedback, erro.message + " Digite o frete manual combinado para criar o pedido.", "error");
            pedidoFreteManual.focus();
        }
    } finally {
        if (consulta === pedidoFreteConsulta) pedidoCalcularFrete.disabled = false;
    }
});

pedidoForm.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const clienteId = Number(pedidoCliente.value);
    const produtoId = Number(pedidoProduto.value);
    const quantidade = Number(pedidoQuantidade.value);
    const solicitacaoOrigemId = pedidoOrigemSolicitacaoId;
    const tipoEnvio = pedidoTipoEnvio.value === "internacional_direto" ? "internacional_direto" : "nacional";
    const envioInternacional = tipoEnvio === "internacional_direto";
    const freteInternacionalValor = Number(pedidoFreteInternacional.value || 0);
    const freteManualValor = obterFreteManualPedido();
    const frete = pedidoFreteOpcoes.find(f => f.token === pedidoFreteSelect.value);
    const usaFreteManual = !envioInternacional && freteManualValor !== undefined;
    if (!envioInternacional && !usaFreteManual && (!frete || frete.expiraEm <= Date.now() || pedidoFreteAssinatura !== assinaturaFretePedido())) {
        setFeedback(appFeedback, "Calcule e selecione um frete valido ou informe um frete manual combinado.", "error"); return;
    }

    if (usaFreteManual && (!Number.isFinite(freteManualValor) || freteManualValor < 0)) {
        setFeedback(appFeedback, "Informe um frete manual maior ou igual a zero.", "error");
        return;
    }

    if (envioInternacional && !pedidoClienteCienteTaxas.checked) {
        setFeedback(appFeedback, "Confirme que o cliente esta ciente das taxas de importacao.", "error");
        return;
    }

    if (envioInternacional && (!Number.isFinite(freteInternacionalValor) || freteInternacionalValor < 0)) {
        setFeedback(appFeedback, "Informe um frete internacional maior ou igual a zero.", "error");
        return;
    }

    if (!Number.isInteger(clienteId) || clienteId <= 0 || !Number.isInteger(produtoId) || produtoId <= 0) {
        setFeedback(appFeedback, "Selecione cliente e produto", "error");
        return;
    }

    const clienteSelecionado = pedidoClientesDisponiveis.find((cliente) => cliente.id === clienteId);

    if (clienteSelecionado && !clienteTemEnderecoCompleto(clienteSelecionado)) {
        setFeedback(appFeedback, "Complete o endereco do cliente antes de criar o pedido.", "error");
        abrirModalCliente(clienteSelecionado);
        return;
    }

    if (!Number.isInteger(quantidade) || quantidade <= 0) {
        setFeedback(appFeedback, "Quantidade deve ser maior que zero", "error");
        return;
    }

    if (pedidoForm.dataset.enviando === "true") {
        return;
    }

    pedidoForm.dataset.enviando = "true";

    try {
        const pedido = await apiFetch("/pedidos", {
            method: "POST",
            body: JSON.stringify({
                clienteId,
                tipoEnvio,
                clienteCienteTaxasImportacao: envioInternacional && pedidoClienteCienteTaxas.checked,
                ...(envioInternacional
                    ? { freteInternacionalValor }
                    : usaFreteManual ? { freteManualValor } : { freteToken: frete.token }),
                observacao: obterValorOpcionalDoInput(pedidoObservacao),
                itens: [
                    {
                        produtoId,
                        quantidade
                    }
                ]
            })
        });

        let solicitacaoAtualizada = false;
        let erroVinculoSolicitacao = "";

        if (solicitacaoOrigemId !== null) {
            try {
                await apiFetch(`/solicitacoes/${solicitacaoOrigemId}/pedido`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        pedidoId: pedido.id
                    })
                });
                solicitacaoAtualizada = true;
            } catch (erro) {
                erroVinculoSolicitacao = erro.message;
                solicitacaoAtualizada = false;

                try {
                    await apiFetch(`/solicitacoes/${solicitacaoOrigemId}/status`, {
                        method: "PATCH",
                        body: JSON.stringify({
                            status: "aprovada"
                        })
                    });
                } catch { /* Se falhar, o pedido ja foi criado e o admin sera avisado abaixo. */ }
            }
        }

        pedidoForm.reset();
        pedidoQuantidade.value = "1";
        limparOrigemPedidoSolicitacao();
        invalidarDadosFormularioPedido();
        await carregarPedidos();
        setFeedback(
            appFeedback,
            solicitacaoOrigemId !== null && solicitacaoAtualizada
                ? "Pedido #" + pedido.id + " criado e vinculado a solicitacao."
                : solicitacaoOrigemId !== null
                    ? "Pedido #" + pedido.id + " criado, mas nao consegui vincular a solicitacao. " +
                        (erroVinculoSolicitacao ? "Motivo: " + erroVinculoSolicitacao + ". " : "") +
                        "Use Procurar pedido criado na solicitacao."
                : "Pedido #" + pedido.id + " criado.",
            solicitacaoOrigemId !== null && !solicitacaoAtualizada ? "error" : "success"
        );
        await abrirModalPedido(pedido.id);
    } catch (erro) {
        const mensagem = erro.message.includes("endereco do cliente")
            ? erro.message + ". Abra o cliente selecionado e preencha CEP, rua, numero, bairro, cidade e estado."
            : erro.message;

        setFeedback(appFeedback, "Nao foi possivel criar o pedido: " + mensagem, "error");
    } finally {
        pedidoForm.dataset.enviando = "false";
    }
});

pedidoPaginaAnterior.addEventListener("click", () => {
    if (!pedidoPaginaAnterior.disabled) void carregarPedidos(pedidoPaginaAtual - 1);
});
pedidoPaginaProxima.addEventListener("click", () => {
    if (!pedidoPaginaProxima.disabled) void carregarPedidos(pedidoPaginaAtual + 1);
});
pedidoLimite.addEventListener("change", () => { void carregarPedidos(1); });

pedidoFiltrosForm.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    if (activeView === "pedidos") {
        await carregarPedidos();
    }
});

pedidoFiltrosLimpar.addEventListener("click", async () => {
    pedidoPaginaAtual = 1;
    pedidoFiltrosForm.reset();
    pedidoClienteFiltro = null;
    window.clearTimeout(pedidoFiltroTimer);

    if (activeView === "pedidos") {
        await carregarPedidos();
    }
});

pedidoBuscaFiltro.addEventListener("input", agendarBuscaPedidos);

pedidoStatusFiltro.addEventListener("change", async () => {
    if (pedidoStatusFiltro.value !== "pendente") pedidoEsperaPixFiltro.value = "";
    if (pedidoStatusFiltro.value) {
        pedidoCicloFiltro.value = "todos";
        pedidoPrecisaAcaoFiltro.checked = false;
        pedidoAcaoFiltro.value = "";
    }

    if (activeView === "pedidos") {
        await carregarPedidos();
    }
});

pedidoCicloFiltro.addEventListener("change", async () => {
    if (pedidoCicloFiltro.value === "finalizados") {
        pedidoEsperaPixFiltro.value = "";
        pedidoAcaoFiltro.value = "";
        pedidoPrecisaAcaoFiltro.checked = false;
    }
    if (pedidoCicloFiltro.value !== "todos") {
        pedidoStatusFiltro.value = "";
    }

    if (activeView === "pedidos") {
        await carregarPedidos();
    }
});

pedidoPrecisaAcaoFiltro.addEventListener("change", async () => {
    if (pedidoPrecisaAcaoFiltro.checked) {
        pedidoStatusFiltro.value = "";
        pedidoCicloFiltro.value = "todos";
    } else {
        pedidoAcaoFiltro.value = "";
    }

    if (activeView === "pedidos") {
        await carregarPedidos();
    }
});

pedidoAcaoFiltro.addEventListener("change", async () => {
    if (pedidoAcaoFiltro.value !== "pix") pedidoEsperaPixFiltro.value = "";
    if (pedidoAcaoFiltro.value) {
        pedidoPrecisaAcaoFiltro.checked = true;
        pedidoStatusFiltro.value = "";
        if (pedidoAcaoFiltro.value === "pos_venda") pedidoCicloFiltro.value = "todos";
    }

    if (activeView === "pedidos") {
        await carregarPedidos();
    }
});

pedidoEsperaPixFiltro.addEventListener("change", async () => {
    if (pedidoEsperaPixFiltro.value) {
        pedidoCicloFiltro.value = "ativos";
        pedidoStatusFiltro.value = "pendente";
        pedidoAcaoFiltro.value = "pix";
        pedidoPrecisaAcaoFiltro.checked = true;
    }
    if (activeView === "pedidos") await carregarPedidos();
});

pedidoCliente.addEventListener("change", limparOrigemPedidoSolicitacao);
pedidoProduto.addEventListener("change", limparOrigemPedidoSolicitacao);

pagamentoFiltrosForm.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    if (activeView === "pagamentos") {
        await carregarPagamentos();
    }
});

pagamentoFiltrosLimpar.addEventListener("click", async () => {
    pagamentoFiltrosForm.reset();
    window.clearTimeout(pagamentoFiltroTimer);

    if (activeView === "pagamentos") {
        await carregarPagamentos();
    }
});

pagamentoBuscaFiltro.addEventListener("input", () => {
    window.clearTimeout(pagamentoFiltroTimer);
    pagamentoFiltroTimer = window.setTimeout(() => {
        if (activeView === "pagamentos") {
            void carregarPagamentos();
        }
    }, 300);
});

pagamentoMetodoFiltro.addEventListener("change", async () => {
    if (activeView === "pagamentos") {
        await carregarPagamentos();
    }
});

pagamentoPeriodoHoje.addEventListener("click", () => aplicarPeriodoPagamentos("hoje"));
pagamentoPeriodoMes.addEventListener("click", () => aplicarPeriodoPagamentos("mes"));
for (const campo of [pagamentoDataInicio, pagamentoDataFim]) {
    campo.addEventListener("change", async () => {
        if (activeView === "pagamentos") await carregarPagamentos();
    });
}

pagamentoStatusFiltro.addEventListener("change", async () => {
    if (activeView === "pagamentos") {
        await carregarPagamentos();
    }
});

solicitacaoStatusFiltro.addEventListener("change", async () => {
    if (activeView === "solicitacoes") {
        await carregarSolicitacoes();
    }
});

solicitacaoBuscaFiltro.addEventListener("input", agendarBuscaSolicitacoes);

solicitacaoFiltrosLimpar.addEventListener("click", async () => {
    solicitacaoClienteFiltro = null;
    solicitacaoBuscaFiltro.value = "";
    solicitacaoStatusFiltro.value = "";
    window.clearTimeout(solicitacaoFiltroTimer);

    if (activeView === "solicitacoes") {
        await carregarSolicitacoes();
    }
});

clienteEditForm.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const idTexto = clienteEditId.value;
    const editando = idTexto !== "";
    const nome = clienteEditNome.value.trim();
    const telefone = clienteEditTelefone.value.trim();
    const cep = clienteEditCep.value.trim();
    const numero = clienteEditNumero.value.trim();
    const endereco = clienteEditEndereco.value.trim();
    const bairro = clienteEditBairro.value.trim();
    const cidade = clienteEditCidade.value.trim();
    const estado = clienteEditEstado.value.trim().toUpperCase();

    if (!nome || !telefone || !cep || !numero || !endereco || !bairro || !cidade || !estado) {
        setFeedback(appFeedback, "Preencha os campos obrigatorios do cliente", "error");
        return;
    }

    try {
        const dadosCliente = {
            nome,
            telefone,
            cpf: obterValorOpcionalDoInput(clienteEditCpf),
            email: obterValorOpcionalDoInput(clienteEditEmail),
            cep,
            numero,
            endereco,
            complemento: obterValorOpcionalDoInput(clienteEditComplemento),
            bairro,
            cidade,
            estado,
            referencia: obterValorOpcionalDoInput(clienteEditReferencia)
        };

        const clienteSalvo = await apiFetch(editando ? `/clientes/${Number(idTexto)}` : "/clientes", {
            method: editando ? "PATCH" : "POST",
            body: JSON.stringify(dadosCliente)
        });

        if (!editando && clienteOrigemSolicitacaoId !== null) {
            await apiFetch(`/solicitacoes/${clienteOrigemSolicitacaoId}/cliente`, {
                method: "PATCH",
                body: JSON.stringify({
                    clienteId: clienteSalvo.id
                })
            });
        }

        fecharModalCliente();
        invalidarDadosFormularioPedido();
        await carregarView();

        let mensagemCliente = "Cliente atualizado";

        if (!editando) {
            mensagemCliente = clienteSalvo.criadoAgora === false ? "Cliente existente atualizado" : "Cliente cadastrado";

            if (clienteOrigemSolicitacaoId !== null) {
                mensagemCliente += " e vinculado";
            }
        }

        setFeedback(appFeedback, mensagemCliente, "success");
    } catch (erro) {
        setFeedback(appFeedback, erro.message, "error");
    }
});

for (const botao of navButtons) {
    botao.addEventListener("click", async () => {
        trocarView(botao.dataset.view);
        await carregarView();
    });
}

refreshButton.addEventListener("click", carregarView);
logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    try {
        await apiFetch("/auth/sessao", { method: "DELETE" });
        mostrarLogin();
        setFeedback(loginFeedback, "");
    } catch (erro) {
        setFeedback(appFeedback, erro.message, "error");
    } finally {
        logoutButton.disabled = false;
    }
});

let atualizandoTelaAdmin = false;
async function atualizarTelaAdminEmSegundoPlano() {
    if (!adminLogado || atualizandoTelaAdmin || document.visibilityState !== "visible" ||
        document.querySelector("dialog[open]") ||
        document.activeElement?.matches("input, select, textarea")) return;
    if (!["dashboard", "pedidos", "pagamentos"].includes(activeView)) return;
    atualizandoTelaAdmin = true;
    try {
        if (activeView === "dashboard") await carregarDashboard();
        if (activeView === "pedidos") await carregarPedidos();
        if (activeView === "pagamentos") await carregarPagamentos();
    } catch (erro) {
        if (erro.sessaoEncerrada) return;
        setFeedback(appFeedback, "Nao foi possivel atualizar a tela: " + erro.message, "error");
    } finally {
        atualizandoTelaAdmin = false;
    }
}
document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void atualizarTelaAdminEmSegundoPlano();
});
window.setInterval(() => void atualizarTelaAdminEmSegundoPlano(), 30000);

void carregarNomeAppPublico();
void iniciarAdmin();
