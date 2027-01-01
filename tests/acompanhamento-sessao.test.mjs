import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const source = await readFile(new URL('../public/loja/acompanhamento.js',import.meta.url),'utf8');
const atalho = source.slice(source.indexOf('let consultaAcompanhamento ='),source.indexOf('const etapas ='));
const consulta = source.slice(source.indexOf('async function buscarPedido('));
class Elemento {
    value='';textContent='';children=[];events={};hidden=false;
    classList={remove:()=>{this.hidden=false;},add:()=>{this.hidden=true;},toggle:(_,valor)=>{this.hidden=valor;}};
    append(...children){this.children.push(...children);}
    replaceChildren(...children){this.children=children;}
    addEventListener(nome,callback){this.events[nome]=callback;}
    focus(){}
    contains(){return false;}
    querySelector(){return this.children[0] ??= new Elemento();}
    requestSubmit(){this.pendente=this.events.submit({preventDefault(){}});return this.pendente;}
}
function tela({salvo,query='',api=async()=>({status:'pago'}),bloqueado=false}={}){
    const storage=new Map(salvo===undefined?[]:[['lojaJapaoUltimoPedido',typeof salvo==='string'?salvo:JSON.stringify(salvo)]]);
    const container=new Elemento(),calls=[];
    const c={contaAcompanhamento:{},URLSearchParams,window:{location:{search:query}},trackingForm:new Elemento(),trackingBusca:Object.assign(new Elemento(),{open:true}),pedidoIdInput:new Elemento(),telefoneInput:new Elemento(),trackingResult:new Elemento(),
        normalizarDigitos:v=>String(v??'').replace(/\D/g,''),
        sessionStorage:{getItem:k=>{if(bloqueado)throw Error('bloqueado');return storage.get(k);},setItem:(k,v)=>{if(bloqueado)throw Error('bloqueado');storage.set(k,v);},removeItem:k=>storage.delete(k)},
        document:{querySelector:()=>container,createElement:()=>new Elemento(),addEventListener(){}},
        setFeedback:msg=>{c.feedback=msg;},renderizarPedido:p=>{c.pedido=p;},apiFetch:async url=>{calls.push(url);return api(url);}};
    vm.createContext(c);vm.runInContext(atalho+consulta,c);
    return {c,storage,container,calls,pronto:()=>c.trackingForm.pendente};
}
test('abrir acompanhamento sem numero nao recupera pedido antigo do navegador',()=>{
    const t=tela({salvo:{id:42,telefone:'11999990000'}});
    assert.equal(t.calls.length,0);assert.equal(t.c.pedidoIdInput.value,'');
});
test('link de outro pedido prevalece e API verifica a conta autenticada',async()=>{
    const t=tela({salvo:{id:42,telefone:'11999990000'},query:'?pedido=99'});
    await t.pronto();assert.equal(t.c.pedidoIdInput.value,'99');assert.deepEqual(t.calls,['/pedidos/99/acompanhamento']);
    assert.equal(t.c.trackingBusca.open,false);
});
test('consulta sem autorizacao mostra erro sem alterar dados antigos do navegador',async()=>{
    const t=tela({salvo:{id:42,telefone:'11999990000'},query:'?pedido=99',api:async()=>{throw Error('Entre na sua conta para continuar');}});
    await t.c.trackingForm.requestSubmit();
    assert.equal(JSON.parse(t.storage.get('lojaJapaoUltimoPedido')).id,42);assert.match(t.c.feedback,/Entre na sua conta/);
    assert.equal(t.c.trackingBusca.open,true);
});
test('dados antigos ou storage bloqueado nao impedem consulta por numero',async()=>{
    for(const salvo of ['{quebrado',{id:-1,telefone:'11999990000'},{id:'42'}]){
        const t=tela({salvo});assert.equal(t.calls.length,0);
    }
    const t=tela({bloqueado:true,query:'?pedido=42'});await t.c.trackingForm.requestSubmit();
    assert.equal(t.c.pedido.status,'pago');assert.equal(t.c.feedback,'');
});
test('resposta antiga nao sobrescreve um pedido consultado depois',async()=>{
    const pendentes=[];const t=tela({api:()=>new Promise(resolve=>pendentes.push(resolve))});
    const primeira=t.c.buscarPedido(1),segunda=t.c.buscarPedido(2);
    pendentes[1]({status:'enviado'});await segunda;pendentes[0]({status:'pendente'});await primeira;
    assert.equal(t.c.pedido.status,'enviado');assert.equal(t.storage.has('lojaJapaoUltimoPedido'),false);
});

test('consultar pedido nao cria atalho no navegador', async()=>{
    const t=tela({query:'?pedido=42'});await t.pronto();
    assert.equal(t.storage.has('lojaJapaoUltimoPedido'),false);
});

test('pedido pendente com cancelamento em análise orienta a aguardar e oculta a cobrança', () => {
    const orientacao = source.slice(source.indexOf('function criarProximaOrientacao('), source.indexOf('function criarAtendimentoPedido('));
    const renderizacao = source.slice(source.indexOf('function renderizarPedido('), source.indexOf('async function buscarPedido('));
    const trackingResult = new Elemento();
    const quadroPagamento = new Elemento();
    let quadrosCriados = 0;
    const renderizar = vm.runInNewContext(`${orientacao}\n${renderizacao}\nrenderizarPedido`, {
        document: { createElement: () => new Elemento() },
        window: { matchMedia: () => ({ matches: false }) },
        trackingResult, etapas: [], obterIndiceStatus: () => 0,
        formatarData: String, formatarMoeda: String,
        criarAtendimentoPedido: () => new Elemento(), criarResumoValoresPedido: () => new Elemento(),
        criarItemPedido: () => new Elemento(),
        criarQuadroPagamento: () => { quadrosCriados++; return quadroPagamento; }
    });
    const pedido = { pedidoId: 42, status: 'pendente', cliente: { nome: 'Cliente' }, pagamento: { status: 'pendente' }, itens: [] };
    renderizar({ ...pedido, solicitacoesPosVenda: [{ tipo: 'cancelamento', status: 'em_atendimento' }] });
    assert.equal(quadrosCriados, 0);
    assert.match(trackingResult.children[2].children[1].textContent, /aguarde a resposta da loja antes de pagar/i);

    renderizar({ ...pedido, solicitacoesPosVenda: [{ tipo: 'cancelamento', status: 'encerrada' }] });
    assert.equal(quadrosCriados, 1);
    assert.equal(trackingResult.children[2], quadroPagamento);

    const devolucao = { tipo: 'devolucao', status: 'aberta' };
    const entregue = { ...pedido, status: 'entregue', pagamento: {status: 'aprovado'}, solicitacoesPosVenda: [devolucao] };
    const titulo = () => trackingResult.children[0].children[0].children[1].textContent;
    renderizar(entregue);
    assert.equal(titulo(), 'Devolução solicitada');
    devolucao.status = 'em_atendimento';
    renderizar(entregue);
    assert.equal(titulo(), 'Devolução em atendimento');
    devolucao.orientacao = 'Combine o horário com a loja.';
    renderizar(entregue);
    assert.match(trackingResult.children[2].children[0].textContent, /enviou uma orientação/);
});

test('Pix devolvido separa resposta encerrada da ajuda e mantém atendimento aberto em destaque', () => {
    const trecho = source.slice(source.indexOf('function criarAtendimentoPedido('), source.indexOf('async function buscarPedido('));
    class Item extends Elemento { setAttribute() {} }
    const trackingResult = new Item();
    const renderizar = vm.runInNewContext(trecho + '; renderizarPedido', {
        trackingResult, document: { createElement: () => new Item() },
        Option: class {}, obterIndiceStatus: () => 3, formatarData: String, formatarMoeda: String,
        criarResumoValoresPedido: () => new Item(), criarItemPedido: () => new Item()
    });
    const encerrada = { tipo: 'devolucao', status: 'encerrada', resolucao: 'Pix devolvido.' };
    const pedido = { pedidoId: 1, status: 'entregue', cliente: { nome: 'Teste' }, itens: [],
        pagamento: { metodo: 'pix', status: 'reembolsado', valor: 96.1 }, solicitacoesPosVenda: [encerrada] };
    renderizar(pedido);
    const [, detalhes, historico, ajuda] = trackingResult.children;
    assert.equal(detalhes.open, false);
    assert.equal(historico.open, false);
    assert.match(historico.children[1].children[1].textContent, /Pix devolvido/);
    assert.equal(ajuda.open, false);
    assert.equal(ajuda.children[1].children[0].className, 'tracking-help-form');
    renderizar({ ...pedido, solicitacoesPosVenda: [{ tipo: 'problema', status: 'em_atendimento' }, encerrada] });
    const ativo = trackingResult.children[1];
    assert.equal(ativo.open, true);
    assert.equal(ativo.children[1].children.length, 1);
    assert.equal(trackingResult.children[3].open, false);
});

test('pedido enviado pergunta se recebeu e direciona cancelamento ou devolução', async () => {
    const trecho = source.slice(source.indexOf('function criarAtendimentoPedido('), source.indexOf('function renderizarPedido('));
    const enviados = [];
    class Item extends Elemento {
        constructor(tag) { super(); this.tag = tag; }
        setAttribute() {}
        replaceChildren(...filhos) {
            super.replaceChildren(...filhos);
            if (this.tag === 'select') this.value = filhos[0]?.value ?? '';
        }
    }
    const context = {
        document: { createElement: tag => new Item(tag) },
        Option: class extends Item {
            constructor(texto, valor) { super('option'); this.textContent = texto; this.value = valor; }
        },
        contaApi: async (_url, dados) => enviados.push(dados.tipo),
        buscarPedido: async () => {},
        trackingResult: { querySelector: () => null }
    };
    const renderizar = vm.runInNewContext(trecho + '; criarAtendimentoPedido', context);
    for (const [resposta, tipoEsperado] of [['nao', 'cancelamento'], ['sim', 'devolucao']]) {
        const secao = renderizar({status:'enviado', pedidoId:42}, []);
        assert.equal(secao.open, false);
        const [form] = secao.children[1].children;
        const [pergunta, assunto] = form.children;
        assert.equal(pergunta.textContent, 'Você já recebeu o produto?');
        assert.equal(assunto.hidden, true);
        await form.requestSubmit();
        assert.ok(!enviados.includes(tipoEsperado));
        const escolha = pergunta.children[0];
        escolha.value = resposta;
        escolha.events.change();
        assert.equal(assunto.hidden, false);
        assert.equal(assunto.children[0].value, tipoEsperado);
        await form.requestSubmit();
    }
    assert.deepEqual(enviados, ['cancelamento', 'devolucao']);

    const reembolsado = renderizar({ status: 'enviado', pedidoId: 42, pagamento: { status: 'reembolsado', metodo: 'pix' } }, []);
    const [form] = reembolsado.children[1].children;
    const [assunto] = form.children;
    assert.equal(assunto.textContent, 'O que aconteceu?');
    assert.deepEqual(assunto.children[0].children.map(item => item.value), ['problema']);
});
