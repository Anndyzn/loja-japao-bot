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
