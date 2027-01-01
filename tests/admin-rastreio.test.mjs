import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../public/admin/app.js', import.meta.url), 'utf8');
const trecho = source.slice(source.indexOf('function criarRastreioPedido('), source.indexOf('function criarHistoricoPedido('));
const proximaAcao = source.slice(source.indexOf('function tempoEsperaPagamento('), source.indexOf('function criarCelulaProximaAcaoPedido('));
class Elemento {
    children = []; events = {}; dataset = {}; textContent = ''; value = ''; disabled = false;
    constructor(tag) { this.tag = tag; }
    get childElementCount() { return this.children.length; }
    querySelectorAll(tag) { return elementos(this).filter(el => el.tag === tag); }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = nodes; }
    setAttribute() {}
    addEventListener(name, handler) { this.events[name] = handler; }
    async emitir(name) { await this.events[name]?.({preventDefault() {}}); }
}
const elementos = node => [node, ...node.children.flatMap(elementos)];
test('próxima ação distingue assunto e etapa do atendimento', () => {
    const pedido = {posVendaPendente: true, tipoPosVenda: 'devolucao', statusPosVenda: 'aberta'};
    assert.equal(tela(pedido).acao().texto, 'Atender devolução');
    const emAtendimento = tela({...pedido, statusPosVenda: 'em_atendimento'}).acao();
    assert.equal(emAtendimento.texto, 'Ver devolução');
    assert.equal(emAtendimento.detalhe, 'Em atendimento');
    const cancelamento = tela({...pedido, tipoPosVenda: 'cancelamento', envioPausadoPorCancelamento: true}).acao();
    assert.equal(cancelamento.texto, 'Atender cancelamento');
    assert.match(cancelamento.detalhe, /Envio pausado/);
});

test('iniciar e encerrar atendimento exigem confirmação antes do PATCH', async () => {
    const trecho = source.slice(source.indexOf('function criarSecaoPosVendaPedido('), source.indexOf('function criarConferenciaEstoque('));
    let confirmou = false;
    const enviados = [];
    const montar = vm.runInNewContext(trecho + '\ncriarSecaoPosVendaPedido', {
        document: {createElement: tag => new Elemento(tag)}, window: {confirm: () => confirmou},
        criarBotao: textContent => Object.assign(new Elemento('button'), {textContent}),
        criarSecaoPedido: () => new Elemento('section'), criarStatusBadge: () => new Elemento('span'),
        formatarData: String, criarOrientacaoPosVenda: () => new Elemento('div'),
        apiFetch: async (_, req) => enviados.push(JSON.parse(req.body)), consultaPedidoAtual: 1,
        carregarDetalhesPedidoNoModal: async () => {}, activeView: 'dashboard'
    });
    for (const status of ['aberta', 'em_atendimento']) {
        const tela = montar({id:4, status:'entregue'}, [{id:5, tipo:'devolucao', status}]);
        const inicio = status === 'aberta';
        const acao = tela.querySelectorAll('button').find(b => b.textContent === (inicio ? 'Iniciar atendimento' : 'Encerrar atendimento'));
        tela.querySelectorAll('textarea')[0].value = 'Atendimento concluído.';
        confirmou = false;
        await acao.emitir('click');
        assert.equal(enviados.length, 0);
        confirmou = true;
        await acao.emitir('click');
        assert.equal(enviados.pop().status, inicio ? 'em_atendimento' : 'encerrada');
    }
});

const pedidoBase = {id: 17, status: 'pago', transportadora: null, codigoRastreio: null,
    freteTransportadora: 'Correios', freteServico: 'SEDEX', freteValor: 18.75, freteAmbiente: 'sandbox'};
function tela(pedido = {}, api) {
    const calls = [];
    const criar = tag => new Elemento(tag);
    const c = {
        document: {createElement: criar}, window: {confirm: () => true}, consultaPedidoAtual: 1,
        appFeedback: criar('p'), formatarMoeda: n => n.toFixed(2),
        criarSecaoPedido: () => criar('section'),
        criarDetalhePedido: (label, value) => { const el = criar('p'); el.textContent = label + ': ' + (value ?? '-'); return el; },
        criarLinkRastreio: (carrier, code) => { if (!carrier || !code) return null; const a = criar('a'); a.textContent = carrier + '/' + code; return a; },
        criarBotao: label => { const el = criar('button'); el.textContent = label; return el; },
        setFeedback: (el, msg) => { el.textContent = msg; },
        recarregarTelaAposAlterarPedido: async () => {}, carregarDetalhesPedidoNoModal: async () => {},
        apiFetch: async (path, options) => { const body = JSON.parse(options.body); calls.push({path, body}); return api ? api(path, body) : body; }
    };
    vm.createContext(c); vm.runInContext(trecho + proximaAcao, c);
    const dados = {...pedidoBase, ...pedido};
    const root = c.criarRastreioPedido(dados);
    const find = pred => elementos(root).find(pred);
    return {calls, dados, root, form: find(el => el.tag === 'form'),
        campo: name => find(el => el.name === name), botao: text => find(el => el.tag === 'button' && el.textContent === text),
        texto: () => elementos(root).map(el => el.textContent).join(' '), acao: () => c.obterProximaAcaoPedido(dados)};
}

test('transportadora cotada vem preenchida; salvar envia apenas rastreio e preserva cotacao', async () => {
    const t = tela();
    assert.equal(t.campo('transportadora').value, 'Correios');
    assert.match(t.texto(), new RegExp('Correios / SEDEX')); assert.match(t.texto(), /SIMULA/);
    assert.equal(t.botao('Marcar como enviado'), undefined);
    await t.form.emitir('submit'); assert.equal(t.calls.length, 0);
    t.campo('codigoRastreio').value = ' TESTE123 ';
    await t.form.emitir('submit');
    assert.deepEqual(t.calls, [{path: '/pedidos/17/rastreio', body: {transportadora: 'Correios', codigoRastreio: 'TESTE123'}}]);
    assert.equal(t.dados.freteTransportadora, 'Correios'); assert.equal(t.dados.status, 'pago');
    assert.match(t.acao().detalhe, new RegExp('Correios / SEDEX'));
});

test('rastreio existente prevalece sobre cotacao; pedidos antigos permitem preenchimento manual', () => {
    const t = tela({transportadora: 'Outra transportadora', codigoRastreio: 'SALVO'});
    assert.equal(t.campo('transportadora').value, 'Outra transportadora');
    assert.equal(t.campo('codigoRastreio').value, 'SALVO');
    const antigo = tela({freteTransportadora: null, freteServico: null});
    assert.equal(antigo.campo('transportadora').value, '');
    assert.match(antigo.acao().detalhe, /Falta transportadora/);
});

test('pendente e cancelado mostram entrega mas nao oferecem edicao; enviado permite corrigir rastreio', () => {
    for (const status of ['pendente', 'cancelado']) {
        const t = tela({status}); assert.equal(t.form, undefined); assert.match(t.texto(), /SEDEX/);
    }
    const t = tela({status: 'enviado', transportadora: 'Correios', codigoRastreio: 'SALVO'});
    assert.ok(t.form); assert.equal(t.botao('Marcar como enviado'), undefined);
});

test('pedido Mercado Pago de teste nao oferece envio e identifica pagamento pendente', () => {
    const pendente = tela({status: 'pendente', pagamentoMercadoPagoIniciado: true});
    assert.equal(pendente.acao().texto, 'Verificar Mercado Pago');
    const revisao = tela({status: 'pendente', pagamentoMercadoPagoIniciado: true, pagamentoMercadoPagoEmRevisao: true});
    assert.equal(revisao.acao().texto, 'Mercado Pago em revisao');
    const pago = tela({status: 'pago', pagamentoMercadoPagoIniciado: true, transportadora: 'Correios', codigoRastreio: 'TESTE123'});
    assert.equal(pago.form, undefined);
    assert.equal(pago.acao().texto, 'Pagamento de teste');
    assert.match(pago.texto(), /nao postar nem enviar mercadoria real/);
});

test('alteracoes sem salvar bloqueiam envio; salvar libera e mantem acao separada', async () => {
    const t = tela({transportadora: 'Correios', codigoRastreio: 'ANTIGO'});
    const enviar = t.botao('Marcar como enviado'); assert.equal(enviar.disabled, false);
    t.campo('codigoRastreio').value = 'NOVO'; await t.campo('codigoRastreio').emitir('input');
    assert.equal(enviar.disabled, true); await enviar.emitir('click'); assert.equal(t.calls.length, 0);
    await t.form.emitir('submit'); assert.equal(enviar.disabled, false);
    assert.equal(t.calls.length, 1); assert.equal(t.calls[0].body.codigoRastreio, 'NOVO');
    t.campo('transportadora').value = 'Outra'; await t.campo('transportadora').emitir('change');
    assert.equal(enviar.disabled, true);
    t.campo('transportadora').value = 'Correios'; await t.campo('transportadora').emitir('input');
    assert.equal(enviar.disabled, false);
    await enviar.emitir('click'); assert.equal(t.calls[1].path, '/pedidos/17/status');
    assert.deepEqual(t.calls[1].body, {status: 'enviado'});
});

test('salvamento em andamento bloqueia envio e repeticao; falha libera campos sem perder alteracao', async () => {
    let rejeitar; const pendente = new Promise((_, reject) => { rejeitar = reject; });
    const t = tela({transportadora: 'Correios', codigoRastreio: 'SALVO'}, () => pendente);
    t.campo('codigoRastreio').value = 'NOVO'; await t.campo('codigoRastreio').emitir('input');
    const salvar = t.form.emitir('submit');
    assert.equal(t.campo('codigoRastreio').disabled, true); assert.equal(t.botao('Marcar como enviado').disabled, true);
    await t.form.emitir('submit'); await t.botao('Marcar como enviado').emitir('click');
    assert.equal(t.calls.length, 1);
    rejeitar(Error('Falha na rede')); await salvar;
    assert.equal(t.campo('codigoRastreio').value, 'NOVO'); assert.equal(t.campo('codigoRastreio').disabled, false);
    assert.equal(t.botao('Marcar como enviado').disabled, true); assert.match(t.texto(), /Falha na rede/);
});

test('WhatsApp do admin diferencia saída local, retirada agendada e envio tradicional', () => {
    const escopo = { URL, appNome: 'Loja teste', window: { location: { origin: 'https://loja.test' } } };
    vm.runInNewContext(source.slice(source.indexOf('function obterNomeContatoPedido('), source.indexOf('function aguardarLiberacaoLogin(')), escopo);
    const pedido = { id: 3, status: 'enviado', freteAmbiente: 'local', freteServicoId: 'retirada' };
    assert.match(escopo.montarMensagemWhatsAppPedido(pedido), /pronto para retirada/);
    assert.match(escopo.montarMensagemWhatsAppPedidoEtapa({ ...pedido, status:'pago' }, 'pagamento'), /retirada/);
    assert.match(escopo.montarMensagemWhatsAppPedido({ ...pedido, freteServicoId: 'entrega-local' }), /saiu para entrega/);
    assert.match(escopo.montarMensagemWhatsAppPedido({ id: 4, status:'enviado' }), /foi enviado/);
});
