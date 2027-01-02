import { webcrypto } from 'node:crypto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

// Executa o script real da loja com DOM/API simulados, sem dependencias ou rede.
const sessaoSource = (await readFile(new URL('../public/loja/pedido-sessao.js', import.meta.url), 'utf8')).replaceAll('export function ', 'function ');
const enderecoSource = (await readFile(new URL('../public/loja/endereco.js', import.meta.url), 'utf8')).replaceAll('export function ', 'function ').replaceAll('export const ', 'const ');
const tentativaSource = (await readFile(new URL('../public/loja/checkout-tentativa.js', import.meta.url), 'utf8')).replaceAll('export function ', 'function ').replaceAll('export const ', 'const ');
const source = sessaoSource + enderecoSource + tentativaSource + (await readFile(new URL('../public/loja/carrinho.js', import.meta.url), 'utf8'))
    .replace('import { aplicarConfiguracaoPublica } from "./configuracao.js";', 'const aplicarConfiguracaoPublica = () => Promise.resolve({});')
    .replace('import { salvarUltimoPedido, montarAtalhoUltimoPedido } from "./pedido-sessao.js";', '')
    .replace('import { instalarBuscaCep, camposEnderecoConta, enderecoCompleto, validarCamposEndereco } from "./endereco.js";', '')
    .replace('import { contaApi, obterContaCliente } from "./conta-api.js";', '')
    .replace('import { CHAVE_RASCUNHO_CHECKOUT, limparRascunhoCheckout, criarTentativaCheckout } from "./checkout-tentativa.js";', '')
    .replace('import { criarQuadroPagamento } from "./pagamento.js";', '')
    .replace('import { criarQuadroPix } from "./pix.js";', '');
class Element {
    value = ''; textContent = ''; disabled = false; inert = false; children = []; events = new Map();
    classList = {toggle() {}};
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; this.value = children[0]?.value ?? ''; }
    addEventListener(name, cb) { this.events.set(name, [...this.events.get(name) ?? [], cb]); }
    async emit(name) { await Promise.all((this.events.get(name) ?? []).map(cb => cb({preventDefault() {}}))); }
    setAttribute(name, value) { this[name] = value; }
    querySelector(selector) {
        return this.children.map(label => label.children[0]).find(input => selector === "input" || input?.checked);
    }
    querySelectorAll() { return []; }
    checkValidity() { return true; }
    reportValidity() {}
    focus() {}
    reset() { void this.emit('reset'); }
}
const produto = {id: 1, nome: 'Produto', preco: 10, estoque: 5};
const opcao = (token = 'cotacao', expires = Date.now() + 60000) => ({
    token, expiraEm: expires, valor: 18.75, servico: 'PAC', transportadora: 'Correios', prazoDias: 5, ambiente: 'sandbox'
});
const json = (body, ok = true, status = ok ? 200 : 400) => ({ok, status, json: async () => body});
function deferred() { let resolve; const promise = new Promise(r => { resolve = r; }); return {promise, resolve}; }
async function loja(handler = async () => json({subtotalProdutos: 20, opcoes: [opcao()]}), opcoesTeste = {}) {
    const dom = new Map(), calls = [];
    const el = id => { if (!dom.has(id)) dom.set(id, new Element()); return dom.get(id); };
    const dialogo = el('#confirmar-pedido');
    dialogo.showModal = () => {
        dialogo.returnValue = opcoesTeste.confirmar ? opcoesTeste.confirmar() : 'confirmar';
        dialogo.onclose();
    };
    const form = el('#checkout-form');
    form.elements = Object.fromEntries(['nome','cpf','telefone','email','cep','endereco','numero','complemento','bairro','cidade','estado','referencia','observacao','metodo'].map(k => [k, new Element()]));
    Object.assign(form.elements.cep, {value: '01001000'});
    form.elements.nome.value = 'Cliente'; form.elements.telefone.value = '11999990000';
    const storage = opcoesTeste.storage ?? new Map([['lojaJapaoCarrinho', JSON.stringify([{produto, quantidade: 2}])]]);
    const sessao = opcoesTeste.sessao ?? new Map();
    const historico = opcoesTeste.historico ?? { state: null, replaceState(state) { this.state = state; } };
    let bloqueado = false;
    const conferir = () => { if (bloqueado) throw Error('Armazenamento bloqueado'); };
    const context = vm.createContext({
        obterContaCliente: async () => opcoesTeste.semConta ? null : ({ cliente: {id:1,nome:'Cliente',cpf:'11144477735',telefone:'11999990000',cep:'01001000',...opcoesTeste.cliente},emailLogin:'cliente@example.com' }),
        contaApi: async (path, dados) => {
            const body = JSON.stringify(dados);
            calls.push({ path, body: JSON.parse(body) });
            return (await handler(path, { method: 'POST', body })).json();
        },
        document: {querySelector: el, querySelectorAll: () => [], createElement: () => new Element()},
        Option: class extends Element { constructor(label, value) { super(); this.textContent = label; this.value = value; } },
        FormData: class { constructor(form) { this.fields = Object.fromEntries(Object.entries(form.elements).map(([k,v]) => [k, v.value])); } get(k) { return this.fields[k]; } },
        localStorage: {getItem: k => storage.get(k), setItem: (k,v) => { conferir();storage.set(k,v); }},
        sessionStorage: {getItem: k => { conferir();return sessao.get(k); }, setItem: (k,v) => { conferir();sessao.set(k,v); },removeItem:k=>{conferir();sessao.delete(k);}}, criarQuadroPix: () => undefined,
        criarQuadroPagamento: opcoesTeste.criarQuadroPagamento ?? (() => undefined),
        history: historico,
        location: {hash: opcoesTeste.hash ?? '', assign(url) { historico.destino = url; }},
        setTimeout, clearTimeout, AbortController, crypto: webcrypto,
        fetch: async (path, options = {}) => {
            if (path.startsWith('/produtos/')) {
                const atualizado = (opcoesTeste.produtos ?? [produto]).find(item => path === '/produtos/' + item.id);
                return atualizado ? json(atualizado) : json({}, false, 404);
            }
            if (path.startsWith('https://viacep')) return json({logradouro: 'Rua', bairro: 'Centro', localidade: 'Sao Paulo', uf: 'SP'});
            calls.push({path, headers: options.headers, body: options.body ? JSON.parse(options.body) : undefined});
            return handler(path, options);
        }
    });
    const api = await vm.runInContext('(async () => {' + source + '; return {alterarQuantidade, finalizarPedido, navegarEtapa, podeIrParaEtapa, etapa: () => etapaAtual}; })()', context);
    if (!opcoesTeste.recuperacao) assert.equal(el('#store-feedback').textContent, ''); // Falha se a inicializacao do script quebrou.
    return {el, form, calls, api, storage, sessao, historico, bloquearArmazenamento:()=>{bloqueado=true;}, calcular: () => el('#calcular-frete').emit('click'),
        selecionar: async token => { for (const label of el('#frete-opcoes').children) label.children[0].checked = label.children[0].value === token; await el('#frete-opcoes').emit('change'); },
        finalizar: () => api.finalizarPedido({preventDefault() {}})};
}

test('exige escolha, soma o valor cotado e invalida ao alterar CEP ou quantidade', async () => {
    const l = await loja();
    assert.equal(l.api.podeIrParaEtapa('pagamento'), false);
    await l.form.emit('submit');
    await l.finalizar(); assert.equal(l.calls.length, 0);
    await l.calcular();
    assert.equal(l.api.podeIrParaEtapa('pagamento'), false);
    assert.match(l.el('#payment-total').textContent, /Selecione/);
    assert.match(l.el('#frete-opcoes').children[0].children[3].textContent, /simulação/);
    await l.selecionar('cotacao'); assert.match(l.el('#payment-total').textContent, /38,75/);
    assert.match(l.el('#frete-total').textContent, /38,75/);
    assert.equal(l.api.podeIrParaEtapa('pagamento'), true);
    l.form.elements.cep.value = '22220000'; await l.form.elements.cep.emit('input');
    assert.equal(l.el('#frete-opcoes').hidden, true);
    await l.calcular(); await l.selecionar('cotacao');
    l.api.alterarQuantidade(1, 3);
    assert.equal(l.el('#frete-opcoes').hidden, true);
    assert.match(l.el('#cart-total').textContent, /30,00/);
    assert.equal(l.el('#frete-valor').textContent, 'A calcular');
});

test('resposta atrasada de uma cotacao anterior nao substitui a atual', async () => {
    const antigo = deferred(); let n = 0;
    const l = await loja(async () => ++n === 1 ? antigo.promise : json({subtotalProdutos: 30, opcoes: [opcao('novo')]}));
    const primeira = l.calcular();
    l.api.alterarQuantidade(1, 3);
    await l.calcular();
    antigo.resolve(json({subtotalProdutos: 20, opcoes: [opcao('antigo')]})); await primeira;
    assert.equal(l.el('#frete-opcoes').children[0].children[0].value, 'novo');
    await l.selecionar('novo'); assert.match(l.el('#payment-total').textContent, /48,75/);
});

test('carrinho atualiza o produto selecionado fora da primeira página do catálogo', async () => {
    const foraDaPrimeiraPagina = {...produto,id:51,preco:25};
    const storage = new Map([['lojaJapaoCarrinho',JSON.stringify([{produto:foraDaPrimeiraPagina,quantidade:1}])]]);
    const l = await loja(undefined,{storage,produtos:[foraDaPrimeiraPagina]});
    assert.match(l.el('#cart-total').textContent,/25,00/);
    assert.equal(JSON.parse(storage.get('lojaJapaoCarrinho'))[0].produto.id,51);
});

test('falha do provedor limpa cotacao anterior e impede checkout', async () => {
    let falhar = false;
    const l = await loja(async () => falhar ? json({mensagem: 'Frete indisponivel'}, false) : json({subtotalProdutos: 20, opcoes: [opcao()]}));
    await l.calcular(); await l.selecionar('cotacao'); falhar = true;
    await l.calcular(); await l.finalizar();
    assert.match(l.el('#frete-feedback').textContent, /indisponivel/);
    assert.equal(l.el('#frete-opcoes').hidden, true);
    assert.equal(l.el('#calcular-frete').disabled, false);
    assert.ok(l.calls.every(c => c.path === '/fretes/cotacao'));
});

test('cotação que vence com a confirmação aberta exige novo cálculo', async () => {
    const frete = opcao();
    const l = await loja(async () => json({subtotalProdutos: 20, opcoes: [frete]}), {
        confirmar: () => { frete.expiraEm = Date.now() - 1; return 'confirmar'; }
    });
    preencherEntrega(l);
    await l.calcular();
    await l.selecionar('cotacao');
    l.api.navegarEtapa('pagamento');
    await l.finalizar();
    assert.equal(l.api.etapa(), 'entrega');
    assert.match(l.el('#frete-feedback').textContent, /cotação venceu/);
    assert.equal(l.calls.some(c => c.path === '/checkout'), false);
});

test('cotacao vencida nao envia cliente nem pedido', async () => {
    const l = await loja(async () => json({subtotalProdutos: 20, opcoes: [opcao('vencida', Date.now() - 1000)]}));
    await l.calcular(); await l.selecionar('vencida'); await l.finalizar();
    assert.equal(l.calls.length, 1); assert.match(l.el('#frete-feedback').textContent, /cotação venceu/);
});

test('checkout envia token, evita envio duplo e exibe total retornado pelo servidor', async () => {
    const checkout = deferred();
    const l = await loja(async path => {
        if (path === '/fretes/cotacao') return json({subtotalProdutos: 20, opcoes: [opcao()]});
        if (path === '/checkout') return checkout.promise;
        throw Error('Rota inesperada');
    });
    await l.calcular(); await l.selecionar('cotacao');
    const envio = l.finalizar(); await l.finalizar(); await new Promise(resolve => setImmediate(resolve));
    assert.equal(l.form.inert, true);
    assert.equal(l.calls.filter(c => c.path === '/checkout').length, 1);
    checkout.resolve(json({id:42,total:38.75,subtotalProdutos:20,freteValor:18.75,freteServico:'PAC',freteTransportadora:'Correios',fretePrazoDias:5,freteAmbiente:'sandbox',status:'pendente'})); await envio;
    assert.equal(l.form.inert, false);
    const pedidos = l.calls.filter(c => c.path === '/checkout'); assert.equal(pedidos.length, 1);
    assert.deepEqual(pedidos[0].body.itens, [{produtoId: 1, quantidade: 2}]);
    assert.equal(pedidos[0].body.cliente.cpf, '11144477735');
    assert.equal(pedidos[0].body.freteToken, 'cotacao'); assert.equal(pedidos[0].body.clienteId, undefined); assert.equal(pedidos[0].body.cliente.telefone, '11999990000');
    assert.match(l.el('#order-status').textContent, /Aguardando pagamento.*38,75/);
    assert.match(l.el('#order-status').textContent, /SIMULACAO/);
});

test('falha na criacao libera formulario para tentar de novo sem perder o carrinho', async () => {
    const l = await loja(async path => path.startsWith('/checkout/') ? json({}, false, 404) : path === '/fretes/cotacao' ? json({subtotalProdutos: 20, opcoes: [opcao()]}) : json({mensagem: 'Pedido recusado'}, false));
    await l.calcular(); await l.selecionar('cotacao'); await l.finalizar();
    assert.equal(l.form.inert, false); assert.match(l.el('#store-feedback').textContent, /Pedido recusado/);
    await l.finalizar(); assert.equal(l.calls.filter(c => c.path === '/checkout').length, 2);
});

test('voltar ou fechar a confirmação mantém o carrinho sem criar pedido', async () => {
    for (const resposta of ['voltar', '']) {
        const l = await loja(undefined, {confirmar: () => resposta});
        preencherEntrega(l);
        await l.calcular();
        await l.selecionar('cotacao');
        l.api.navegarEtapa('pagamento');
        await l.finalizar();
        assert.match(l.el('#confirmar-total').textContent, /38,75/);
        assert.match(l.el('#confirmar-entrega').textContent, /PAC.*18,75/);
        assert.equal(l.api.etapa(), 'pagamento');
        assert.equal(l.form.inert, false);
        assert.equal(l.calls.some(c => c.path === '/checkout'), false);
        assert.ok(l.storage.has('lojaJapaoCarrinho'));
    }
});

const compraOk = async path => {
    if(path==='/fretes/cotacao') return json({subtotalProdutos:20,opcoes:[opcao()]});
    return json({id:42,total:38.75,subtotalProdutos:20,freteValor:18.75,status:'pendente'});
};
const endereco = {cep:'01001-000',endereco:'Rua teste',numero:'10',complemento:'',bairro:'Centro',cidade:'São Paulo',estado:'SP',referencia:''};
function preencherEntrega(lojaTeste, dados = endereco) {
    for (const [campo, valor] of Object.entries(dados)) lojaTeste.form.elements[campo].value = valor;
}

test('salva endereço principal da conta antes da cotação e confirma outro apenas no checkout', async () => {
    const l = await loja(async () => json({cliente: {...endereco, id:1, cep:'01001000'}}));
    preencherEntrega(l);
    await l.el('#salvar-endereco-checkout').emit('click');
    assert.deepEqual(l.calls, [{path:'/conta/endereco',body:endereco}]);
    assert.match(l.el('#endereco-checkout-feedback').textContent, /salvo na sua conta/);
    assert.equal(l.el('#checkout-endereco-campos').open, false);

    l.el('#endereco-entrega').value = 'outro';
    await l.el('#endereco-entrega').emit('change');
    preencherEntrega(l, {...endereco, numero:'20'});
    await l.el('#salvar-endereco-checkout').emit('click');
    assert.equal(l.calls.length, 1);
    assert.match(l.el('#endereco-checkout-feedback').textContent, /para este pedido/);
});

test('atualizar retoma a entrega preenchida, incluindo endereço alternativo sem CPF no rascunho', async () => {
    const l = await loja();
    l.api.navegarEtapa('entrega');
    l.el('#endereco-entrega').value = 'outro';
    await l.el('#endereco-entrega').emit('change');
    preencherEntrega(l, {...endereco, numero:'21'});
    await l.form.emit('input');

    const rascunho = l.sessao.get('hkCheckoutRascunho');
    assert.ok(!rascunho.includes(l.form.elements.cpf.value));
    const restaurada = await loja(undefined, {sessao:l.sessao, storage:l.storage});
    assert.equal(restaurada.api.etapa(), 'entrega');
    assert.equal(restaurada.el('#endereco-entrega').value, 'outro');
    assert.equal(restaurada.form.elements.numero.value, '21');

    const outraConta = await loja(undefined, {sessao:l.sessao, storage:l.storage, cliente:{id:2}});
    assert.equal(outraConta.api.etapa(), 'resumo');
    assert.equal(outraConta.form.elements.numero.value, '');
});

test('atualizar retoma o pagamento com cotação válida e volta à entrega se o produto mudar', async () => {
    const l = await loja();
    preencherEntrega(l);
    await l.calcular();
    await l.selecionar('cotacao');
    l.api.navegarEtapa('pagamento');
    l.form.elements.observacao.value = 'Entregar na portaria';
    await l.form.emit('input');

    const restaurada = await loja(undefined, {sessao:l.sessao, storage:l.storage});
    assert.equal(restaurada.api.etapa(), 'pagamento');
    assert.match(restaurada.el('#payment-address').textContent, /Rua teste, 10.*01001-000/);
    assert.match(restaurada.el('#payment-entrega').textContent, /Correios.*PAC.*5 dias úteis após a postagem.*simulação/);
    assert.match(restaurada.el('#payment-total').textContent, /38,75/);
    assert.equal(restaurada.el('#frete-opcoes').querySelector('input:checked').value, 'cotacao');
    assert.equal(restaurada.form.elements.observacao.value, 'Entregar na portaria');
    assert.equal(restaurada.calls.length, 0);

    const sessaoVencida = new Map(l.sessao);
    const progresso = JSON.parse(sessaoVencida.get('hkCheckoutRascunho'));
    progresso.cotacao.opcoes[0].expiraEm = Date.now() - 1;
    sessaoVencida.set('hkCheckoutRascunho', JSON.stringify(progresso));
    const vencida = await loja(undefined, {sessao:sessaoVencida, storage:l.storage});
    assert.equal(vencida.api.etapa(), 'entrega');
    assert.match(vencida.el('#frete-feedback').textContent, /Calcule e escolha/);

    const novoPeso = await loja(undefined, {sessao:l.sessao, storage:l.storage, produtos:[{...produto,pesoKg:0.5}]});
    assert.equal(novoPeso.api.etapa(), 'entrega');
    assert.equal(novoPeso.el('#frete-opcoes').hidden, true);
    assert.equal(novoPeso.form.elements.numero.value, '10');
});

test('atualizar a tela de pedido criado consulta o mesmo pedido sem reenviar o checkout', async () => {
    const l = await loja(compraOk);
    await l.calcular(); await l.selecionar('cotacao'); await l.finalizar();
    const recarregada = await loja(compraOk, {storage:l.storage, sessao:l.sessao, historico:l.historico});
    assert.equal(recarregada.api.etapa(), 'acompanhamento');
    assert.match(recarregada.el('#order-number').textContent, /#42/);
    assert.equal(recarregada.calls.length, 1);
    assert.match(recarregada.calls[0].path, /^\/checkout\//);
    assert.equal(recarregada.calls[0].body, undefined);
});

test('checkout recuperado orienta aguardar cancelamento sem oferecer pagamento', async () => {
    const l = await loja(compraOk);
    await l.calcular(); await l.selecionar('cotacao'); await l.finalizar();
    const recarregada = await loja(async (path, options) => {
        const resposta = await compraOk(path, options);
        return json({ ...await resposta.json(), envioPausadoPorCancelamento: true });
    }, { storage: l.storage, sessao: l.sessao, historico: l.historico,
        criarQuadroPagamento: () => assert.fail("Não deve oferecer cobrança durante análise do cancelamento") });
    assert.match(recarregada.el('#order-status').textContent, /Cancelamento em análise/);
    assert.equal(recarregada.el('#order-pix').children.length, 0);
});

test('reabrir checkout depois da compra nao exibe atalho nem faz nova compra',async()=>{
    const l=await loja(compraOk);await l.calcular();await l.selecionar('cotacao');await l.finalizar();
    assert.equal(l.sessao.has('lojaJapaoUltimoPedido'),false);
    const reaberta=await loja(compraOk,{storage:l.storage,sessao:l.sessao});
    assert.equal(reaberta.calls.length,0);
    assert.equal(reaberta.el('#ultimo-pedido').children.length,0);
});
test('armazenamento bloqueado apos envio nao transforma pedido criado em falha nem duplica compra',async()=>{
    const l=await loja(async path=>{const resposta=await compraOk(path);if(path==='/checkout')l.bloquearArmazenamento();return resposta;});await l.calcular();await l.selecionar('cotacao');
    await l.finalizar();assert.match(l.el('#store-feedback').textContent,/Pedido 42 criado.*Anote/);
    assert.match(l.el('#order-number').textContent,/#42/);
    await l.finalizar();assert.equal(l.calls.filter(c=>c.path==='/checkout').length,1);
});

test('pagamento mostra a foto do item e usa iniciais em caso de erro', async () => {
    const imagemUrl = '/uploads/produtos/exemplo.jpg';
    const l = await loja(undefined, { produtos: [{ ...produto, imagemUrl }] });
    preencherEntrega(l);
    await l.calcular();
    await l.selecionar('cotacao');
    l.api.navegarEtapa('pagamento');
    const foto = l.el('#payment-items').children[0].children[0];
    assert.equal(foto.children[0].src, imagemUrl);
    await foto.children[0].emit('error');
    assert.equal(foto.textContent, 'PR');
});

test('revisão reflete a troca de endereço e os itens antes de criar o pedido', async () => {
    const l = await loja();
    preencherEntrega(l);
    await l.calcular();
    await l.selecionar('cotacao');
    l.api.navegarEtapa('pagamento');
    const [foto, nome, valor] = l.el('#payment-items').children[0].children;
    assert.equal(foto.textContent, 'PR');
    assert.equal(nome.textContent, '2 × Produto');
    assert.match(valor.textContent, /20,00/);
    assert.match(l.el('#payment-subtotal').textContent, /20,00/);
    assert.match(l.el('#payment-shipping').textContent, /18,75/);
    l.api.navegarEtapa('entrega');
    l.el('#endereco-entrega').value = 'outro';
    await l.el('#endereco-entrega').emit('change');
    preencherEntrega(l, {...endereco, endereco:'Rua alternativa', complemento:'Apto 2'});
    await l.calcular();
    await l.selecionar('cotacao');
    l.api.navegarEtapa('pagamento');
    assert.match(l.el('#payment-address').textContent, /Rua alternativa, 10 · Apto 2/);
    assert.equal(l.el('#payment-items').children.length, 1);
    assert.ok(l.calls.every(c => c.path === '/fretes/cotacao'));
});

test('diferença de preço entre carrinho e cotação impede a confirmação', async () => {
    const l = await loja(async () => json({subtotalProdutos:21, opcoes:[opcao()]}));
    await l.calcular();
    assert.match(l.el('#frete-feedback').textContent, /valor dos produtos mudou/);
    assert.equal(l.api.podeIrParaEtapa('pagamento'), false);
    assert.equal(l.el('#frete-opcoes').hidden, true);
});

test('checkout sem conta orienta login e nao cria pedido', async () => {
    const l = await loja(compraOk, {semConta:true});
    l.api.navegarEtapa('entrega');
    assert.equal(l.historico.destino, '/loja/conta?voltar=entrega');
    assert.equal(l.api.etapa(), 'resumo');
    await l.calcular();
    await l.finalizar();
    assert.equal(l.calls.length, 0);
    assert.match(l.el('#store-feedback').textContent,/conta/);
});
test('checkout da conta envia protecao contra formularios externos', async () => {
    const l=await loja(compraOk);await l.calcular();await l.selecionar('cotacao');await l.finalizar();
    assert.equal(l.calls.find(c=>c.path==='/checkout').headers['X-Loja-Cliente'],'1');
    assert.equal(l.form.elements.email.readOnly,true);
});

test('outro destino invalida o frete e preserva os rascunhos dos dois enderecos', async () => {
    const l=await loja(compraOk);
    l.form.elements.numero.value='10';l.form.elements.endereco.value='Rua principal';
    await l.calcular();await l.selecionar('cotacao');
    l.el('#endereco-entrega').value='outro';await l.el('#endereco-entrega').emit('change');
    assert.equal(l.form.elements.cep.value,'');assert.equal(l.el('#frete-opcoes').hidden,true);
    l.form.elements.cep.value='22220000';l.form.elements.numero.value='99';l.form.elements.endereco.value='Rua alternativa';
    l.el('#endereco-entrega').value='principal';await l.el('#endereco-entrega').emit('change');
    assert.equal(l.form.elements.cep.value,'01001000');assert.equal(l.form.elements.numero.value,'10');
    l.el('#endereco-entrega').value='outro';await l.el('#endereco-entrega').emit('change');
    assert.equal(l.form.elements.cep.value,'22220000');assert.equal(l.form.elements.numero.value,'99');
    await l.calcular();await l.selecionar('cotacao');await l.finalizar();
    const enviado=l.calls.find(c=>c.path==='/checkout').body;
    assert.equal(enviado.enderecoEntrega,'outro');assert.equal(enviado.cliente.cep,'22220000');assert.equal(enviado.cliente.endereco,'Rua alternativa');
});


test('resposta perdida recupera o mesmo pedido sem reenviar a compra', async () => {
    let salvo = false;
    const l = await loja(async path => {
        if (path === '/fretes/cotacao') return json({subtotalProdutos:20,opcoes:[opcao()]});
        if (path.startsWith('/checkout/')) return salvo ? compraOk(path) : json({},false,404);
        salvo = true; throw new TypeError('Failed to fetch');
    });
    await l.calcular();await l.selecionar('cotacao');await l.finalizar();
    assert.match(l.el('#store-feedback').textContent,/Tente finalizar novamente/);
    const chave = l.calls.find(c=>c.path==='/checkout').headers['Idempotency-Key'];
    assert.equal(l.sessao.get('hkCheckoutTentativa:1'),chave);
    await l.finalizar();
    assert.equal(l.calls.filter(c=>c.path==='/checkout').length,1);
    assert.match(l.el('#order-number').textContent,/#42/);
});

test('recarregar apos resposta perdida recupera antes de exigir novo frete', async () => {
    const l = await loja(async path => path === '/fretes/cotacao' ? json({subtotalProdutos:20,opcoes:[opcao()]}) : Promise.reject(Error('Rede')));
    await l.calcular();await l.selecionar('cotacao');await l.finalizar();
    const r = await loja(compraOk,{storage:l.storage,sessao:l.sessao,recuperacao:true});
    assert.match(r.el('#order-number').textContent,/#42/);
    assert.equal(r.calls.filter(c=>c.path==='/checkout').length,0);
    assert.ok(r.calls[0].path.startsWith('/checkout/'));
});

test('tentativa sem pedido conserva a chave mesmo apos falha e correcao de dados', async () => {
    const l=await loja(async path=>path==='/fretes/cotacao'?json({subtotalProdutos:20,opcoes:[opcao()]}):json({},false,path==='/checkout'?400:404));
    await l.calcular();await l.selecionar('cotacao');await l.finalizar();
    l.form.elements.numero.value='88';await l.finalizar();
    const posts=l.calls.filter(c=>c.path==='/checkout');assert.equal(posts.length,2);
    assert.equal(posts[0].headers['Idempotency-Key'],posts[1].headers['Idempotency-Key']);
});

test('armazenamento indisponivel antes da compra impede envio sem protecao', async () => {
    const l=await loja(compraOk);await l.calcular();await l.selecionar('cotacao');l.bloquearArmazenamento();
    await l.finalizar();assert.equal(l.calls.filter(c=>c.path==='/checkout').length,0);
    assert.match(l.el('#store-feedback').textContent,/armazenamento/);
});

test('retorno do login abre a entrega e permite comparar fretes sem seleção automática', async () => {
    const l = await loja(async () => json({subtotalProdutos:20, opcoes:[opcao(), {...opcao("rapido"), valor:25}]}), {hash:'#entrega'});
    assert.equal(l.api.etapa(), 'entrega');
    await l.calcular();
    assert.equal(l.el('#frete-opcoes').children.length, 2);
    assert.equal(l.el('#frete-opcoes').querySelector('input:checked'), undefined);
    await l.selecionar('rapido');
    assert.match(l.el('#frete-total').textContent, /45,00/);
});

test('produto sem medidas impede retomar entrega e pode ser removido sem perder os outros itens', async () => {
    const outro = { ...produto, id: 2, nome: 'Outro', medidasEnvioPendentes: [] };
    const storage = new Map([['lojaJapaoCarrinho', JSON.stringify([
        {produto, quantidade: 2}, {produto: outro, quantidade: 1}
    ])]]);
    const tela = await loja(undefined, {
        storage, hash: '#entrega',
        produtos: [{ ...produto, medidasEnvioPendentes: ['alturaCm'] }, outro]
    });
    const avancar = tela.el('[data-next-step="entrega"]');
    assert.equal(tela.api.etapa(), 'resumo');
    assert.equal(avancar.disabled, true);
    assert.equal(tela.api.podeIrParaEtapa('entrega'), false);
    await tela.calcular();
    assert.equal(tela.calls.length, 0);
    const info = tela.el('#cart-items').children[0].children[1];
    assert.match(info.children[1].textContent, /Entrega indisponível/);
    await info.children[2].emit('click');
    assert.equal(avancar.disabled, false);
    assert.equal(tela.api.podeIrParaEtapa('entrega'), true);
    assert.deepEqual(JSON.parse(storage.get('lojaJapaoCarrinho')).map(i => i.produto.id), [2]);
});

test('retirada grátis sem medidas e consulta por WhatsApp sem cobrança automática', async () => {
    const retirada = { ...opcao(), ambiente: 'local', servicoId: 'retirada', servico: 'Retirada no local',
        transportadora: 'Loja', whatsapp: '11900000000', prazoDias: null, valor: 0 };
    const tela = await loja(async () => json({subtotalProdutos:20, opcoes:[retirada]}), {
        produtos:[{ ...produto, entregaLocal:true, medidasEnvioPendentes:['alturaCm'] }]
    });
    await tela.calcular();
    assert.equal(tela.el('#consultar-entrega').hidden, false);
    assert.match(tela.el('#frete-feedback').textContent, /calcular a distância/);
    assert.ok(tela.el('#consultar-entrega').href.startsWith('https://wa.me/5511900000000?'));
    assert.equal(tela.api.podeIrParaEtapa('pagamento'), false);
    await tela.selecionar('cotacao');
    assert.match(tela.el('#frete-total').textContent, /20,00/);
    tela.api.navegarEtapa('pagamento');
    assert.match(tela.el('#payment-entrega').textContent, /WhatsApp/);
    assert.doesNotMatch(tela.el('#payment-entrega').textContent, /postagem/);
});
