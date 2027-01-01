import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import nodemailer from 'nodemailer';
const nome=process.env.CONSISTENCIA_DATABASE_NAME;
if(!/^loja_japao_test_[a-f0-9]{32}$/.test(nome??'') || new URL(process.env.DATABASE_URL).pathname!=='/'+nome) {
    throw Error('Execute npm run test:consistencia para usar um banco temporario isolado.');
}
const uploadsTeste = await mkdtemp(join(tmpdir(), 'loja-galeria-teste-'));
process.env.UPLOADS_DIR = uploadsTeste;
const {prisma}=await import('../src/lib/prisma.ts');
const {criarPedido:criarPedidoReal,atualizarStatusPedidoPorId:status,atualizarRastreioPedidoPorId:rastreio,obterPedidoPorId}=await import('../src/services/pedidos.service.ts');
const {conferirEstoqueDevolucao,orientarPosVenda,confirmarRecebimento,solicitarPosVenda,atualizarPosVenda}=await import('../src/services/pos-venda.service.ts');
const {obterAcompanhamentoPedido}=await import('../src/services/acompanhamento.service.ts');
const {obterResumoDashboard}=await import('../src/services/dashboard.service.ts');
const {processarEmailsPedido}=await import('../src/services/email-pedido.service.ts');
const {registrarDevolucaoPix}=await import('../src/services/pix-devolucao.service.ts');
const {criarPagamento}=await import('../src/services/pagamentos.service.ts');
const idPixTeste=()=> 'E00000000202611291000'+randomUUID().slice(-11);
const pagar=(pedidoId,metodo)=>criarPagamento(pedidoId,metodo,idPixTeste());
const {assinarCotacaoFrete,cotarFrete,validarCotacaoFrete}=await import('../src/services/fretes.service.ts');
const {env}=await import('../src/config/env.ts');
const freteTeste={valor:18.75,servicoId:'1',servico:'PAC',transportadora:'Correios',prazoDias:5,ambiente:'sandbox'};
async function criarPedido(clienteId,itens,observacao) {
    const produtos=await prisma.produto.findMany({where:{id:{in:itens.map(i=>i.produtoId)}}});
    const clienteAtual=await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}});
    const token=assinarCotacaoFrete(freteTeste,itens.map(i=>({produto:produtos.find(p=>p.id===i.produtoId),quantidade:i.quantidade})),clienteAtual.cep).token;
    return criarPedidoReal(clienteId,itens,observacao,{freteToken:token});
}
after(async () => {
    await prisma.$disconnect();
    const caminho = resolve(uploadsTeste);
    assert.equal(dirname(caminho), resolve(tmpdir()));
    assert.match(basename(caminho), /^loja-galeria-teste-[\w-]+$/);
    await rm(caminho, { recursive: true, force: true });
});
const cliente=await prisma.cliente.create({data:{nome:'Cliente teste',telefone:'11999990000',endereco:'Rua teste',cep:'01001000',numero:'1',bairro:'Centro',cidade:'Sao Paulo',estado:'SP'}});
async function produto(estoque=5){return prisma.produto.create({data:{nome:'Produto teste',preco:10,estoque,pesoKg:0.2,alturaCm:5,larguraCm:12,comprimentoCm:18}});}
async function criar(p,quantidade=1){return criarPedido(cliente.id,[{produtoId:p.id,quantidade}],undefined);}
async function fixture(){const p=await produto();const result=await criar(p);assert.ok(result.pedido);return {p,id:result.pedido.id};}
async function estoque(p){return (await prisma.produto.findUniqueOrThrow({where:{id:p.id}})).estoque;}
async function estado(id){return prisma.pedido.findUniqueOrThrow({where:{id},include:{pagamentos:true,historico:true}});}

test('pós-venda avisa sobre a solicitação e o Pix devolvido, com nova tentativa quando o SMTP falha', async (t) => {
    const email = 'posvenda@example.com';
    const conta = await prisma.contaCliente.create({ data: { email, cliente: { create: {
        nome: 'Cliente de teste de avisos', telefone: '11999998888', endereco: 'Rua teste', cep: '01001000',
        numero: '1', bairro: 'Centro', cidade: 'São Paulo', estado: 'SP'
    } } } });
    const p = await produto();
    const { pedido } = await criarPedido(conta.clienteId, [{ produtoId: p.id, quantidade: 1 }], undefined);
    const { solicitacao } = await solicitarPosVenda(pedido.id, conta.clienteId, 'cancelamento', 'Teste de e-mail');
    assert.equal((await solicitarPosVenda(pedido.id, conta.clienteId, 'cancelamento', 'Teste de e-mail')).criadoAgora, false);
    const { pagamento } = await pagar(pedido.id, 'pix');
    assert.ok((await status(pedido.id, 'cancelado')).pedido);
    await atualizarPosVenda(pedido.id, solicitacao.id, 'encerrada', 'Cancelamento confirmado pela loja.');
    assert.equal((await obterAcompanhamentoPedido(pedido.id, conta.clienteId)).acompanhamento.devolucaoPixPendente, true);
    const fila = await obterResumoDashboard();
    assert.equal(fila.pedidos.acoes.pos_venda, 1);
    assert.equal(fila.pedidosComAcao.find(item => item.id === pedido.id)?.devolucaoPixPendente, true);
    const devolucao = { pixEndToEndId: pagamento.pixEndToEndId, pixDevolucaoId: 'D' + idPixTeste().slice(1), valor: pagamento.valor.toFixed(2) };
    await registrarDevolucaoPix(pedido.id, devolucao);
    assert.equal((await registrarDevolucaoPix(pedido.id, devolucao)).jaRegistrada, true);
    assert.equal((await obterAcompanhamentoPedido(pedido.id, conta.clienteId)).acompanhamento.mensagem, 'Pedido cancelado. Pix devolvido.');
    assert.equal((await obterResumoDashboard()).pedidos.acoes.pos_venda, 0);

    const mensagens = [];
    let falharRecebimento = true;
    t.mock.method(nodemailer, 'createTransport', () => ({ async sendMail(mensagem) {
        assert.equal(mensagem.to.address, email);
        if (falharRecebimento && mensagem.subject.startsWith('Solicitação')) {
            falharRecebimento = false;
            throw Error('SMTP simulado indisponível');
        }
        mensagens.push(mensagem);
        return { accepted: [email] };
    } }));
    const config = { host: 'smtp.example.com', port: 587, user: 'loja@example.com', password: 'teste',
        remetente: 'loja@example.com', origem: 'https://loja.example' };
    await Promise.all([processarEmailsPedido(config), processarEmailsPedido(config)]);
    assert.deepEqual(mensagens.map(m => m.subject.split(' — ')[0]).sort(), ['Pedido cancelado', 'Pix devolvido']);
    assert.equal(await prisma.emailPedido.count({ where: { pedidoId: pedido.id, estado: 'superado' } }), 2);
    assert.equal((await prisma.emailPedido.findUniqueOrThrow({ where: { pagamentoId: pagamento.id } })).estado, 'enviado');
    const recebimento = await prisma.emailPedido.findUniqueOrThrow({ where: { solicitacaoId: solicitacao.id } });
    assert.equal(recebimento.estado, 'pendente');
    assert.equal(recebimento.tentativas, 1);
    assert.ok(recebimento.proximaTentativaEm > new Date());
    await prisma.emailPedido.update({ where: { id: recebimento.id }, data: { proximaTentativaEm: new Date(0) } });
    await processarEmailsPedido(config);
    await processarEmailsPedido(config);
    assert.equal(mensagens.length, 3);
    assert.match(mensagens[2].subject, /Solicitação recebida/);
    for (const mensagem of mensagens) {
        assert.ok(mensagem.text.includes('https://loja.example/loja/acompanhamento?pedido=' + pedido.id));
        assert.ok(!mensagem.text.includes(pagamento.pixEndToEndId));
    }
    assert.equal((await prisma.emailPedido.findUniqueOrThrow({ where: { solicitacaoId: solicitacao.id } })).estado, 'enviado');
});

test('avisos de pedido acompanham o Pix até a entrega sem duplicar mensagens', async (t) => {
    const email = 'etapas@example.com';
    const conta = await prisma.contaCliente.create({ data: { email, cliente: { create: {
        nome: 'Teste de etapas', telefone: '11977770000', endereco: 'Rua privada', cep: '01001000',
        numero: '1', bairro: 'Centro', cidade: 'São Paulo', estado: 'SP'
    } } } });
    const mensagens = [];
    t.mock.method(nodemailer, 'createTransport', () => ({ async sendMail(mensagem) {
        mensagens.push(mensagem);
        return { accepted: [email] };
    } }));
    const config = { host: 'smtp.example.com', port: 587, user: 'loja@example.com', password: 'teste',
        remetente: 'loja@example.com', origem: 'https://loja.example' };
    const p = await produto();
    const { pedido } = await criarPedido(conta.clienteId, [{ produtoId: p.id, quantidade: 1 }]);
    const id = pedido.id;
    await processarEmailsPedido(config);
    const { pagamento } = await pagar(id, 'pix');
    await processarEmailsPedido(config);
    await rastreio(id, 'Correios', 'BR123');
    await status(id, 'enviado');
    await status(id, 'enviado');
    await Promise.all([processarEmailsPedido(config), processarEmailsPedido(config)]);
    await confirmarRecebimento(id, conta.clienteId);
    await confirmarRecebimento(id, conta.clienteId);
    await processarEmailsPedido(config);
    await processarEmailsPedido(config);
    assert.deepEqual(mensagens.map(m => m.subject), [
        'Pedido recebido', 'Pagamento confirmado', 'Pedido enviado', 'Entrega confirmada'
    ].map(titulo => titulo + ' — pedido #' + id));
    assert.match(mensagens[2].text, /Correios.*BR123/s);
    for (const mensagem of mensagens) {
        assert.equal(mensagem.to.address, email);
        assert.ok(mensagem.text.includes('https://loja.example/loja/acompanhamento?pedido=' + id));
        assert.ok(!mensagem.text.includes(pagamento.pixEndToEndId));
        assert.ok(!mensagem.text.includes('Rua privada'));
    }
    const semConta = await fixture();
    await processarEmailsPedido(config);
    assert.equal(mensagens.length, 4);
    assert.equal((await prisma.emailPedido.findFirstOrThrow({where:{pedidoId: semConta.id}})).estado, 'sem_destinatario');
});

test('retirada e entrega local com Pix, avisos, reembolso integral e reposição única', async t => {
    const email = 'local@example.com';
    const conta = await prisma.contaCliente.create({ data: { email, cliente: { create: {
        nome: 'Teste local', telefone: '11955550321', endereco: 'Rua de teste', cep: '07100001',
        numero: '1', bairro: 'Centro', cidade: 'Guarulhos', estado: 'SP'
    } } } });
    const anterior = { ...env };
    t.after(() => Object.assign(env, anterior));
    Object.assign(env, { ENTREGA_LOCAL: true, ORIGEM_FIXA: { latitude: -23, longitude: -46 }, LOJA_WHATSAPP: '11900000000' });
    t.mock.method(globalThis, 'fetch', async () => Response.json({ cep: '07100001', address: 'Rua de teste', lat: -23.06, lng: -46 }));
    const config = { host: 'smtp.example.com', port: 587, user: 'loja@example.com', password: 'teste',
        remetente: 'loja@example.com', origem: 'https://loja.example' };
    const mensagens = [];
    t.mock.method(nodemailer, 'createTransport', () => ({ async sendMail(mensagem) {
        mensagens.push(mensagem);
        return { accepted: [email] };
    } }));
    const p = await produto();
    const itens = [{ produtoId: p.id, quantidade: 1 }];
    const { opcoes } = await cotarFrete('07100001', itens);
    assert.deepEqual(opcoes.map(o => o.valor), [30, 0]);
    for (const opcao of opcoes) {
        const retirada = opcao.servicoId === 'retirada';
        const saldoInicial = await estoque(p);
        const { pedido } = await criarPedidoReal(conta.clienteId, itens, undefined, { freteToken: opcao.token });
        await processarEmailsPedido(config);
        const { pagamento } = await pagar(pedido.id, 'pix');
        assert.equal(Number(pagamento.valor), 10 + opcao.valor);
        await processarEmailsPedido(config);
        await status(pedido.id, 'enviado');
        await processarEmailsPedido(config);
        await confirmarRecebimento(pedido.id, conta.clienteId);
        await processarEmailsPedido(config);
        const avisos = mensagens.filter(m => m.to.address === email && m.subject.endsWith(' #' + pedido.id));
        assert.deepEqual(avisos.map(m => m.subject.split(' — ')[0]), ['Pedido recebido', 'Pagamento confirmado',
            retirada ? 'Pedido pronto para retirada' : 'Saiu para entrega', 'Entrega confirmada']);
        assert.doesNotMatch(avisos[2].text, /rastreio|transportadora/i);
        if (retirada) {
            assert.match(avisos[1].text, /retirada/);
            assert.doesNotMatch(avisos[1].text, /enviado/);
            assert.match(avisos[2].text, /WhatsApp/);
        }

        const { solicitacao } = await solicitarPosVenda(pedido.id, conta.clienteId, 'devolucao', null);
        await processarEmailsPedido(config);
        await atualizarPosVenda(pedido.id, solicitacao.id, 'em_atendimento');
        const dadosPix = {
            pixEndToEndId: pagamento.pixEndToEndId,
            pixDevolucaoId: 'D' + idPixTeste().slice(1),
            valor: pagamento.valor.toFixed(2)
        };
        if (!retirada) {
            await assert.rejects(registrarDevolucaoPix(pedido.id, { ...dadosPix, valor: '10.00' }), { status: 409 });
        }
        await registrarDevolucaoPix(pedido.id, dadosPix);
        await processarEmailsPedido(config);
        await registrarDevolucaoPix(pedido.id, dadosPix);
        await processarEmailsPedido(config);
        const posVenda = mensagens.filter(m => m.subject.endsWith(' #' + pedido.id)).slice(4);
        assert.deepEqual(posVenda.map(m => m.subject.split(' — ')[0]), ['Solicitação recebida', 'Pix devolvido']);
        assert.ok(posVenda.every(m => m.to.address === email));
        assert.ok(posVenda[1].text.includes(dadosPix.valor.replace('.', ',')));
        await atualizarPosVenda(pedido.id, solicitacao.id, 'encerrada', 'Devolução integral realizada.');
        const { acompanhamento } = await obterAcompanhamentoPedido(pedido.id, conta.clienteId);
        assert.equal(acompanhamento.mensagem, 'Pix devolvido.');
        assert.equal(await estoque(p), saldoInicial - 1);
        const [item] = (await obterPedidoPorId(pedido.id)).itens;
        await conferirEstoqueDevolucao(pedido.id, item.itemId, 1);
        await conferirEstoqueDevolucao(pedido.id, item.itemId, 1);
        assert.equal(await estoque(p), saldoInicial);
    }
});

test('seed de producao sem arquivo .env cria apenas o admin e preserva a senha ao repetir', async t => {
    const pastaSemEnv = await mkdtemp(join(tmpdir(), 'loja-seed-'));
    t.after(() => rmdir(pastaSemEnv));
    const script = fileURLToPath(new URL('../scripts/seed.mjs', import.meta.url));
    const email = 'admin-seed@example.com';
    const senha = 'Senha-De-SEED-123!';
    const rodarSeed = senhaAdmin => execFileSync(process.execPath, [script], {
        cwd: pastaSemEnv,
        stdio: 'pipe',
        env: {
            ...process.env,
            NODE_ENV: 'production',
            ADMIN_EMAIL: '  ADMIN-SEED@EXAMPLE.COM  ',
            ADMIN_PASSWORD: senhaAdmin
        }
    });

    const produtosAntes = await prisma.produto.count();
    const clientesAntes = await prisma.cliente.count();
    const adminsAntes = await prisma.admin.count();
    assert.throws(() => rodarSeed('admin123'), { status: 1 });
    assert.equal(await prisma.admin.count(), adminsAntes);

    const { loginAdmin } = await import('../src/services/auth.service.ts');
    rodarSeed(senha);
    const login = await loginAdmin(email, senha);
    assert.equal(login?.admin.email, email);

    const outraSenha = 'Outra-Senha-SEED-123!';
    rodarSeed(outraSenha);
    assert.equal((await loginAdmin(email, senha))?.admin.id, login.admin.id);
    assert.equal(await loginAdmin(email, outraSenha), undefined);
    assert.equal(await prisma.admin.count(), adminsAntes + 1);
    assert.equal(await prisma.produto.count(), produtosAntes);
    assert.equal(await prisma.cliente.count(), clientesAntes);
});

test('solicitacao de cancelamento registra atendimento sem alterar pagamento, pedido ou estoque', async()=>{
    const {p,id}=await fixture();
    await pagar(id,'pix');
    const antes=await estoque(p);
    await assert.rejects(solicitarPosVenda(id, cliente.id+999, 'cancelamento', 'Quero cancelar'), {status:404});
    const primeira=await solicitarPosVenda(id, cliente.id, 'cancelamento', 'Quero cancelar');
    assert.equal(primeira.criadoAgora,true);
    const repetida=await solicitarPosVenda(id, cliente.id, 'cancelamento', 'Quero cancelar');
    assert.equal(repetida.criadoAgora,false);
    await assert.rejects(solicitarPosVenda(id, cliente.id, 'devolucao', null), {status:409});
    await atualizarPosVenda(id, primeira.solicitacao.id, 'em_atendimento', null);
    await assert.rejects(atualizarPosVenda(id, primeira.solicitacao.id, 'encerrada', 'curto'), {status:400});
    const encerrada=await atualizarPosVenda(id, primeira.solicitacao.id, 'encerrada', 'Atendimento registrado; reembolso sera verificado.');
    assert.equal(encerrada.status,'encerrada');
    const pedido=await estado(id);
    assert.equal(pedido.status,'pago');
    assert.equal(pedido.pagamentos.length,1);
    assert.equal(await estoque(p),antes);
});

test('orientação é editável só durante o atendimento e não substitui a solução final', async () => {
    const {id} = await fixture();
    const {solicitacao} = await solicitarPosVenda(id, cliente.id, 'problema', 'Dúvida');
    const publicar = texto => orientarPosVenda(id, solicitacao.id, texto);
    const consultar = async () => (await obterAcompanhamentoPedido(id, cliente.id)).acompanhamento.solicitacoesPosVenda[0];
    await assert.rejects(publicar('Aguarde'), {status:409});
    await atualizarPosVenda(id, solicitacao.id, 'em_atendimento', null);
    await assert.rejects(publicar('  '), {status:400});
    await assert.rejects(publicar('a'.repeat(501)), {status:400});
    await assert.rejects(orientarPosVenda(id + 1, solicitacao.id, 'Outro pedido'), {status:409});
    await publicar('Aguarde');
    await publicar(' Vamos conferir a entrega. ');
    const aberta = await consultar();
    assert.equal(aberta.orientacao, 'Vamos conferir a entrega.');
    assert.equal(aberta.status, 'em_atendimento');
    assert.equal(aberta.resolucao, null);
    await atualizarPosVenda(id, solicitacao.id, 'encerrada', 'Entrega conferida.');
    await assert.rejects(publicar('Outra mensagem'), {status:409});
    const final = await consultar();
    assert.equal(final.orientacao, null);
    assert.equal(final.resolucao, 'Entrega conferida.');
});

test('duas confirmacoes simultaneas registram um unico Pix e historico',async()=>{
    const {p,id}=await fixture();const resultados=await Promise.all([pagar(id,'pix'),pagar(id,'pix')]);
    assert.equal(resultados.filter(r=>r.pagamento).length,1);assert.equal(resultados.filter(r=>r.mensagemErro).length,1);
    const pedido=await estado(id);assert.equal(pedido.status,'pago');assert.equal(pedido.pagamentos.length,1);
    assert.equal(pedido.historico.filter(h=>h.status==='pago').length,1);assert.equal(await estoque(p),4);
});
test('cancelamentos simultaneos e repetidos devolvem estoque uma unica vez',async()=>{
    const {p,id}=await fixture();await Promise.all([status(id,'cancelado'),status(id,'cancelado')]);await status(id,'cancelado');
    const pedido=await estado(id);assert.equal(pedido.status,'cancelado');assert.equal(await estoque(p),5);
    assert.equal(pedido.historico.filter(h=>h.status==='cancelado').length,1);
    assert.ok((await pagar(id,'pix')).mensagemErro);assert.ok((await status(id,'pendente')).mensagemErro);
});
test('Pix concorrente com cancelamento nao reabre pedido nem duplica estoque',async()=>{
    const {p,id}=await fixture();await Promise.all([pagar(id,'pix'),status(id,'cancelado')]);
    const pedido=await estado(id);assert.equal(pedido.status,'cancelado');assert.ok(pedido.pagamentos.length<=1);
    assert.equal(await estoque(p),5);assert.ok((await pagar(id,'pix')).mensagemErro);
});
test('duas compras da ultima unidade aprovam somente um pedido',async()=>{
    const p=await produto(1);const resultados=await Promise.all([criar(p),criar(p)]);
    assert.equal(resultados.filter(r=>r.pedido).length,1);assert.equal(resultados.filter(r=>r.mensagemErro).length,1);
    assert.equal(await estoque(p),0);assert.equal(await prisma.itemPedido.count({where:{produtoId:p.id}}),1);
});
test('compras com produtos em ordem inversa terminam sem estoque negativo',async()=>{
    const a=await produto(2),b=await produto(2);
    const comprar=itens=>criarPedido(cliente.id,itens.map(p=>({produtoId:p.id,quantidade:1})),undefined);
    const resultados=await Promise.all([comprar([a,b]),comprar([b,a])]);
    assert.ok(resultados.every(r=>r.pedido));assert.equal(await estoque(a),0);assert.equal(await estoque(b),0);
});
test('produto insuficiente nao reduz parcialmente o estoque dos outros itens',async()=>{
    const a=await produto(2),b=await produto(0);
    const r=await criarPedido(cliente.id,[{produtoId:a.id,quantidade:1},{produtoId:b.id,quantidade:1}],undefined);
    assert.ok(r.mensagemErro);assert.equal(await estoque(a),2);assert.equal(await estoque(b),0);
});
test('pago so pela confirmacao Pix; envio exige pagamento e rastreio; etapas nao retrocedem',async()=>{
    const {p,id}=await fixture();assert.ok((await status(id,'pago')).mensagemErro);assert.ok((await status(id,'enviado')).mensagemErro);
    assert.equal((await estado(id)).status,'pendente');
    await pagar(id,'pix');assert.ok((await status(id,'pendente')).mensagemErro);assert.ok((await status(id,'enviado')).mensagemErro);
    await rastreio(id,'Correios','BR123');assert.ok((await status(id,'enviado')).pedido);
    await status(id,'enviado');assert.ok((await status(id,'cancelado')).mensagemErro);assert.ok((await status(id,'pago')).mensagemErro);
    assert.equal((await estado(id)).historico.filter(h=>h.status==='enviado').length,1);assert.equal(await estoque(p),4);
});

test('cancelamento aberto pausa envio até encerrar e não movimenta estoque ou pagamento', async () => {
    const { p, id } = await fixture();
    await pagar(id, 'pix');
    await rastreio(id, 'Correios', 'TESTE123');
    await assert.rejects(solicitarPosVenda(id, cliente.id, 'devolucao', null), /antes do envio/);

    const { solicitacao } = await solicitarPosVenda(id, cliente.id, 'cancelamento', 'Solicitação de teste');
    const recebido = await obterPedidoPorId(id);
    assert.equal(recebido.envioPausadoPorCancelamento, true);
    assert.equal(recebido.tipoPosVenda, 'cancelamento');
    assert.equal(recebido.statusPosVenda, 'aberta');
    assert.match((await status(id, 'enviado')).mensagemErro, /Envio pausado/);
    await atualizarPosVenda(id, solicitacao.id, 'em_atendimento', null);
    assert.equal((await obterPedidoPorId(id)).statusPosVenda, 'em_atendimento');
    assert.match((await status(id, 'enviado')).mensagemErro, /Envio pausado/);
    const pausado = await estado(id);
    assert.equal(pausado.status, 'pago');
    assert.equal(pausado.pagamentos[0].status, 'aprovado');
    assert.equal(await estoque(p), 4);

    await atualizarPosVenda(id, solicitacao.id, 'encerrada', 'Cliente decidiu continuar com o pedido.');
    const enviado = await status(id, 'enviado');
    assert.equal(enviado.pedido.status, 'enviado');
    assert.equal(enviado.pedido.envioPausadoPorCancelamento, false);
    assert.equal((await solicitarPosVenda(id, cliente.id, 'devolucao', null)).solicitacao.tipo, 'devolucao');
    assert.equal((await estado(id)).status, 'enviado');
});

test('solicitação de problema continua atendida sem bloquear a postagem', async () => {
    const {id} = await fixture();
    await pagar(id, 'pix');
    await rastreio(id, 'Correios', 'TESTE456');
    await solicitarPosVenda(id, cliente.id, 'problema', 'Dúvida sobre o produto');
    const enviado = await status(id, 'enviado');
    assert.equal(enviado.pedido.status, 'enviado');
    assert.equal(enviado.pedido.posVendaPendente, true);
});
test('somente o cliente confirma o recebimento uma vez e ainda pode solicitar devolução', async () => {
    const {p, id} = await fixture();
    const {pagamento} = await pagar(id, 'pix');
    await assert.rejects(confirmarRecebimento(id, cliente.id), {status: 409});
    await rastreio(id, 'Correios', 'TESTE789');
    await status(id, 'enviado');
    await assert.rejects(confirmarRecebimento(id, cliente.id + 1), {status: 404});
    assert.ok((await status(id, 'entregue')).mensagemErro);
    await Promise.all([confirmarRecebimento(id, cliente.id), confirmarRecebimento(id, cliente.id)]);
    const pedido = await estado(id);
    assert.equal(pedido.status, 'entregue');
    assert.equal(pedido.historico.filter(h => h.status === 'entregue').length, 1);
    assert.ok((await status(id, 'cancelado')).mensagemErro);
    await assert.rejects(solicitarPosVenda(id, cliente.id, 'cancelamento', null), {status: 409});
    await solicitarPosVenda(id, cliente.id, 'devolucao', null);
    await registrarDevolucaoPix(id, {
        pixEndToEndId: pagamento.pixEndToEndId, pixDevolucaoId: 'D' + idPixTeste().slice(1),
        valor: pagamento.valor.toFixed(2)
    });
    assert.equal((await estado(id)).pagamentos[0].status, 'reembolsado');
    assert.equal(await estoque(p), 4);
});

test('devolução nacional permite repor parte ou nada por item uma única vez, mesmo após encerrar', async () => {
    const a = await produto(), b = await produto();
    const {pedido} = await criarPedido(cliente.id, [{produtoId:a.id, quantidade:2}, {produtoId:b.id, quantidade:1}]);
    const id = pedido.id;
    const {pagamento} = await pagar(id, 'pix');
    await rastreio(id, 'Correios', 'TESTE123');
    await status(id, 'enviado');
    await confirmarRecebimento(id, cliente.id);
    const {solicitacao} = await solicitarPosVenda(id, cliente.id, 'devolucao', null);
    const itens = (await obterPedidoPorId(id)).itens;
    const repor = (produto, qtd) => conferirEstoqueDevolucao(id, itens.find(i => i.produtoId === produto.id).itemId, qtd);
    await assert.rejects(repor(a, 1), {status:409});
    await registrarDevolucaoPix(id, {pixEndToEndId:pagamento.pixEndToEndId,
        pixDevolucaoId:'D'+idPixTeste().slice(1), valor:pagamento.valor.toFixed(2)});
    await atualizarPosVenda(id, solicitacao.id, 'encerrada', 'Devolução concluída.');
    await assert.rejects(conferirEstoqueDevolucao(id+1, itens[0].itemId, 1), {status:404});
    for (const qtd of [-1, 1.5, 3, '1', null]) await assert.rejects(repor(a, qtd), {status:400});
    assert.equal(await estoque(a), 3);
    await Promise.all([repor(a, 1), repor(a, 1), repor(b, 0)]);
    await assert.rejects(repor(a, 2), {status:409});
    await assert.rejects(repor(b, 1), {status:409});
    assert.equal(await estoque(a), 4);
    assert.equal(await estoque(b), 4);
    const atualizado = await obterPedidoPorId(id);
    assert.ok(atualizado.itens.every(i => i.estoqueConferidoEm));
    assert.equal(atualizado.status, 'entregue');
    assert.equal((await estado(id)).pagamentos[0].status, 'reembolsado');
});

test('envio concorrente com cancelamento termina em apenas uma das etapas',async()=>{
    const {p,id}=await fixture();await pagar(id,'pix');await rastreio(id,'Correios','BR456');
    await Promise.all([status(id,'enviado'),status(id,'cancelado')]);
    const pedido=await estado(id);assert.ok(['enviado','cancelado'].includes(pedido.status));
    assert.equal(await estoque(p),pedido.status==='cancelado'?5:4);
    assert.equal(pedido.historico.filter(h=>['enviado','cancelado'].includes(h.status)).length,1);
});
test('rastreios identicos simultaneos nao duplicam historico; cancelado nao aceita rastreio',async()=>{
    const {id}=await fixture();await pagar(id,'pix');await Promise.all([rastreio(id,'Correios','BR789'),rastreio(id,'Correios','BR789')]);
    assert.equal((await estado(id)).historico.filter(h=>h.descricao.startsWith('Rastreio informado')).length,1);
    await status(id,'cancelado');assert.ok((await rastreio(id,'Correios','OUTRO')).mensagemErro);
    assert.equal((await estado(id)).codigoRastreio,'BR789');
});
test('cancelar pago preserva pagamento e devolve estoque sem registrar estorno ficticio',async()=>{
    const {p,id}=await fixture();await pagar(id,'pix');await status(id,'cancelado');
    const pedido=await estado(id);assert.equal(pedido.pagamentos.length,1);assert.equal(pedido.pagamentos[0].status,'aprovado');assert.equal(await estoque(p),5);
});
test('registros antigos inconsistentes nao permitem envio sem pagamento nem segundo pagamento',async()=>{
    const {id}=await fixture();await prisma.pedido.update({where:{id},data:{status:'pago',transportadora:'Correios',codigoRastreio:'BR123'}});
    assert.ok((await status(id,'enviado')).mensagemErro);
    await prisma.pedido.update({where:{id},data:{status:'pendente'}});
    await prisma.pagamento.create({data:{pedidoId:id,valor:10,metodo:'pix'}});
    assert.ok((await pagar(id,'pix')).mensagemErro);assert.equal((await estado(id)).pagamentos.length,1);
});
test('falha no historico reverte pagamento, cancelamento e criacao por inteiro',async()=>{
    const f=await fixture(),p=await produto(3);
    // Trigger apenas no banco descartavel: simula falha real depois das escritas.
    await prisma.$executeRawUnsafe(`CREATE FUNCTION falhar_historico_teste() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Falha de teste'; END; $$`);
    await prisma.$executeRawUnsafe(`CREATE TRIGGER falha_teste BEFORE INSERT ON "HistoricoPedido" FOR EACH ROW EXECUTE FUNCTION falhar_historico_teste()`);
    try {
        await assert.rejects(pagar(f.id,'pix'));assert.equal((await estado(f.id)).status,'pendente');assert.equal((await estado(f.id)).pagamentos.length,0);
        await assert.rejects(status(f.id,'cancelado'));assert.equal(await estoque(f.p),4);assert.equal((await estado(f.id)).status,'pendente');
        await assert.rejects(criar(p));assert.equal(await estoque(p),3);assert.equal(await prisma.itemPedido.count({where:{produtoId:p.id}}),0);
    } finally {
        await prisma.$executeRawUnsafe('DROP TRIGGER falha_teste ON "HistoricoPedido"');
        await prisma.$executeRawUnsafe('DROP FUNCTION falhar_historico_teste()');
    }
});


test('migration preserva o total dos pedidos antigos como subtotal e frete zero',async()=>{
    const legado=await prisma.pedido.findFirstOrThrow({where:{observacao:'pedido-legado-teste'}});
    assert.equal(Number(legado.total),123.45);assert.equal(Number(legado.subtotalProdutos),123.45);
    assert.equal(Number(legado.freteValor),0);assert.equal(legado.freteServico,null);
});
test('cotacao usa dados do banco, agrupa quantidades e cobra frete no Pix',async()=>{
    const p=await produto(5);const original=globalThis.fetch;
    globalThis.fetch=async(url,options)=>{
        assert.match(url,/sandbox\.melhorenvio/);
        const body=JSON.parse(options.body);assert.equal(body.from.postal_code,'01001000');assert.equal(body.products.length,1);
        assert.equal(body.products[0].quantity,2);assert.equal(body.products[0].weight,0.2);assert.equal(body.products[0].insurance_value,10);
        assert.equal(body.to.postal_code,'01001000');
        return Response.json([{id:1,name:'PAC',company:{name:'Correios'},price:'999.00',custom_price:'18.75',delivery_time:99,custom_delivery_time:5},{id:2,error:'Indisponivel'}]);
    };
    try {
        const cotacao=await cotarFrete('01001-000',[{produtoId:p.id,quantidade:1},{produtoId:p.id,quantidade:1}]);
        assert.equal(cotacao.subtotalProdutos,20);assert.equal(cotacao.opcoes.length,1);assert.equal(cotacao.opcoes[0].valor,18.75);assert.equal(cotacao.opcoes[0].prazoDias,5);
        assert.ok(!JSON.stringify(cotacao).includes(env.MELHOR_ENVIO_TOKEN));
        const pedido=(await criarPedidoReal(cliente.id,[{produtoId:p.id,quantidade:2}],undefined,{freteToken:cotacao.opcoes[0].token})).pedido;
        assert.ok(pedido);assert.equal(pedido.total,38.75);assert.equal(pedido.subtotalProdutos,20);assert.equal(pedido.freteValor,18.75);
        assert.equal((await pagar(pedido.id,'pix')).pagamento.valor,38.75);
        await status(pedido.id,'cancelado');assert.equal(await estoque(p),5);
    } finally {globalThis.fetch=original;}
});
test('frete adulterado, expirado, CEP diferente ou preco alterado nao cria pedido nem baixa estoque',async()=>{
    const p=await produto();const itens=[{produto:p,quantidade:1}];
    const token=assinarCotacaoFrete(freteTeste,itens,cliente.cep).token;
    const [body,hash]=token.split('.');const decoded=JSON.parse(Buffer.from(body,'base64url').toString());decoded.frete.valor=0;
    const adulterado=Buffer.from(JSON.stringify(decoded)).toString('base64url')+'.'+hash;
    const expirado=assinarCotacaoFrete(freteTeste,itens,cliente.cep,Date.now()-1).token;
    const outroCep=assinarCotacaoFrete(freteTeste,itens,'22041001').token;
    for(const freteToken of [undefined,adulterado,expirado,outroCep]) {
        assert.ok((await criarPedidoReal(cliente.id,[{produtoId:p.id,quantidade:1}],undefined,{freteToken})).mensagemErro);
    }
    assert.throws(()=>validarCotacaoFrete(token,[{produto:p,quantidade:2}],cliente.cep));
    await prisma.produto.update({where:{id:p.id},data:{preco:11}});
    assert.ok((await criarPedidoReal(cliente.id,[{produtoId:p.id,quantidade:1}],undefined,{freteToken:token})).mensagemErro);
    assert.equal(await estoque(p),5);assert.equal(await prisma.itemPedido.count({where:{produtoId:p.id}}),0);
});
test('pedido internacional direto exige admin e ciencia das taxas sem mexer no estoque',async()=>{
    const p=await prisma.produto.create({data:{nome:'Produto internacional',preco:100,estoque:3,tipoEnvio:'internacional_direto',publicadoNaLoja:true}});
    const itens=[{produtoId:p.id,quantidade:1}];
    assert.ok((await criarPedidoReal(cliente.id,itens,undefined,{tipoEnvio:'internacional_direto',freteInternacionalValor:45,clienteCienteTaxasImportacao:true})).mensagemErro);
    assert.ok((await criarPedidoReal(cliente.id,itens,undefined,{tipoEnvio:'internacional_direto',permitirProdutoInterno:true,freteInternacionalValor:45})).mensagemErro);
    const pedido=(await criarPedidoReal(cliente.id,itens,'Solicitacao internacional',{tipoEnvio:'internacional_direto',permitirProdutoInterno:true,freteInternacionalValor:45,clienteCienteTaxasImportacao:true})).pedido;
    assert.ok(pedido);assert.equal(pedido.tipoEnvio,'internacional_direto');assert.equal(pedido.subtotalProdutos,100);
    assert.equal(pedido.freteValor,45);assert.equal(pedido.total,145);assert.equal(pedido.clienteCienteTaxasImportacao,true);
    assert.equal(await estoque(p),3);assert.equal((await pagar(pedido.id,'pix')).pagamento.valor,145);
    await status(pedido.id,'cancelado');assert.equal(await estoque(p),3);
});
test('pedido nacional com frete manual admin soma total e mantem controle de estoque',async()=>{
    const p=await produto(4);
    assert.ok((await criarPedidoReal(cliente.id,[{produtoId:p.id,quantidade:1}],undefined,{freteManualValor:12})).mensagemErro);
    const pedido=(await criarPedidoReal(cliente.id,[{produtoId:p.id,quantidade:2}],undefined,{permitirProdutoInterno:true,freteManualValor:12})).pedido;
    assert.ok(pedido);assert.equal(pedido.tipoEnvio,'nacional');assert.equal(pedido.subtotalProdutos,20);
    assert.equal(pedido.freteValor,12);assert.equal(pedido.total,32);assert.equal(pedido.freteAmbiente,'manual');
    assert.equal(await estoque(p),2);assert.equal((await pagar(pedido.id,'pix')).pagamento.valor,32);
    await status(pedido.id,'cancelado');assert.equal(await estoque(p),4);
});
test('cotacao rejeita medidas ausentes, produtos internos sem admin, CEP e quantidades invalidos',async()=>{
    const p=await produto();const original=globalThis.fetch;
    globalThis.fetch=async()=>{throw Error('Nao deve acessar o provedor');};
    try {
        await assert.rejects(cotarFrete('xxx',[]));
        await assert.rejects(cotarFrete(cliente.cep,[{produtoId:p.id,quantidade:0}]));
        await prisma.produto.update({where:{id:p.id},data:{pesoKg:null}});
        await assert.rejects(cotarFrete(cliente.cep,[{produtoId:p.id,quantidade:1}]),/peso e medidas/);
        await prisma.produto.update({where:{id:p.id},data:{pesoKg:0.2,publicadoNaLoja:false}});
        await assert.rejects(cotarFrete(cliente.cep,[{produtoId:p.id,quantidade:1}]),/disponivel/);
    } finally {globalThis.fetch=original;}
});
test('falha ou resposta incompleta do provedor nunca vira frete gratis',async()=>{
    const p=await produto();const original=globalThis.fetch;
    const requisicao=()=>cotarFrete(cliente.cep,[{produtoId:p.id,quantidade:1}]);
    try {
        globalThis.fetch=async()=>{throw Error('Timeout');};await assert.rejects(requisicao(),/Tente novamente/);
        globalThis.fetch=async()=>new Response('',{status:401});await assert.rejects(requisicao(),/indisponivel/);
        globalThis.fetch=async()=>Response.json({erro:'formato'});await assert.rejects(requisicao(),/invalida/);
        globalThis.fetch=async()=>Response.json([{id:1,name:'PAC',company:{name:'Correios'},price:'10.00',custom_price:null,custom_delivery_time:null}]);await assert.rejects(requisicao(),/Nenhuma opcao/);
    } finally {globalThis.fetch=original;}
});
test('producao nao aceita cotacoes sandbox; medidas e origem alteradas invalidam cotacao',async()=>{
    const p=await produto();const itens=[{produto:p,quantidade:1}];const token=assinarCotacaoFrete(freteTeste,itens,cliente.cep).token;
    assert.throws(()=>validarCotacaoFrete(token,[{produto:{...p,alturaCm:7},quantidade:1}],cliente.cep));
    const origem=env.FRETE_CEP_ORIGEM;const producao=env.IS_PRODUCTION;
    try {
        env.FRETE_CEP_ORIGEM='22041001';assert.throws(()=>validarCotacaoFrete(token,itens,cliente.cep));
        env.FRETE_CEP_ORIGEM=origem;env.IS_PRODUCTION=true;assert.throws(()=>validarCotacaoFrete(token,itens,cliente.cep));
    } finally {env.FRETE_CEP_ORIGEM=origem;env.IS_PRODUCTION=producao;}
});

test('contas de clientes e checkout autenticado via HTTP', async t => {
    const {default:express}=await import('express');
    const {once}=await import('node:events');
    const {checkoutRoutes}=await import('../src/routes/checkout.routes.ts');
    const {produtosRoutes}=await import('../src/routes/produtos.routes.ts');
    const {dashboardRoutes}=await import('../src/routes/dashboard.routes.ts');
    const {contaClienteRoutes}=await import('../src/routes/conta-cliente.routes.ts');
    const {clientesRoutes}=await import('../src/routes/clientes.routes.ts');
    const {pedidosRoutes}=await import('../src/routes/pedidos.routes.ts');
    const {pagamentosRoutes}=await import('../src/routes/pagamentos.routes.ts');
    const {solicitacoesRoutes}=await import('../src/routes/solicitacoes.routes.ts');
    const {authRoutes}=await import('../src/routes/auth.routes.ts');
    const {homeRoutes}=await import('../src/routes/home.routes.ts');
    const {VERSAO_AVISOS_CADASTRO}=await import('../src/config/avisos-cadastro.ts');
    const {fretesRoutes}=await import('../src/routes/fretes.routes.ts');
    const {gerarHashSenha}=await import('../src/utils/senhas.ts');
    const {tratarErros,tratarRotaNaoEncontrada}=await import('../src/middlewares/erros.middleware.ts');
    const {hashTokenCliente,entrarContaCliente,criarSessaoCliente}=await import('../src/services/conta-cliente.service.ts');
    const {limitarEscritaPublica}=await import('../src/middlewares/rate-limit.middleware.ts');
    const app=express();app.use(express.json({limit:'8mb'}));
    app.post('/teste-limite-publico',limitarEscritaPublica,(_req,res)=>res.json({ok:true}));
    // IPs distintos isolam os cenarios do limitador; so este servidor de teste confia no header.
    app.set('trust proxy',true);
    app.use('/auth',authRoutes);
    app.use('/',homeRoutes);
    app.use('/fretes',fretesRoutes);
    app.use('/produtos',produtosRoutes);
    app.use('/dashboard',dashboardRoutes);app.use('/checkout',checkoutRoutes);app.use('/conta',contaClienteRoutes);app.use('/clientes',clientesRoutes);
    app.use('/pedidos',pedidosRoutes);app.use('/pagamentos',pagamentosRoutes);app.use('/solicitacoes',solicitacoesRoutes);app.use(tratarRotaNaoEncontrada);app.use(tratarErros);
    const server=app.listen(0,'127.0.0.1');await once(server,'listening');
    const base='http://127.0.0.1:'+server.address().port;
    let tokenAdmin;
    let requisicao=0;
    async function request(rota,{body,cookie,admin=false,headers={},method=body===undefined?'GET':'POST'}={}){
        const r=await fetch(base+rota,{method,headers:{
            'Idempotency-Key':randomUUID(),'Content-Type':'application/json','X-Loja-Cliente':'1','X-Forwarded-For':'192.0.2.'+(++requisicao),
            ...(cookie?{Cookie:cookie}:{}),...(admin?{Authorization:'Bearer '+tokenAdmin}:{}),...headers
        },...(body===undefined?{}:{body:JSON.stringify(body)})});
        return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0],headers:r.headers};
    }
    function cpfTeste(numero) {
        let cpf=String(numero).padStart(9,'0');
        for(const tamanho of [9,10]) { let soma=0;for(let i=0;i<tamanho;i++)soma+=Number(cpf[i])*(tamanho+1-i);const resto=soma%11;cpf+=resto<2?0:11-resto; }
        return cpf;
    }
    const cadastro={nome:'Conta teste',cpf:'111.444.777-35',email:'conta@example.com',telefone:'11911112222',senha:'Senha-forte-teste-123',ciencia:'sim',versaoAvisos:VERSAO_AVISOS_CADASTRO};
    const dados={nome:cadastro.nome,cpf:cadastro.cpf,telefone:cadastro.telefone,cep:'01001000',endereco:'Rua primeira',numero:'22',bairro:'Centro',cidade:'Sao Paulo',estado:'SP'};
    const post=(rota,body,cookie,extra={})=>request(rota,{body,cookie,...extra});
    async function criarAdminTeste(email,senha) {
        return prisma.admin.create({data:{nome:'Admin de teste',email,senhaHash:gerarHashSenha(senha)}});
    }
    async function compra(p,alteracoes={}){
        const clienteEntrega={...dados,...alteracoes};
        const freteToken=assinarCotacaoFrete(freteTeste,[{produto:p,quantidade:1}],clienteEntrega.cep).token;
        return {cliente:clienteEntrega,itens:[{produtoId:p.id,quantidade:1}],freteToken};
    }
    const {emailRecuperacao}=await import('../src/services/email-recuperacao.service.ts');
    const {aguardarEnviosRecuperacao}=await import('../src/services/recuperacao-senha.service.ts');
    let emailAtivo=false, falharEmail=false;const emails=[];
    const disponibilidadeMock=mock.method(emailRecuperacao,'disponivel',()=>emailAtivo);
    const envioMock=mock.method(emailRecuperacao,'enviar',async(email,token)=>{if(falharEmail)throw Error('Falha SMTP de teste');emails.push({email,token});});
    let cookie,clienteId,primeiroPedido;
    try {
        const credencialAdmin={email:'admin-teste@example.com',senha:'Senha inicial de teste 1'};
        await criarAdminTeste(credencialAdmin.email,credencialAdmin.senha);
        const login=await post('/auth/login',credencialAdmin);
        assert.equal(login.status,200);
        tokenAdmin=login.body.token;

        await t.test('admin zera falhas após sucesso e compartilha o bloqueio entre painel e API', async sub => {
            const credencial = {email:'limite-admin@example.com', senha:'Senha inicial painel teste'};
            await criarAdminTeste(credencial.email, credencial.senha);
            const headers = {'X-Loja-Admin':'1', Origin:base, 'X-Forwarded-For':'198.51.100.93'};
            const entrar = senha => post('/auth/sessao', {...credencial, senha}, undefined, {headers});
            for (let ciclo = 0; ciclo < 2; ciclo++) {
                for (let i = 1; i < env.ADMIN_LOGIN_MAX_TENTATIVAS; i++) {
                    assert.equal((await entrar('incorreta')).status, 401);
                }
                if (!ciclo) assert.equal((await entrar(credencial.senha)).status, 200);
            }
            const bloqueio = await entrar('incorreta');
            assert.equal(bloqueio.status, 429);
            assert.ok(Number(bloqueio.headers.get('retry-after')) > 0);
            const api = await post('/auth/login', {...credencial, email:credencial.email.toUpperCase()}, undefined, {headers});
            assert.equal(api.status, 429);
            assert.equal(api.body.tentarNovamenteEm, bloqueio.body.tentarNovamenteEm);
            const fim = Date.parse(bloqueio.body.tentarNovamenteEm);
            let agora = fim - 1;
            sub.mock.method(Date, 'now', () => agora);
            assert.equal((await entrar(credencial.senha)).status, 429);
            agora = fim;
            assert.equal((await entrar(credencial.senha)).status, 200);
        });

        await t.test('painel guarda a sessão em cookie e encerra o acesso no servidor',async()=>{
            const credencial={email:'admin-painel@example.com',senha:'Senha inicial painel teste'};
            const adminPainel=await criarAdminTeste(credencial.email,credencial.senha);
            const headers={'X-Loja-Admin':'1',Origin:base};
            const externa={...headers,Origin:'https://origem-externa.example'};
            const entrar=(cabecalhos=headers)=>post('/auth/sessao',credencial,undefined,{headers:cabecalhos});
            assert.equal((await entrar({})).status,403);
            assert.equal((await entrar(externa)).status,403);

            const primeira=await entrar();
            assert.equal(primeira.status,200);
            assert.equal(primeira.body.token,undefined);
            assert.equal(primeira.headers.get('cache-control'),'no-store');
            const cookieEnviado=primeira.headers.get('set-cookie');
            assert.match(cookieEnviado,/^loja_admin=/);
            assert.match(cookieEnviado,/HttpOnly/);
            assert.match(cookieEnviado,/SameSite=Strict/);
            const token=primeira.cookie.slice('loja_admin='.length);
            const chave=createHash('sha256').update(token).digest('hex');
            const sessao=await prisma.sessaoAdmin.findUniqueOrThrow({where:{tokenHash:chave}});
            assert.equal(sessao.adminId,adminPainel.id);
            assert.equal((await request('/auth/me',{cookie:primeira.cookie,headers})).status,200);
            assert.equal((await request('/pedidos',{cookie:primeira.cookie,headers})).status,200);
            assert.equal((await request('/auth/me',{cookie:primeira.cookie})).status,401);
            assert.equal((await request('/pedidos',{cookie:primeira.cookie,headers:externa})).status,403);

            const cepInvalido={cep:'000',itens:[]};
            const cotacaoPublica=await post('/fretes/cotacao',cepInvalido,primeira.cookie);
            assert.equal(cotacaoPublica.status,400);
            assert.ok(cotacaoPublica.headers.has('ratelimit-remaining'));
            const cotacaoPainel=await post('/fretes/cotacao',cepInvalido,primeira.cookie,{headers});
            assert.equal(cotacaoPainel.status,400);
            assert.equal(cotacaoPainel.headers.has('ratelimit-remaining'),false);

            const expirada=await entrar();
            const tokenExpirado=expirada.cookie.slice('loja_admin='.length);
            const chaveExpirada=createHash('sha256').update(tokenExpirado).digest('hex');
            await prisma.sessaoAdmin.update({where:{tokenHash:chaveExpirada},data:{expiraEm:new Date(0)}});
            assert.equal((await request('/auth/me',{cookie:expirada.cookie,headers})).status,401);

            const outra=await entrar();
            assert.notEqual(outra.cookie,primeira.cookie);
            const ambienteAnterior=env.IS_PRODUCTION;
            try {
                env.IS_PRODUCTION=true;
                const producao=await entrar();
                assert.equal(producao.status,200);
                assert.match(producao.headers.get('set-cookie'),/; Secure/);
            } finally {
                env.IS_PRODUCTION=ambienteAnterior;
            }

            const sair=cabecalhos=>request('/auth/sessao',{method:'DELETE',cookie:primeira.cookie,headers:cabecalhos});
            assert.equal((await sair(externa)).status,403);
            assert.equal((await request('/auth/me',{cookie:primeira.cookie,headers})).status,200);
            const saida=await sair(headers);
            assert.equal(saida.status,200);
            assert.match(saida.headers.get('set-cookie'),/^loja_admin=;/);
            assert.equal(await prisma.sessaoAdmin.count({where:{tokenHash:chave}}),0);
            assert.equal((await request('/auth/me',{cookie:primeira.cookie,headers})).status,401);
            assert.equal((await request('/auth/me',{cookie:outra.cookie,headers})).status,200);

            const novaSenha='Senha alterada painel teste';
            const troca=await request('/auth/senha',{
                method:'PATCH',
                cookie:outra.cookie,
                headers,
                body:{senhaAtual:credencial.senha,novaSenha,confirmacaoSenha:novaSenha}
            });
            assert.equal(troca.status,200);
            assert.match(troca.headers.get('set-cookie'),/^loja_admin=;/);
            assert.equal((await request('/auth/me',{cookie:outra.cookie,headers})).status,401);
            assert.equal(await prisma.sessaoAdmin.count({where:{adminId:adminPainel.id}}),0);
            assert.equal((await post('/auth/sessao',{...credencial,senha:novaSenha},undefined,{headers})).status,200);
        });

        await t.test('troca de senha do admin encerra sessões antigas e permite novo login',async subteste=>{
            const credencial={email:'admin-sessoes@example.com',senha:'Senha inicial de teste 2'};
            const adminConta=await criarAdminTeste(credencial.email,credencial.senha);
            const primeiroLogin=await post('/auth/login',credencial);
            assert.equal(primeiroLogin.status,200);
            const agora=Date.now();
            const relogio=subteste.mock.method(Date,'now',()=>agora+1000);
            let segundoLogin;
            try {
                segundoLogin=await post('/auth/login',credencial);
            } finally {
                relogio.mock.restore();
            }
            assert.equal(segundoLogin.status,200);
            assert.notEqual(primeiroLogin.body.token,segundoLogin.body.token);
            const autorizacao=token=>({Authorization:'Bearer '+token});
            const sessoes=[primeiroLogin,segundoLogin].map(resultado=>autorizacao(resultado.body.token));
            for(const headers of sessoes) {
                const sessao=await request('/auth/me',{headers});
                assert.equal(sessao.status,200);
                assert.deepEqual(sessao.body.admin,{id:adminConta.id,nome:adminConta.nome,email:adminConta.email});
                assert.equal((await request('/pedidos',{headers})).status,200);
            }

            const publicado=await produto();
            const interno=await produto();
            await prisma.produto.update({where:{id:interno.id},data:{publicadoNaLoja:false}});
            const fetchOriginal=globalThis.fetch;
            const consultaTransportadora=subteste.mock.method(globalThis,'fetch',async (url,opcoes)=>{
                if (String(url).startsWith(base+'/')) return fetchOriginal(url,opcoes);
                assert.equal(url,'https://sandbox.melhorenvio.com.br/api/v2/me/shipment/calculate');
                return Response.json([{
                    id:1,name:'PAC',company:{name:'Correios'},custom_price:'18.75',custom_delivery_time:5
                }]);
            });
            const cotar=(item,headers)=>post('/fretes/cotacao',{
                cep:cliente.cep,itens:[{produtoId:item.id,quantidade:1}]
            },undefined,{headers});
            const cotacaoPublica=await cotar(publicado,{});
            assert.equal(cotacaoPublica.status,200);
            assert.ok(cotacaoPublica.headers.has('ratelimit-remaining'));
            assert.equal((await cotar(interno,{})).status,400);
            const cotacaoInterna=await cotar(interno,sessoes[0]);
            assert.equal(cotacaoInterna.status,200);
            assert.equal(cotacaoInterna.body.opcoes[0].valor,18.75);
            assert.equal(cotacaoInterna.headers.has('ratelimit-remaining'),false);
            const dadosPedido={
                clienteId:cliente.id,
                itens:[{produtoId:interno.id,quantidade:1}],
                freteToken:cotacaoInterna.body.opcoes[0].token
            };

            const novaSenha='Senha atualizada de teste 3';
            const alterarSenha=(headers,senhaAtual)=>request('/auth/senha',{
                method:'PATCH',
                headers,
                body:{senhaAtual,novaSenha,confirmacaoSenha:novaSenha}
            });
            assert.equal((await alterarSenha(sessoes[0],'Senha incorreta')).status,400);
            assert.equal((await request('/auth/me',{headers:sessoes[1]})).status,200);
            const trocas=await Promise.all(sessoes.map(headers=>alterarSenha(headers,credencial.senha)));
            assert.equal(trocas.filter(resultado=>resultado.status===200).length,1);
            assert.ok(trocas.some(resultado=>[400,401].includes(resultado.status)));

            for(const headers of sessoes) {
                assert.equal((await request('/auth/me',{headers})).status,401);
                assert.equal((await request('/pedidos',{headers})).status,401);
                assert.equal((await cotar(interno,headers)).status,401);
                assert.equal((await post('/pedidos',dadosPedido,undefined,{headers})).status,401);
                const acaoPublica=await post('/teste-limite-publico',{},undefined,{headers});
                assert.equal(acaoPublica.status,200);
                assert.ok(acaoPublica.headers.has('ratelimit-remaining'));
            }
            assert.equal((await request('/auth/me',{admin:true})).status,200);
            assert.equal((await post('/auth/login',credencial)).status,401);
            const novoLogin=await post('/auth/login',{email:credencial.email,senha:novaSenha});
            assert.equal(novoLogin.status,200);
            const novaSessao=autorizacao(novoLogin.body.token);
            assert.equal((await request('/pedidos',{headers:novaSessao})).status,200);
            assert.equal((await cotar(interno,novaSessao)).status,200);
            const pedidoInterno=await post('/pedidos',dadosPedido,undefined,{headers:novaSessao});
            assert.equal(pedidoInterno.status,201);
            assert.equal(pedidoInterno.body.total,28.75);
            assert.equal(consultaTransportadora.mock.calls.filter(chamada=>String(chamada.arguments[0]).startsWith('https://')).length,3);
        });
        await t.test('admin concilia pedidos do mesmo valor sem reutilizar a mesma transacao Pix',async()=>{
            const a=await fixture(), b=await fixture();
            const idPix=idPixTeste();
            const dadosPix={pedidoId:a.id,metodo:'pix',pixEndToEndId:idPix};
            const confirmar=body=>post('/pagamentos',body,undefined,{admin:true});
            assert.equal((await post('/pagamentos',dadosPix)).status,401);
            assert.equal((await confirmar({...dadosPix,pixEndToEndId:undefined})).status,400);
            assert.equal((await confirmar({...dadosPix,pixEndToEndId:'chave-pix'})).status,400);
            const respostas=await Promise.all([
                confirmar({...dadosPix,pixEndToEndId:' '+idPix+' '}),
                confirmar({...dadosPix,pedidoId:b.id})
            ]);
            assert.deepEqual(respostas.map(r=>r.status).sort(),[201,409]);
            const pagamento=respostas.find(r=>r.status===201).body;
            assert.equal(pagamento.pixEndToEndId,idPix);
            const pendente=pagamento.pedidoId===a.id?b:a;
            const pedidoPendente=await estado(pendente.id);
            assert.equal(pedidoPendente.status,'pendente');
            assert.equal(pedidoPendente.pagamentos.length,0);
            assert.equal(pedidoPendente.historico.some(item=>item.status==='pago'),false);
            assert.equal(await estoque(pendente.p),4);
            const outroPix=await confirmar({...dadosPix,pedidoId:pendente.id,pixEndToEndId:idPixTeste()});
            assert.equal(outroPix.status,201);
            assert.equal(outroPix.body.valor,pagamento.valor);
            assert.equal((await estado(pendente.id)).status,'pago');
            assert.equal((await request('/pagamentos/'+pagamento.id)).status,401);
            assert.equal((await request('/pagamentos/'+pagamento.id,{admin:true})).body.pixEndToEndId,idPix);
        });

        await t.test('admin registra devolução integral de Pix cancelado e Pix tardio sem reabrir pedido ou repor estoque',async()=>{
            const pago=await fixture(), tardio=await fixture(), terceiro=await fixture();
            const pixOriginal=await pagar(pago.id,'pix');
            assert.ok(pixOriginal.pagamento);
            const dadosDevolucao={
                pixEndToEndId:pixOriginal.pagamento.pixEndToEndId,
                pixDevolucaoId:'D'+idPixTeste().slice(1),
                valor:pixOriginal.pagamento.valor.toFixed(2).replace('.',',')
            };
            const rota=id=>'/pagamentos/pedido/'+id+'/devolucao-pix';
            const devolver=(id,body)=>post(rota(id),body,undefined,{admin:true});
            assert.equal((await post(rota(pago.id),dadosDevolucao)).status,401);
            assert.equal((await devolver(pago.id,dadosDevolucao)).status,409);
            for(const pedido of [pago,tardio,terceiro]) assert.ok((await status(pedido.id,'cancelado')).pedido);
            assert.equal((await devolver(pago.id,{...dadosDevolucao,valor:'1,00'})).status,409);
            assert.equal((await devolver(pago.id,{...dadosDevolucao,pixEndToEndId:idPixTeste()})).status,409);
            const listarCancelado=async()=> (await request('/pedidos?status=cancelado&busca=%23'+pago.id,{admin:true})).body;
            assert.equal((await listarCancelado()).dados.find(item=>item.id===pago.id)?.pixManualReembolsado,false);
            const listarPosVenda=async()=> (await request('/pedidos?acao=pos_venda&precisaAcao=true&busca=%23'+pago.id,{admin:true})).body;
            assert.equal((await listarPosVenda()).dados.find(item=>item.id===pago.id)?.devolucaoPixPendente,true);
            assert.equal((await devolver(pago.id,dadosDevolucao)).status,201);
            assert.equal((await devolver(pago.id,dadosDevolucao)).status,200);
            const listaAtualizada=await listarCancelado();
            const pedidoNaLista=listaAtualizada.dados.find(item=>item.id===pago.id);
            assert.equal(pedidoNaLista?.status,'cancelado');
            assert.equal(pedidoNaLista.pixManualReembolsado,true);
            assert.equal((await listarPosVenda()).dados.some(item=>item.id===pago.id),false);
            assert.ok(!JSON.stringify(pedidoNaLista).includes(dadosDevolucao.pixDevolucaoId));
            const detalhes=(await request('/pagamentos/pedido/'+pago.id,{admin:true})).body;
            assert.equal(detalhes[0].status,'reembolsado');
            assert.equal(detalhes[0].pixDevolucaoId,dadosDevolucao.pixDevolucaoId);
            assert.ok(detalhes[0].pixDevolucaoRegistradaEm);
            assert.equal((await devolver(terceiro.id,{...dadosDevolucao,pixEndToEndId:idPixTeste()})).status,409);
            assert.equal((await devolver(terceiro.id,{...dadosDevolucao,pixDevolucaoId:'D'+idPixTeste().slice(1)})).status,409);
            assert.equal((await estado(terceiro.id)).pagamentos.length,0);
            const dadosPixTardio={pixEndToEndId:idPixTeste(),pixDevolucaoId:'D'+idPixTeste().slice(1),valor:'3,25'};
            assert.equal((await devolver(tardio.id,dadosPixTardio)).status,201);
            const pedidoTardio=await estado(tardio.id);
            assert.equal(pedidoTardio.status,'cancelado');
            assert.equal(pedidoTardio.pagamentos[0].status,'reembolsado');
            assert.equal(Number(pedidoTardio.pagamentos[0].valor),3.25);
            assert.equal(pedidoTardio.historico.some(item=>item.status==='pago'),false);
            assert.equal(await estoque(pago.p),5);
            assert.equal(await estoque(tardio.p),5);
            assert.equal((await estado(pago.id)).historico.filter(item=>item.descricao.includes('Devolução integral')).length,1);
            const {acompanhamento}=await obterAcompanhamentoPedido(tardio.id,cliente.id);
            assert.equal(acompanhamento.mensagem,'Pedido cancelado. Pix devolvido.');
            assert.equal(acompanhamento.pagamento.valor,3.25);
            assert.ok(!JSON.stringify(acompanhamento).includes(dadosPixTardio.pixDevolucaoId));
        });

        for (const tipo of ['devolucao', 'cancelamento']) await t.test(tipo + ' após o envio preserva rastreio, estoque e histórico', async () => {
            const { id, p } = await fixture();
            const { pagamento } = await pagar(id, 'pix');
            await rastreio(id, 'Correios', 'TESTEREENVIO123');
            assert.ok((await status(id, 'enviado')).pedido);
            const rota = '/pagamentos/pedido/' + id + '/devolucao-pix';
            const dados = {
                pixEndToEndId: pagamento.pixEndToEndId,
                pixDevolucaoId: 'D' + idPixTeste().slice(1),
                valor: pagamento.valor.toFixed(2)
            };
            const devolver = (body = dados) => post(rota, body, undefined, { admin: true });
            assert.equal((await post(rota, dados)).status, 401);
            assert.equal((await devolver()).status, 409);

            const { solicitacao } = await solicitarPosVenda(id, cliente.id, tipo, 'Desisti da compra.');
            if (tipo === 'devolucao') {
                await atualizarPosVenda(id, solicitacao.id, 'encerrada', 'Atendimento registrado. A devolução será conferida.');
            }
            const receitaAnterior = (await obterResumoDashboard()).pedidos.faturamentoConfirmado;
            assert.equal((await devolver({ ...dados, valor: '1,00' })).status, 409);
            const respostas = await Promise.all([devolver(), devolver()]);
            assert.deepEqual(respostas.map(resposta => resposta.status).sort(), [200, 201]);

            const pedido = await estado(id);
            assert.equal(pedido.status, 'enviado');
            assert.equal(pedido.codigoRastreio, 'TESTEREENVIO123');
            assert.equal(await estoque(p), 4);
            assert.equal(pedido.pagamentos[0].status, 'reembolsado');
            assert.equal(pedido.historico.filter(evento => evento.descricao.includes('Devolução integral')).length, 1);
            assert.ok(pedido.historico.some(evento => evento.status === 'enviado' && evento.descricao.includes('Devolução integral')));
            assert.equal(await prisma.emailPedido.count({ where: { pagamentoId: pagamento.id } }), 1);
            assert.equal(Math.round((receitaAnterior - (await obterResumoDashboard()).pedidos.faturamentoConfirmado) * 100),
                Math.round(pagamento.valor * 100));

            const { acompanhamento } = await obterAcompanhamentoPedido(id, cliente.id);
            assert.equal(acompanhamento.mensagem, 'Pix devolvido.');
            assert.equal(acompanhamento.rastreio.codigo, 'TESTEREENVIO123');
            assert.ok(!JSON.stringify(acompanhamento).includes(dados.pixDevolucaoId));
            if (tipo === 'cancelamento') {
                await atualizarPosVenda(id, solicitacao.id, 'encerrada', 'Devolução integral do Pix registrada.');
                assert.equal((await devolver()).status, 200);
            }
            await assert.rejects(solicitarPosVenda(id, cliente.id, 'devolucao', 'Outro pedido de devolução.'), /já foi devolvido/);
        });

        await t.test('categorias permitem classificar, filtrar, editar e remover sem perder dados',async()=>{
            const categorias=await request('/produtos/categorias');
            assert.equal(categorias.status,200);
            assert.deepEqual(categorias.body.filter(c => !c.legado).map(c => c.valor), [
                'skincare', 'maquiagem', 'cuidados_pessoais', 'doces_snacks', 'alimentos_bebidas',
                'anime_colecionaveis', 'acessorios', 'outros'
            ]);
            assert.deepEqual(categorias.body.filter(c => c.legado).map(c => c.valor), [
                'action_figures', 'eletronicos', 'comidas_doces', 'maquiagens_beleza', 'casa_papelaria', 'moda_acessorios'
            ]);
            const dadosProduto={nome:'Produto categoria teste',preco:22,estoque:4,categoria:'comidas_doces'};
            assert.equal((await post('/produtos',dadosProduto)).status,401);
            const a=await post('/produtos',dadosProduto,undefined,{admin:true});assert.equal(a.status,201);assert.equal(a.body.categoria,'comidas_doces');assert.equal(a.body.categoriaNome,'Comidas e doces');
            const b=await post('/produtos',dadosProduto,undefined,{admin:true});assert.equal(b.status,201);
            const listagem=await request('/produtos?categoria=comidas_doces&limite=1');assert.equal(listagem.body.total,2);assert.equal(listagem.body.dados.length,1);assert.equal(listagem.body.totalPaginas,2);
            const editar=async (body,autenticado=true)=>{const r=await fetch(base+'/produtos/'+a.body.id,{method:'PATCH',headers:{'Content-Type':'application/json',...(autenticado?{Authorization:'Bearer '+tokenAdmin}:{})},body:JSON.stringify(body)});return {status:r.status,body:await r.json()};};
            assert.equal((await editar({categoria:'action_figures'},false)).status,401);
            const editado=await editar({categoria:'action_figures'});assert.equal(editado.status,200);assert.equal(editado.body.categoria,'action_figures');assert.equal(editado.body.preco,22);assert.equal(editado.body.estoque,4);
            const outroCampo=await editar({nome:'Produto renomeado'});assert.equal(outroCampo.body.categoria,'action_figures');
            for(const categoria of ['invalida','',123,{},['comidas_doces']]) {
                assert.equal((await editar({categoria})).status,400);
                assert.equal((await post('/produtos',{...dadosProduto,categoria},undefined,{admin:true})).status,400);
            }
            assert.equal((await editar({categoria:'eletronicos',nome:''})).status,400);
            assert.equal((await editar({categoria:'eletronicos',pesoKg:-1})).status,400);
            assert.equal((await request('/produtos?categoria=desconhecida')).status,400);
            assert.equal((await request('/produtos?categoria=outros&categoria=eletronicos')).status,400);
            const removida=await editar({categoria:null});assert.equal(removida.status,200);assert.equal(removida.body.categoria,null);assert.equal(removida.body.categoriaNome,'Sem categoria');
            const legado=await produto();assert.equal((await request('/produtos/'+legado.id)).body.categoria,null);
            const semCategoria=await request('/produtos?categoria=sem_categoria&limite=50');assert.ok(semCategoria.body.dados.some(p=>p.id===a.body.id));
            assert.equal((await request('/produtos?categoria=comidas_doces')).body.total,1);
        });
        await t.test('detalhes opcionais são editáveis e o custo aparece apenas para o admin', async () => {
            const dadosProduto = { nome: 'Produto com detalhes de teste', preco: 29.9, estoque: 4 };
            const legado = await post('/produtos', dadosProduto, undefined, { admin: true });
            assert.equal(legado.status, 201);
            for (const campo of ['marca', 'conteudo', 'validade', 'precoCusto']) {
                assert.equal(legado.body[campo], null);
            }

            const detalhes = { marca: 'Marca Teste', conteudo: '15 ml', validade: '2028-02-29', precoCusto: 12.75 };
            const novo = await post('/produtos', { ...dadosProduto, ...detalhes, marca: ' Marca Teste ', categoria: 'skincare' }, undefined, { admin: true });
            assert.equal(novo.status, 201);
            assert.equal(novo.body.categoriaNome, 'Skincare');
            const rota = `/produtos/${novo.body.id}`;
            const lista = '/produtos?nome=' + encodeURIComponent(dadosProduto.nome);
            const admin = await request(rota, { admin: true });
            assert.equal(admin.status, 200);
            for (const [campo, valor] of Object.entries(detalhes)) assert.equal(admin.body[campo], valor);
            assert.equal(admin.headers.get('cache-control'), 'no-store');
            const listaAdmin = await request(lista, { admin: true });
            assert.equal(listaAdmin.body.dados.find(p => p.id === novo.body.id).precoCusto, 12.75);

            const publico = await request(rota);
            assert.equal(publico.status, 200);
            assert.equal(publico.body.marca, detalhes.marca);
            assert.equal(publico.body.conteudo, detalhes.conteudo);
            assert.equal(publico.body.validade, detalhes.validade);
            assert.equal(Object.hasOwn(publico.body, 'precoCusto'), false);
            const listaPublica = await request(lista + '&incluirCusto=true');
            assert.equal(listaPublica.status, 200);
            assert.equal(listaPublica.body.dados.length, 2);
            for (const produto of listaPublica.body.dados) assert.equal(Object.hasOwn(produto, 'precoCusto'), false);
            const skincare = await request(lista + '&categoria=skincare');
            assert.deepEqual(skincare.body.dados.map(p => p.id), [novo.body.id]);
            assert.equal((await request(rota, { headers: { 'X-Loja-Admin': '1' } })).status, 401);

            const editar = (body, admin = true) => request(rota, { method: 'PATCH', body, admin });
            assert.equal((await editar({ precoCusto: 9 }, false)).status, 401);
            for (const invalido of [{ marca: 12 }, { conteudo: 'x'.repeat(81) }, { validade: '2027-02-29' },
                { precoCusto: -1 }, { precoCusto: 10.001 }, { precoCusto: 100000000 }, { precoCusto: '12,75' }]) {
                assert.equal((await editar(invalido)).status, 400);
            }
            const alterado = await editar({ marca: 'Marca Nova', validade: null, precoCusto: 0 });
            assert.equal(alterado.status, 200);
            assert.equal(alterado.body.marca, 'Marca Nova');
            assert.equal(alterado.body.validade, null);
            assert.equal(alterado.body.precoCusto, 0);
            assert.equal(alterado.body.conteudo, '15 ml');
            assert.equal(alterado.body.estoque, 4);
            assert.equal(alterado.body.preco, 29.9);
            assert.equal((await editar({ precoCusto: null })).body.precoCusto, null);

            const outro = await post('/produtos', { ...dadosProduto, marca: 'Marca Nova', categoria: 'maquiagem' }, undefined, { admin: true });
            assert.equal(outro.status, 201);
            const listaMarca = lista + '&marca=%20nOvA%20';
            const segundaPagina = await request(listaMarca + '&limite=1&pagina=2', { admin: true });
            assert.equal(segundaPagina.status, 200);
            assert.equal(segundaPagina.body.total, 2);
            assert.equal(segundaPagina.body.totalPaginas, 2);
            assert.deepEqual(segundaPagina.body.dados.map(p => p.id), [outro.body.id]);
            const buscaComCategoria = await request(listaMarca + '&categoria=skincare', { admin: true });
            assert.deepEqual(buscaComCategoria.body.dados.map(p => p.id), [novo.body.id]);
            assert.equal((await request(listaMarca + '&marca=outra')).status, 400);
            assert.equal((await request(lista + '&marca=' + 'x'.repeat(121))).status, 400);
        });

        await t.test('galeria preserva a capa existente e troca ou remove cada foto separadamente', async () => {
            const item = await produto();
            const rota = '/produtos/' + item.id;
            const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMB/6unOuoAAAAASUVORK5CYII=', 'base64');
            const imagem = 'data:image/png;base64,' + png.toString('base64');
            const enviar = (posicao, admin = true, dados = imagem) => request(rota + '/imagem' + posicao, { admin, body: { imagem: dados } });
            const pasta = join(uploadsTeste, 'produtos');
            const arquivo = url => join(pasta, basename(url));

            const capa = await enviar('');
            assert.equal(capa.status, 200);
            assert.deepEqual(await readFile(arquivo(capa.body.imagemUrl)), png);
            assert.equal((await enviar('/adicional1', false)).status, 401);
            assert.equal((await enviar('/adicional3')).status, 400);
            assert.equal((await enviar('/adicional1', true, 'data:image/png;base64,dGVzdGU=')).status, 400);

            const grande = Buffer.alloc(3 * 1024 * 1024 + 1);
            png.copy(grande);
            assert.equal((await enviar('/adicional1', true, 'data:image/png;base64,' + grande.toString('base64'))).status, 400);

            assert.equal((await enviar('/adicional1')).status, 200);
            assert.equal((await enviar('/adicional2')).status, 200);
            const duasTrocas = await Promise.all([enviar('/adicional1'), enviar('/adicional1')]);
            assert.ok(duasTrocas.every(resposta => resposta.status === 200));

            const galeria = (await request(rota)).body;
            assert.equal(galeria.imagemUrl, capa.body.imagemUrl);
            for (const url of [galeria.imagemUrl, galeria.imagemAdicional1Url, galeria.imagemAdicional2Url]) {
                assert.deepEqual(await readFile(arquivo(url)), png);
            }
            const arquivosDoProduto = (await readdir(pasta)).filter(nome => nome.startsWith('produto-' + item.id + '-'));
            assert.equal(arquivosDoProduto.length, 3);

            const removida = await request(rota + '/imagem/adicional1', { admin: true, method: 'DELETE' });
            assert.equal(removida.status, 200);
            assert.equal(removida.body.imagemUrl, galeria.imagemUrl);
            assert.equal(removida.body.imagemAdicional2Url, galeria.imagemAdicional2Url);
            assert.equal(removida.body.imagemAdicional1Url, undefined);
            await assert.rejects(readFile(arquivo(galeria.imagemAdicional1Url)), { code: 'ENOENT' });

            assert.equal((await request(rota, { admin: true, method: 'DELETE' })).status, 200);
            for (const url of [galeria.imagemUrl, galeria.imagemAdicional2Url]) {
                await assert.rejects(readFile(arquivo(url)), { code: 'ENOENT' });
            }
        });

        await t.test('produtos internos ficam disponíveis apenas para o admin autenticado',async()=>{
            const criado=await post('/produtos',{
                nome:'Produto interno de teste',preco:49.9,estoque:2,publicadoNaLoja:false
            },undefined,{admin:true});
            assert.equal(criado.status,201);
            const id=criado.body.id;
            const rota='/produtos/'+id;

            const catalogo=await request('/produtos?nome=Produto%20interno%20de%20teste');
            assert.equal(catalogo.status,200);
            assert.equal(catalogo.body.total,0);
            assert.equal((await request(rota)).status,404);
            assert.equal((await request('/produtos?publicadoNaLoja=false')).status,403);
            assert.ok((await request('/produtos?publicadoNaLoja=false',{admin:true})).body.dados.some(produto=>produto.id===id));
            const detalhe=await request(rota,{admin:true});
            assert.equal(detalhe.status,200);
            assert.equal(detalhe.headers.get('cache-control'),'no-store');

            const publicado=await request(rota,{method:'PATCH',body:{publicadoNaLoja:true},admin:true});
            assert.equal(publicado.status,200);
            assert.equal((await request(rota)).status,200);
        });
        await t.test('rotas administrativas e checkout exigem a autenticacao correta',async()=>{
            for(const rota of ['/clientes','/pedidos','/solicitacoes','/checkout']) {
                assert.equal((await post(rota,{clienteId:cliente.id})).status,401);
            }
            assert.equal((await request('/conta/me')).status,401);
            assert.equal((await post('/checkout',{},undefined,{admin:true})).status,401);
        });
        await t.test('novidades exigem admin e contam apenas registros acima dos marcadores',async()=>{
            assert.equal((await request('/dashboard/novidades')).status,401);
            for(const valor of ['-1','abc','1.5','2147483648'])assert.equal((await request('/dashboard/novidades?clientes='+valor,{admin:true})).status,400);
            const inicial=await request('/dashboard/novidades',{admin:true});assert.equal(inicial.status,200);assert.equal(inicial.headers.get('cache-control'),'no-store');
            const query=new URLSearchParams(Object.entries(inicial.body).map(([nome,dado])=>[nome,String(dado.ultimoId)]));
            const visto=await request('/dashboard/novidades?'+query,{admin:true});for(const dado of Object.values(visto.body))assert.equal(dado.novos,0);
            const novo=await prisma.cliente.create({data:{nome:'Novidade Teste',telefone:'11900000000',endereco:'Rua'}});
            const atual=await request('/dashboard/novidades?'+query,{admin:true});assert.equal(atual.body.clientes.novos,1);assert.equal(atual.body.clientes.ultimoId,novo.id);assert.equal(atual.body.pedidos.novos,0);assert.deepEqual(Object.keys(atual.body.clientes).sort(),['novos','ultimoId']);
        });
        await t.test('cadastro exige os avisos atuais e registra a ciência junto da nova conta',async()=>{
            const config=await request('/configuracao-publica');
            assert.equal(config.body.cadastro.versaoAvisos,VERSAO_AVISOS_CADASTRO);
            assert.equal(config.headers.get('cache-control'),'no-store');
            const antes=await prisma.cliente.count();

            for(const dados of [
                {...cadastro,ciencia:undefined},
                {...cadastro,ciencia:'nao'},
                {...cadastro,versaoAvisos:'versao-anterior'}
            ]) {
                const invalido=await post('/conta/registrar',dados);
                assert.equal(invalido.status,400);
                assert.ok(invalido.body.campos.ciencia);
                assert.equal(invalido.headers.get('ratelimit-remaining'),null);
                assert.equal(invalido.cookie,undefined);
            }
            assert.equal(await prisma.cliente.count(),antes);

            const inicioCadastro=Date.now();
            const r=await post('/conta/registrar',cadastro);
            assert.equal(r.status,201);cookie=r.cookie;assert.ok(cookie);
            assert.match(r.headers.get('set-cookie'),/HttpOnly/);assert.match(r.headers.get('set-cookie'),/SameSite=Lax/);
            const me=await request('/conta/me',{cookie});assert.equal(me.status,200);clienteId=me.body.cliente.id;
            assert.equal(me.body.cliente.cpf,'11144477735');assert.equal(me.body.emailLogin,cadastro.email);assert.equal(me.body.senhaHash,undefined);assert.equal(me.body.cliente.conta,undefined);
            assert.equal(await prisma.cliente.count(),antes+1);
            const conta=await prisma.contaCliente.findUniqueOrThrow({where:{clienteId}});
            assert.equal(conta.cienciaAvisosVersao,VERSAO_AVISOS_CADASTRO);
            assert.ok(conta.cienciaAvisosEm.getTime()>=inicioCadastro && conta.cienciaAvisosEm.getTime()<=Date.now());
            const sessao=await prisma.sessaoCliente.findFirstOrThrow({where:{clienteId}});
            assert.notEqual(sessao.tokenHash,cookie.split('=')[1]);
        });
        await t.test('uma conta antiga continua entrando com o registro de ciência vazio',async()=>{
            const credenciais={email:'cadastro-antigo@example.com',senha:'Senha antiga de teste'};
            const antigo=await prisma.contaCliente.create({data:{
                email:credenciais.email,senhaHash:gerarHashSenha(credenciais.senha),
                cliente:{create:{nome:'Cliente antigo',telefone:'11945454545',email:credenciais.email,endereco:''}}
            }});
            assert.equal((await post('/conta/entrar',credenciais)).status,200);
            const depois=await prisma.contaCliente.findUniqueOrThrow({where:{clienteId:antigo.clienteId}});
            assert.equal(depois.cienciaAvisosVersao,null);
            assert.equal(depois.cienciaAvisosEm,null);
        });
        await t.test('erros de campos nao consomem tentativas de cadastro ou ativacao',async()=>{
            const headers={'X-Forwarded-For':'198.51.100.40'},antes=await prisma.cliente.count();
            for(let i=0;i<env.PUBLIC_WRITE_MAX_REQUISICOES+2;i++) {
                const r=await post('/conta/registrar',{nome:'Teste',cpf:'111',telefone:'11',email:'invalido',senha:'curta'},undefined,{headers});
                assert.equal(r.status,400);assert.deepEqual(Object.keys(r.body.campos).sort(),['ciencia','cpf','email','nome','senha','telefone']);
                assert.equal(r.headers.get('ratelimit-remaining'),null);
                const a=await post('/conta/redefinir-senha',{token:'a'.repeat(64),senha:'curta'},undefined,{headers});
                assert.equal(a.status,400);assert.ok(a.body.campos.senha);
            }
            assert.equal(await prisma.cliente.count(),antes);
            assert.equal((await post('/conta/registrar',{...cadastro,cpf:cpfTeste(20),email:'correcao@example.com',telefone:'11920203030'},undefined,{headers})).status,201);
            assert.equal((await post('/conta/entrar',cadastro,undefined,{headers})).status,200);
        });
        await t.test('cadastro nao herda limite de outras acoes publicas',async()=>{
            const headers={'X-Forwarded-For':'198.51.100.41'};
            for(let i=0;i<env.PUBLIC_WRITE_MAX_REQUISICOES;i++) assert.equal((await post('/teste-limite-publico',{},undefined,{headers})).status,200);
            assert.equal((await post('/teste-limite-publico',{},undefined,{headers})).status,429);
            assert.equal((await post('/conta/registrar',{...cadastro,cpf:cpfTeste(21),email:'independente@example.com',telefone:'11921213131'},undefined,{headers})).status,201);
        });
        await t.test('envios validos repetidos continuam limitados sem bloquear login',async()=>{
            const headers={'X-Forwarded-For':'198.51.100.42'};
            for(let i=0;i<env.PUBLIC_WRITE_MAX_REQUISICOES;i++) {
                const r=await post('/conta/registrar',cadastro,undefined,{headers});assert.equal(r.status,409);assert.ok(r.body.campos.cpf);
            }
            const r=await post('/conta/registrar',cadastro,undefined,{headers});assert.equal(r.status,429);assert.ok(Number(r.headers.get('retry-after'))>0);
            assert.equal((await post('/conta/entrar',cadastro,undefined,{headers})).status,200);
        });
        await t.test('CPF invalido ou ausente nao cria conta, pedido nem atualiza cliente',async()=>{
            const antes=await prisma.cliente.count(),pedidos=await prisma.pedido.count();
            const perfil=await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}}),p=await produto();
            for (const cpf of [undefined,'11111111111','111.444.777-36',11144477735]) {
                assert.equal((await post('/conta/registrar',{...cadastro,cpf,email:'cpf@example.com',telefone:'11910101010'})).status,400);
                assert.equal((await post('/checkout',await compra(p,{cpf}),cookie)).status,400);
            }
            assert.equal(await prisma.cliente.count(),antes);assert.equal(await prisma.pedido.count(),pedidos);
            assert.deepEqual(await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}}),perfil);assert.equal(await estoque(p),5);
        });
        await t.test('CPF repetido ou e-mail de login existente nao cria nem assume conta',async()=>{
            const antes=await prisma.cliente.count();
            for(const repetido of [cadastro,{...cadastro,email:'outro@example.com',telefone:'+55 (11) 91111-2222'},{...cadastro,cpf:cpfTeste(9),email:' CONTA@EXAMPLE.COM ',telefone:'11922223333'}]) {
                assert.equal((await post('/conta/registrar',repetido)).status,409);
            }
            assert.equal(await prisma.cliente.count(),antes);
        });
        await t.test('cadastros simultaneos do mesmo CPF deixam apenas um cliente',async()=>{
            const antes=await prisma.cliente.count();const baseCadastro={...cadastro,cpf:cpfTeste(2),telefone:'11933334444'};
            const rs=await Promise.all([post('/conta/registrar',{...baseCadastro,email:'concorrente1@example.com'}),post('/conta/registrar',{...baseCadastro,email:'concorrente2@example.com',telefone:'+55 11 92222-3333'})]);
            assert.deepEqual(rs.map(r=>r.status).sort(),[201,409]);assert.equal(await prisma.cliente.count(),antes+1);
        });
        await t.test('cadastros simultaneos com CPFs diferentes nao repetem telefone',async()=>{
            const antes=await prisma.cliente.count();
            const rs=await Promise.all([
                post('/conta/registrar',{...cadastro,cpf:cpfTeste(81),email:'telefone1@example.com',telefone:'11941414141'}),
                post('/conta/registrar',{...cadastro,cpf:cpfTeste(82),email:'telefone2@example.com',telefone:'+55 (11) 94141-4141'})
            ]);
            assert.deepEqual(rs.map(r=>r.status).sort(),[201,409]);assert.equal(await prisma.cliente.count(),antes+1);
        });
        await t.test('CPF diferente nao pode reutilizar telefone, inclusive com +55',async()=>{
            const antes=await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}}),total=await prisma.cliente.count();
            const r=await post('/conta/registrar',{...cadastro,cpf:cpfTeste(3),email:'compartilhado@example.com',telefone:'+55 (11) 91111-2222'});
            assert.equal(r.status,409);assert.ok(r.body.campos.telefone);
            assert.equal(await prisma.cliente.count(),total);assert.deepEqual(await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}}),antes);
        });
        await t.test('contato antigo sem CPF tambem reserva telefone',async()=>{
            const antigo=await prisma.cliente.create({data:{nome:'Contato antigo',telefone:'(11) 94444-5555',email:'contato-antigo@example.com',endereco:'Rua antiga'}});
            const r=await post('/conta/registrar',{...cadastro,cpf:cpfTeste(4),email:antigo.email,telefone:'11944445555'});assert.equal(r.status,409);assert.ok(r.body.campos.telefone);
            assert.deepEqual(await prisma.cliente.findUniqueOrThrow({where:{id:antigo.id}}),antigo);
        });
        await t.test('login aceita email normalizado e rejeita senha incorreta sem criar cliente',async()=>{
            const antes=await prisma.cliente.count();assert.equal((await post('/conta/entrar',{email:cadastro.email,senha:'incorreta'})).status,401);
            const r=await post('/conta/entrar',{email:' CONTA@EXAMPLE.COM ',senha:cadastro.senha});assert.equal(r.status,200);
            assert.equal((await request('/conta/me',{cookie:r.cookie})).body.cliente.id,clienteId);assert.equal(await prisma.cliente.count(),antes);
        });
        await t.test('duas compras reutilizam conta e preservam o endereco do pedido anterior',async()=>{
            const p=await produto(),antes=await prisma.cliente.count();
            const a=await post('/checkout',await compra(p),cookie);assert.equal(a.status,201);primeiroPedido=a.body.id;
            const b=await post('/checkout',await compra(p,{endereco:'Rua segunda',numero:'99'}),cookie);assert.equal(b.status,201);
            assert.equal(a.body.clienteId,clienteId);assert.equal(b.body.clienteId,clienteId);assert.equal(b.body.total,28.75);
            assert.equal(await prisma.cliente.count(),antes);assert.equal(await estoque(p),3);
            assert.equal((await estado(a.body.id)).entregaEndereco,'Rua primeira');
            assert.equal((await estado(b.body.id)).entregaEndereco,'Rua segunda');
            assert.equal((await estado(a.body.id)).entregaCpf,'11144477735');
            assert.equal((await estado(b.body.id)).entregaCpf,'11144477735');
            assert.equal(b.body.enderecoEntrega.cpf,'11144477735');
            assert.equal((await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}})).endereco,'Rua segunda');
        });
        await t.test('checkout nao permite trocar para telefone de outro cadastro',async()=>{
            const p=await produto(),antes=await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}}),pedidos=await prisma.pedido.count();
            const r=await post('/checkout',await compra(p,{telefone:'+55 (11) 92020-3030'}),cookie);
            assert.equal(r.status,409);assert.equal(await prisma.pedido.count(),pedidos);assert.equal(await estoque(p),5);
            assert.deepEqual(await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}}),antes);
        });
        await t.test('endereco principal da conta e entrega alternativa preservam historico e isolamento',async()=>{
            const perfil={...cadastro,cpf:cpfTeste(30),email:'endereco@example.com',telefone:'11930303030'};
            const nova=await post('/conta/registrar',perfil);assert.equal(nova.status,201);
            const sessao=nova.cookie,id=(await request('/conta/me',{cookie:sessao})).body.cliente.id;
            const endereco={cep:'01001-000',endereco:'Rua principal',numero:'10',bairro:'Centro',cidade:'Sao Paulo',estado:'sp',complemento:'Casa',referencia:'Portao'};
            assert.equal((await post('/conta/endereco',endereco)).status,401);
            assert.equal((await post('/conta/endereco',endereco,sessao,{headers:{'X-Loja-Cliente':''}})).status,403);
            assert.equal((await post('/conta/endereco',{...endereco,clienteId},sessao)).status,400);
            assert.equal((await post('/conta/endereco',{...endereco,cpf:cadastro.cpf},sessao)).status,400);
            const salva=await post('/conta/endereco',endereco,sessao);assert.equal(salva.status,200);assert.equal(salva.body.cliente.id,id);assert.equal(salva.body.cliente.estado,'SP');assert.equal(salva.body.cliente.cep,'01001000');
            const antes=await prisma.cliente.findUniqueOrThrow({where:{id}});
            const outraConta=await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}});
            const invalido=await post('/conta/endereco',{...endereco,cep:'11',estado:'XX'},sessao);assert.equal(invalido.status,400);assert.ok(invalido.body.campos.cep);assert.ok(invalido.body.campos.estado);
            assert.deepEqual(await prisma.cliente.findUniqueOrThrow({where:{id}}),antes);
            const p=await produto();
            const corpo=await compra(p,{...endereco,cep:'01001000',estado:'SP',cpf:perfil.cpf,telefone:perfil.telefone});
            const primeiro=await post('/checkout',{...corpo,enderecoEntrega:'principal'},sessao);assert.equal(primeiro.status,201);
            const principal=await prisma.cliente.findUniqueOrThrow({where:{id}});
            const alternativo=await compra(p,{cpf:perfil.cpf,telefone:perfil.telefone,cep:'22220000',endereco:'Rua alternativa',numero:'99'});
            const segundo=await post('/checkout',{...alternativo,enderecoEntrega:'outro'},sessao);assert.equal(segundo.status,201);
            assert.equal(segundo.body.clienteId,id);assert.equal((await estado(segundo.body.id)).entregaEndereco,'Rua alternativa');assert.equal((await estado(segundo.body.id)).entregaCep,'22220000');
            assert.equal((await estado(segundo.body.id)).entregaComplemento,null);
            assert.deepEqual(await prisma.cliente.findUniqueOrThrow({where:{id}}),principal);
            const estoqueAntes=await estoque(p);
            assert.equal((await post('/checkout',{...alternativo,enderecoEntrega:'outro',freteToken:corpo.freteToken},sessao)).status,400);
            assert.equal((await post('/checkout',{...alternativo,enderecoEntrega:true},sessao)).status,400);
            assert.equal(await estoque(p),estoqueAntes);
            const mudou=await post('/conta/endereco',{...endereco,endereco:'Rua nova',complemento:'',referencia:''},sessao);assert.equal(mudou.status,200);assert.equal(mudou.body.cliente.complemento,null);assert.equal(mudou.body.cliente.referencia,null);
            assert.equal((await estado(primeiro.body.id)).entregaEndereco,'Rua principal');assert.equal((await estado(segundo.body.id)).entregaEndereco,'Rua alternativa');
            assert.deepEqual(await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}}),outraConta);
        });
        await t.test('cotacao pode ser salva antes do pedido mas nao reabre solicitacao vinculada',async()=>{
            const solicitacao=await prisma.solicitacaoProduto.create({data:{clienteId,nomeProduto:'Item de teste',descricao:'Descricao',status:'recebida'}});
            const cotar=()=>fetch(base+'/solicitacoes/'+solicitacao.id+'/cotacao',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tokenAdmin},body:JSON.stringify({valorCotado:50,observacaoAdmin:'Anotacao interna'})});
            assert.equal((await cotar()).status,200);
            assert.equal((await prisma.solicitacaoProduto.findUniqueOrThrow({where:{id:solicitacao.id}})).status,'cotada');
            await prisma.solicitacaoProduto.update({where:{id:solicitacao.id},data:{pedidoId:primeiroPedido,status:'aprovada'}});
            const antes=await prisma.solicitacaoProduto.findUniqueOrThrow({where:{id:solicitacao.id}});
            assert.equal((await cotar()).status,409);assert.deepEqual(await prisma.solicitacaoProduto.findUniqueOrThrow({where:{id:solicitacao.id}}),antes);
        });
        await t.test('CPF da conta nao pode ser trocado no checkout nem duplicado no banco',async()=>{
            const p=await produto(),antes=await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}});
            const r=await post('/checkout',await compra(p,{cpf:cpfTeste(10)}),cookie);assert.equal(r.status,400);assert.match(r.body.mensagem,/mesmo da sua conta/);
            assert.deepEqual(await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}}),antes);assert.equal(await estoque(p),5);
            await assert.rejects(prisma.cliente.create({data:{nome:'Duplicado',cpf:antes.cpf,telefone:'11900001111',endereco:'Rua'}}),erro=>erro.code==='P2002');
        });
        await t.test('checkout rejeita clienteId e privilegios de admin sem alterar cadastro',async()=>{
            const p=await produto(),payload=await compra(p),antes=await prisma.cliente.count();
            for(const extra of [{clienteId:cliente.id},{permitirProdutoInterno:true},{freteManualValor:0},{tipoEnvio:'internacional_direto'},{cliente:{...dados,id:cliente.id}}]){
                assert.equal((await post('/checkout',{...payload,...extra},cookie)).status,400);
            }
            assert.equal(await prisma.cliente.count(),antes);assert.equal(await estoque(p),5);
        });
        await t.test('falha de frete ou estoque desfaz atualizacao do cliente e pedido',async()=>{
            const p=await produto(),semEstoque=await produto(0),antes=await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}}),pedidos=await prisma.pedido.count();
            const payload=await compra(p);payload.freteToken='invalido';
            assert.equal((await post('/checkout',payload,cookie)).status,400);
            assert.equal((await post('/checkout',await compra(semEstoque),cookie)).status,400);
            assert.deepEqual(await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}}),antes);assert.equal(await prisma.pedido.count(),pedidos);assert.equal(await estoque(p),5);
        });
        await t.test('produto interno e ultima unidade respeitam regras existentes',async()=>{
            const p=await produto();await prisma.produto.update({where:{id:p.id},data:{publicadoNaLoja:false}});
            assert.equal((await post('/checkout',await compra(p),cookie)).status,400);assert.equal(await estoque(p),5);
            const ultimo=await produto(1),payload=await compra(ultimo),antes=await prisma.cliente.count();
            const rs=await Promise.all([post('/checkout',payload,cookie),post('/checkout',payload,cookie)]);
            assert.deepEqual(rs.map(r=>r.status).sort(),[201,400]);assert.equal(await prisma.cliente.count(),antes);assert.equal(await estoque(ultimo),0);
        });

        await t.test('mesma tentativa simultanea gera um pedido, uma baixa e um historico',async()=>{
            const p=await produto(3),body=await compra(p),chave=randomUUID();
            const options={headers:{'Idempotency-Key':chave}};
            const respostas=await Promise.all([post('/checkout',body,cookie,options),post('/checkout',body,cookie,options)]);
            assert.deepEqual(respostas.map(r=>r.status).sort(),[200,201]);
            assert.equal(respostas[0].body.id,respostas[1].body.id);assert.equal(await estoque(p),2);
            assert.equal(await prisma.pedido.count({where:{clienteId,checkoutChave:chave}}),1);
            assert.equal(await prisma.historicoPedido.count({where:{pedidoId:respostas[0].body.id}}),1);
            const antes=await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}});
            const alterada=await post('/checkout',{...body,cliente:{...body.cliente,endereco:'Rua adulterada'}},cookie,options);
            assert.equal(alterada.status,409);assert.equal(await estoque(p),2);
            assert.deepEqual(await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}}),antes);
            const nova=await post('/checkout',body,cookie);assert.equal(nova.status,201);
            assert.notEqual(nova.body.id,respostas[0].body.id);assert.equal(await estoque(p),1);
        });
        await t.test('repeticao apos frete expirar ou pagamento confirmado devolve o estado atual',async sub=>{
            const p=await produto(1),body=await compra(p),chave=randomUUID(),options={headers:{'Idempotency-Key':chave}};
            const criado=await post('/checkout',body,cookie,options);assert.equal(criado.status,201);
            const antes=Date.now();sub.mock.method(Date,'now',()=>antes+16*60000);
            const repetido=await post('/checkout',body,cookie,options);assert.equal(repetido.status,200);assert.equal(repetido.body.id,criado.body.id);
            await pagar(criado.body.id,'pix');
            const pago=await request('/checkout/'+chave,{cookie});assert.equal(pago.status,200);assert.equal(pago.body.status,'pago');assert.equal(pago.headers.get('cache-control'),'no-store');
            await status(criado.body.id,'cancelado');
            const cancelado=await post('/checkout',body,cookie,options);assert.equal(cancelado.status,200);assert.equal(cancelado.body.status,'cancelado');assert.equal(await estoque(p),1);
            assert.equal(cancelado.body.checkoutHash,undefined);assert.equal(cancelado.body.checkoutChave,undefined);
        });
        await t.test('prazo Pix aparece no checkout e, vencido, oculta a chave sem cancelar nem liberar estoque',async()=>{
            const anterior={chave:env.PIX_CHAVE,recebedor:env.PIX_RECEBEDOR,mp:env.MERCADO_PAGO};
            env.PIX_CHAVE='chave-pix-ficticia';
            env.PIX_RECEBEDOR='Loja ficticia';
            env.MERCADO_PAGO=null;
            try {
                const p=await produto(1), chave=randomUUID();
                const criado=await post('/checkout',await compra(p),cookie,{headers:{'Idempotency-Key':chave}});
                assert.equal(criado.status,201);
                const {id,criadoEm,pixPrazo}=criado.body;
                assert.equal(Date.parse(pixPrazo.pagarAte)-Date.parse(criadoEm),24*60*60*1000);
                assert.equal(pixPrazo.vencido,false);
                assert.equal(criado.body.pix.chave,'chave-pix-ficticia');
                const antes=await request('/pedidos/'+id+'/acompanhamento',{cookie});
                assert.deepEqual(antes.body.pixPrazo,pixPrazo);

                await prisma.pedido.update({where:{id},data:{criadoEm:new Date(Date.now()-25*60*60*1000)}});
                const expirado=await request('/pedidos/'+id+'/acompanhamento',{cookie});
                const recuperado=await request('/checkout/'+chave,{cookie});
                for(const resposta of [expirado,recuperado]) {
                    assert.equal(resposta.status,200);
                    assert.equal(resposta.body.pixPrazo.vencido,true);
                    assert.equal(resposta.body.pix,null);
                    assert.equal(resposta.body.status,'pendente');
                }
                const admin=await request('/pedidos?status=pendente&busca=%23'+id,{admin:true});
                assert.equal(admin.body.dados.find(item=>item.id===id)?.pixPrazo.vencido,true);
                const detalhes=await request('/pedidos/'+id,{admin:true});
                assert.equal(detalhes.body.pix,null);
                assert.equal(await estoque(p),0);
                assert.equal((await estado(id)).pagamentos.length,0);
                assert.ok((await status(id,'cancelado')).pedido);
                assert.equal(await estoque(p),1);
            } finally {
                env.PIX_CHAVE=anterior.chave;
                env.PIX_RECEBEDOR=anterior.recebedor;
                env.MERCADO_PAGO=anterior.mp;
            }
        });
        await t.test('recuperacao exige conta e nao revela tentativas de outros clientes',async()=>{
            const p=await produto(),body=await compra(p),chave=randomUUID();
            const criado=await post('/checkout',body,cookie,{headers:{'Idempotency-Key':chave}});assert.equal(criado.status,201);
            assert.equal((await request('/checkout/'+chave)).status,401);
            const contaNova=await post('/conta/registrar',{...cadastro,cpf:cpfTeste(71),email:'outra-tentativa@example.com',telefone:'11971717171'});assert.equal(contaNova.status,201);
            assert.equal((await request('/checkout/'+chave,{cookie:contaNova.cookie})).status,404);
            assert.equal((await request('/checkout/'+randomUUID(),{cookie})).status,404);
            assert.equal((await request('/checkout/invalida',{cookie})).status,400);
            for(const valor of ['', 'chave-invalida', 'a'.repeat(100)]) assert.equal((await post('/checkout',body,cookie,{headers:{'Idempotency-Key':valor}})).status,400);
        });
        await t.test('meus pedidos e acompanhamento nao revelam pedidos de outras contas',async()=>{
            const meus=await request('/conta/pedidos',{cookie});assert.equal(meus.status,200);assert.ok(meus.body.dados.some(p=>p.id===primeiroPedido));
            assert.equal((await request('/pedidos/'+primeiroPedido+'/acompanhamento',{cookie})).status,200);
            const legado=await fixture();
            assert.equal((await request('/pedidos/'+legado.id+'/acompanhamento',{cookie})).status,404);
            assert.equal((await request('/pedidos/'+primeiroPedido+'/acompanhamento?telefone='+dados.telefone)).status,401);
            const outra=await post('/conta/registrar',{...cadastro,cpf:cpfTeste(5),email:'outra@example.com',telefone:'11955556666'});
            assert.deepEqual((await request('/conta/pedidos',{cookie:outra.cookie})).body.dados,[]);
            assert.equal((await request('/pedidos/'+primeiroPedido+'/acompanhamento',{cookie:outra.cookie})).status,404);
            const pedido = '/pedidos/' + primeiroPedido;
            for (const [sessao, esperado] of [[undefined, 401], [outra.cookie, 404]]) {
                assert.equal((await post(pedido + '/recebimento', {}, sessao)).status, esperado);
                assert.equal((await post(pedido + '/pos-venda', {tipo:'cancelamento'}, sessao)).status, esperado);
            }
        });
        await t.test('visitante e cliente não podem administrar pedidos, pagamentos ou estoque', async () => {
            const pedido = '/pedidos/' + primeiroPedido;
            const rotas = [
                ['GET', '/pedidos'],
                ['GET', pedido],
                ['GET', pedido + '/pos-venda'],
                ['PATCH', pedido + '/status'],
                ['PATCH', pedido + '/rastreio'],
                ['PATCH', pedido + '/pos-venda/1'],
                ['PATCH', pedido + '/itens/1/reposicao'],
                ['POST', '/pagamentos'],
                ['POST', '/pagamentos/pedido/' + primeiroPedido + '/devolucao-pix']
            ];
            for (const sessao of [undefined, cookie]) {
                for (const [method, rota] of rotas) {
                    const body = method === 'GET' ? undefined : {};
                    const resposta = await request(rota, {method, body, cookie: sessao});
                    assert.equal(resposta.status, 401, method + ' ' + rota + (sessao ? ' como cliente' : ' sem sessão'));
                }
            }
        });
        await t.test('cookie e operacoes de conta recusam expiracao e origem externa',async()=>{
            assert.equal((await post('/conta/entrar',cadastro,undefined,{headers:{'X-Loja-Cliente':''}})).status,403);
            assert.equal((await post('/checkout',{},cookie,{headers:{Origin:'https://site-externo.example'}})).status,403);
            assert.equal((await post('/conta/sair',{},cookie,{headers:{'Sec-Fetch-Site':'cross-site'}})).status,403);
            const temporaria=await post('/conta/entrar',cadastro);await prisma.sessaoCliente.update({where:{tokenHash:hashTokenCliente(temporaria.cookie.split('=')[1])},data:{expiraEm:new Date(0)}});
            assert.equal((await request('/conta/me',{cookie:temporaria.cookie})).status,401);
        });
        await t.test('login bloqueia tentativas repetidas',async()=>{
            const headers={'X-Forwarded-For':'198.51.100.1'};
            for(let i=0;i<env.ADMIN_LOGIN_MAX_TENTATIVAS;i++)assert.equal((await post('/conta/entrar',{email:'bloqueio@example.com',senha:'incorreta'},undefined,{headers})).status,401);
            const r=await post('/conta/entrar',{email:'bloqueio@example.com',senha:'incorreta'},undefined,{headers});assert.equal(r.status,429);assert.ok(Number(r.headers.get('retry-after'))>0);
        });
        await t.test('recuperacao sem remetente configurado fica indisponivel sem prometer envio',async()=>{
            assert.deepEqual((await request('/conta/recuperacao-disponivel')).body,{disponivel:false});
            assert.equal((await post('/conta/recuperar-senha',{email:cadastro.email})).status,503);
            assert.equal(emails.length,0);emailAtivo=true;
            assert.deepEqual((await request('/conta/recuperacao-disponivel')).body,{disponivel:true});
        });
        await t.test('liberacao manual foi removida e recuperacao nao ativa cadastro sem senha',async()=>{
            const antigo=await prisma.cliente.create({data:{nome:'Antigo',cpf:cpfTeste(6),telefone:'11966667777',email:'antigo@example.com',endereco:'Rua antiga'}}),antes=await prisma.cliente.count();
            assert.equal((await post('/conta/registrar',{...cadastro,cpf:antigo.cpf,email:antigo.email})).status,409);
            assert.equal((await post('/clientes/'+antigo.id+'/acesso',{},undefined,{admin:true})).status,404);
            assert.equal((await post('/conta/ativar',{token:'a'.repeat(64),senha:cadastro.senha})).status,404);
            await prisma.contaCliente.create({data:{clienteId:antigo.id,email:antigo.email,conviteHash:hashTokenCliente('a'.repeat(64)),conviteExpiraEm:new Date(Date.now()+60000)}});
            assert.equal((await post('/conta/redefinir-senha',{token:'a'.repeat(64),senha:cadastro.senha})).status,400);
            const a=await post('/conta/recuperar-senha',{email:antigo.email});
            const b=await post('/conta/recuperar-senha',{email:'desconhecido@example.com'});
            assert.equal(a.status,202);assert.deepEqual(a.body,b.body);await aguardarEnviosRecuperacao();
            assert.equal(emails.length,0);assert.equal(await prisma.cliente.count(),antes);
        });
        await t.test('recuperacao envia apenas ao email de login, sem token na resposta e sem encerrar sessao',async()=>{
            const r=await post('/conta/recuperar-senha',{email:' CONTA@EXAMPLE.COM ',destinatario:'outro@example.com',url:'https://externo.example'});
            assert.equal(r.status,202);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.cookie,undefined);
            await aguardarEnviosRecuperacao();assert.equal(emails.length,1);assert.equal(emails[0].email,cadastro.email);assert.match(emails[0].token,/^[a-f0-9]{64}$/);
            assert.ok(!JSON.stringify(r.body).includes(emails[0].token));
            const conta=await prisma.contaCliente.findUniqueOrThrow({where:{clienteId}});
            assert.equal(conta.conviteHash,hashTokenCliente(emails[0].token));assert.notEqual(conta.conviteHash,emails[0].token);
            assert.ok(conta.conviteExpiraEm.getTime()>Date.now());assert.ok(conta.conviteExpiraEm.getTime()<=Date.now()+30*60000);
            assert.equal((await request('/conta/me',{cookie})).status,200);
            const repetido=await post('/conta/recuperar-senha',{email:cadastro.email});await aguardarEnviosRecuperacao();
            assert.deepEqual(repetido.body,r.body);assert.equal(emails.length,1);
        });
        await t.test('novo link invalida anterior, link vencido falha e erro de envio limpa somente seu token',async()=>{
            const clock=mock.method(Date,'now',()=>Date.parse('2030-01-01T00:00:00Z'));
            try{
                const anterior=emails[0].token;
                await post('/conta/recuperar-senha',{email:cadastro.email});await aguardarEnviosRecuperacao();assert.equal(emails.length,2);
                assert.equal((await post('/conta/redefinir-senha',{token:anterior,senha:cadastro.senha})).status,400);
                await prisma.contaCliente.update({where:{clienteId},data:{conviteExpiraEm:new Date(0)}});
                assert.equal((await post('/conta/redefinir-senha',{token:emails[1].token,senha:cadastro.senha})).status,400);
                clock.mock.mockImplementation(()=>Date.parse('2030-01-01T00:02:00Z'));falharEmail=true;
                const r=await post('/conta/recuperar-senha',{email:cadastro.email});assert.equal(r.status,202);await aguardarEnviosRecuperacao();
                assert.equal((await prisma.contaCliente.findUniqueOrThrow({where:{clienteId}})).conviteHash,null);
            }finally{clock.mock.restore();falharEmail=false;}
        });
        await t.test('reset tem uso unico, revoga sessoes e exige login com a nova senha',async()=>{
            const credencialAntiga=await entrarContaCliente(cadastro.email,cadastro.senha);
            const clock=mock.method(Date,'now',()=>Date.parse('2030-01-01T02:00:00Z'));
            try {await post('/conta/recuperar-senha',{email:cadastro.email});await aguardarEnviosRecuperacao();}finally{clock.mock.restore();}
            const token=emails.at(-1).token;
            const resultados=await Promise.all([1,2].map(()=>post('/conta/redefinir-senha',{token,senha:'Nova-senha-teste-123'})));
            assert.deepEqual(resultados.map(r=>r.status).sort(),[200,400]);
            assert.equal((await request('/conta/me',{cookie})).status,401);await assert.rejects(criarSessaoCliente(credencialAntiga),/senha atual/);
            assert.equal((await post('/conta/entrar',cadastro)).status,401);
            const entrada=await post('/conta/entrar',{email:cadastro.email,senha:'Nova-senha-teste-123'});assert.equal(entrada.status,200);cookie=entrada.cookie;
            assert.equal((await request('/conta/me',{cookie})).status,200);
        });
        await t.test('recuperacao valida antes de limitar, bloqueia abuso por IP e rejeita origem externa',async()=>{
            const headers={'X-Forwarded-For':'198.51.100.220'};
            for(let i=0;i<8;i++)assert.equal((await post('/conta/recuperar-senha',{email:'invalido'},undefined,{headers})).status,400);
            for(let i=0;i<5;i++)assert.equal((await post('/conta/recuperar-senha',{email:'limite'+i+'@example.com'},undefined,{headers})).status,202);
            const r=await post('/conta/recuperar-senha',{email:'limite@example.com'},undefined,{headers});assert.equal(r.status,429);assert.ok(Number(r.headers.get('retry-after'))>0);
            assert.equal((await post('/conta/recuperar-senha',{email:cadastro.email},undefined,{headers:{Origin:'https://externo.example'}})).status,403);
            assert.equal((await post('/conta/registrar',{...cadastro,email:'curta@example.com',senha:'123'})).status,400);
            await aguardarEnviosRecuperacao();
        });
        await t.test('admin completa CPF antigo sem reescrever pedidos anteriores',async()=>{
            const legado=await fixture();
            const atualizar=async cpf=>{
                const r=await fetch(base+'/clientes/'+cliente.id,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tokenAdmin},body:JSON.stringify({cpf})});
                return {status:r.status,body:await r.json()};
            };
            assert.equal((await atualizar('111.444.777-36')).status,400);
            const r=await atualizar(cpfTeste(7));assert.equal(r.status,200);assert.equal(r.body.cpf,cpfTeste(7));
            assert.equal((await estado(legado.id)).entregaCpf,null);
            const novo=await fixture();assert.equal((await estado(novo.id)).entregaCpf,cpfTeste(7));
            assert.equal((await atualizar(cpfTeste(17))).status,200);assert.equal((await estado(novo.id)).entregaCpf,cpfTeste(7));
            assert.equal((await atualizar('11144477735')).status,409);
            assert.equal((await atualizar(cpfTeste(7))).status,200);
            assert.equal((await request('/clientes/'+cliente.id,{admin:true})).body.cpf,cpfTeste(7));
        });
        await t.test('admin impede telefone repetido sem sobrescrever outro cliente',async()=>{
            const antes=await prisma.cliente.findUniqueOrThrow({where:{id:cliente.id}});
            const bloqueado=await post('/clientes',{...dados,cpf:cpfTeste(8),telefone:cliente.telefone},undefined,{admin:true});assert.equal(bloqueado.status,409);
            const a=await post('/clientes',{...dados,cpf:cpfTeste(8),telefone:'11980808080'},undefined,{admin:true});assert.equal(a.status,201);assert.notEqual(a.body.id,cliente.id);
            const b=await post('/clientes',{...dados,cpf:cpfTeste(8),telefone:'11981818181'},undefined,{admin:true});assert.equal(b.status,200);assert.equal(b.body.id,a.body.id);
            const semCpf=await post('/clientes',{...dados,cpf:undefined,telefone:cliente.telefone},undefined,{admin:true});assert.equal(semCpf.status,409);
            assert.deepEqual(await prisma.cliente.findUniqueOrThrow({where:{id:cliente.id}}),antes);
        });
        await t.test('minhas solicitacoes isola contas, pagina e nao expoe anotacoes nem pedidos alheios',async()=>{
            const perfil={...cadastro,cpf:cpfTeste(31),email:'solicitacoes@example.com',telefone:'11931313131'};
            const registro=await post('/conta/registrar',perfil);assert.equal(registro.status,201);
            const sessao=registro.cookie,id=(await request('/conta/me',{cookie:sessao})).body.cliente.id;
            const p=await produto();const pedido=await post('/checkout',await compra(p,{cpf:perfil.cpf,telefone:perfil.telefone}),sessao);assert.equal(pedido.status,201);
            for(let i=0;i<21;i++)await prisma.solicitacaoProduto.create({data:{clienteId:id,nomeProduto:'Solicitado '+i,descricao:'Descricao do cliente',observacaoAdmin:'CUSTO INTERNO CONFIDENCIAL',valorCotado:50,status:i===18?'em_analise':'cotada',pedidoId:i===20?pedido.body.id:i===19?primeiroPedido:null}});
            await prisma.solicitacaoProduto.create({data:{clienteId,nomeProduto:'De outro cliente',descricao:'Privado'}});
            await prisma.solicitacaoProduto.create({data:{contatoTelefone:perfil.telefone,nomeProduto:'Sem vinculo',descricao:'Privado'}});
            assert.equal((await request('/conta/solicitacoes')).status,401);
            assert.equal((await request('/conta/solicitacoes',{admin:true})).status,401);
            const primeira=await request('/conta/solicitacoes',{cookie:sessao});assert.equal(primeira.status,200);assert.equal(primeira.headers.get('cache-control'),'no-store');assert.equal(primeira.body.total,21);assert.equal(primeira.body.totalPaginas,3);assert.equal(primeira.body.dados.length,10);
            assert.equal(primeira.body.dados[0].pedidoId,pedido.body.id);assert.equal(primeira.body.dados[1].pedidoId,null);assert.equal(primeira.body.dados[2].cotacao,null);assert.equal(primeira.body.dados[0].cotacao.valor,50);
            assert.deepEqual(Object.keys(primeira.body.dados[0]).sort(),['cotacao','criadoEm','descricao','id','nomeProduto','pedidoId','status']);
            assert.ok(!JSON.stringify(primeira.body).includes('CONFIDENCIAL'));
            const segunda=await request('/conta/solicitacoes?pagina=2',{cookie:sessao}),terceira=await request('/conta/solicitacoes?pagina=3',{cookie:sessao});
            assert.equal(segunda.body.dados.length,10);assert.equal(terceira.body.dados.length,1);assert.equal(new Set([...primeira.body.dados,...segunda.body.dados,...terceira.body.dados].map(s=>s.id)).size,21);
            for(const query of ['pagina=0','pagina=-1','pagina=1.2','pagina=abc','pagina=100001','clienteId='+clienteId,'pagina=1&pagina=2'])assert.equal((await request('/conta/solicitacoes?'+query,{cookie:sessao})).status,400);
        });
        await t.test('sair invalida a sessao no servidor',async()=>{
            assert.equal((await post('/conta/sair',{},cookie)).status,200);
            assert.equal((await request('/conta/me',{cookie})).status,401);
        });
        await t.test('admin continua criando pedido manual; solicitacao da loja exige conta e usa seus dados',async()=>{
            const r=await post('/clientes',{...dados,cpf:cpfTeste(7),telefone:cliente.telefone,nome:'Revisado pelo admin'},undefined,{admin:true});
            assert.equal(r.status,200);assert.equal(r.body.id,cliente.id);
            const p=await produto();const pedido=await post('/pedidos',{clienteId:cliente.id,itens:[{produtoId:p.id,quantidade:1}],freteManualValor:5},undefined,{admin:true});
            assert.equal(pedido.status,201);assert.equal(pedido.body.total,15);
            const dadosProduto={nomeProduto:'Produto procurado',descricao:'Quero cotar'};
            assert.equal((await post('/solicitacoes/publica',dadosProduto)).status,401);
            const login=await post('/conta/entrar',{email:cadastro.email,senha:'Nova-senha-teste-123'});
            assert.equal(login.status,200);
            const antes=await prisma.cliente.count();
            for (const injetado of [{clienteId:cliente.id},{nome:'Outra pessoa'},{telefone:'11900000000'}]) {
                assert.equal((await post('/solicitacoes/publica',{...dadosProduto,...injetado},login.cookie)).status,400);
            }
            assert.equal((await post('/solicitacoes/publica',dadosProduto,login.cookie,{headers:{'X-Loja-Cliente':''}})).status,403);
            const solicitacao=await post('/solicitacoes/publica',dadosProduto,login.cookie);assert.equal(solicitacao.status,201);
            const salva=await prisma.solicitacaoProduto.findUniqueOrThrow({where:{id:solicitacao.body.id}});
            const titular=await prisma.cliente.findUniqueOrThrow({where:{id:clienteId}});
            assert.equal(salva.clienteId,clienteId);assert.equal(salva.contatoNome,titular.nome);assert.equal(salva.contatoTelefone,titular.telefone);
            assert.equal(await prisma.cliente.count(),antes);
            const listagem=await request('/solicitacoes/'+salva.id,{admin:true});assert.equal(listagem.status,200);assert.equal(listagem.body.clienteId,clienteId);
        });
    } finally {
        await aguardarEnviosRecuperacao();disponibilidadeMock.mock.restore();envioMock.mock.restore(); await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve())); }
});

test('cotacao explica recusa por medidas ou trecho sem expor retorno bruto do provedor',async()=>{
    const p=await produto(),original=globalThis.fetch;
    const requisicao=()=>cotarFrete(cliente.cep,[{produtoId:p.id,quantidade:1}]);
    try {
        globalThis.fetch=async()=>Response.json([{id:1,error:'Transportadora nao atende este trecho.'},{id:2,error:'Dimensoes do objeto ultrapassam o limite da transportadora.'}]);
        await assert.rejects(requisicao(),/peso ou tamanho da embalagem/);
        globalThis.fetch=async()=>Response.json([{id:1,error:'Transportadora nao atende este trecho.'},{id:2,error:'Transportadora nao atende este trecho.'}]);
        await assert.rejects(requisicao(),/nao atendem este trecho/);
        globalThis.fetch=async()=>Response.json([{id:1,error:'Erro interno confidencial'},{id:2,error:'Falha interna'}]);
        await assert.rejects(requisicao(),erro=>erro.status===422 && !erro.message.includes('confidencial') && /Nenhuma opcao/.test(erro.message));
        globalThis.fetch=async()=>Response.json([{id:1,error:'Dimensoes ultrapassam limite'},{id:2,name:'SEDEX',company:{name:'Correios'},custom_price:'18.75',custom_delivery_time:2}]);
        const cotacao=await requisicao();assert.equal(cotacao.opcoes.length,1);assert.equal(cotacao.opcoes[0].servico,'SEDEX');
    }finally{globalThis.fetch=original;}
});


// Mercado Pago: todas as respostas externas sao simuladas e o banco e descartavel.
const {iniciarPagamentoMp,consultarPagamentoMp,consultarTentativaEncerradaMp,listarTentativasMp,cancelarPedidoNaoPagoMp,reembolsarPedidoTesteMp,resumoMercadoPago}=await import('../src/services/mercado-pago.service.ts');
function configMpTeste(){return {token:'token-ficticio-mp',origem:'https://loja.example',segredoWebhook:'segredo-webhook-teste'};}
function criarServidorMpSimulado() {
    const orders=new Map(),chamadas=[];
    let responder404AposReembolso=false;
    const fetchMock=mock.method(globalThis,'fetch',async(url,options)=>{
        assert.ok(url.startsWith('https://api.mercadopago.com/v1/orders'));
        chamadas.push({url,options});
        if(options.method==='POST'&&url.endsWith('/cancel')){
            assert.ok(options.headers['X-Idempotency-Key']);
            const order=[...orders.values()].find(o=>url.endsWith('/'+o.id+'/cancel'));
            assert.ok(order,'Cancela order conhecida');
            if(!['created','action_required'].includes(order.status))return Response.json({message:'cannot_cancel_order'},{status:409});
            order.status='canceled';order.status_detail='canceled';order.last_updated_date='2026-10-31T10:02:00.000Z';
            return Response.json(order);
        }
        if(options.method==='POST'&&url.endsWith('/refund')){
            assert.ok(options.headers['X-Idempotency-Key']);
            assert.equal(options.body,undefined);
            const order=[...orders.values()].find(o=>url.endsWith('/'+o.id+'/refund'));
            assert.ok(order,'Reembolsa order conhecida');
            if(order.status==='refunded')return Response.json({message:'order_already_refunded'},{status:409});
            assert.equal(order.status,'processed');
            order.status='refunded';order.status_detail='refunded';order.last_updated_date='2026-10-31T10:04:00.000Z';
            order.transactions.refunds=[{id:'REF'+order.id.slice(6),transaction_id:order.transactions.payments[0].id,
                amount:order.total_amount,status:'processed'}];
            return Response.json(order,{status:201});
        }
        if(options.method==='POST'){
            const chave=options.headers['X-Idempotency-Key'];
            if(!orders.has(chave)){
                const corpo=JSON.parse(options.body);
                const id='ORDTST'+chave.replaceAll('-','').toUpperCase();
                orders.set(chave,{id,type:'online',processing_mode:'manual',currency:'BRL',user_id:'12345',
                    external_reference:chave,total_amount:corpo.total_amount,total_paid_amount:'0.00',status:'created',
                    last_updated_date:'2026-10-31T10:00:00.000Z',checkout_url:'https://www.mercadopago.com.br/checkout/v1/redirect?order_id='+id});
            }
            return Response.json(orders.get(chave));
        }
        const order=[...orders.values()].find(o=>url.endsWith('/'+o.id));
        assert.ok(order,'Consulta de order conhecida');
        if(responder404AposReembolso && order.status==='refunded')return Response.json({message:'not found'},{status:404});
        return Response.json(order);
    });
    return {orders,chamadas,simular404AposReembolso:()=>{responder404AposReembolso=true;},restaurar:()=>fetchMock.mock.restore()};
}
function aprovarOrderTeste(order){
    order.status='processed';order.status_detail='accredited';order.total_paid_amount=order.total_amount;
    order.last_updated_date='2026-10-31T10:01:00.000Z';
    order.transactions={payments:[{id:'PAY'+order.id.slice(6),amount:order.total_amount,paid_amount:order.total_amount,
        status:'processed',status_detail:'accredited',payment_method:{type:'credit_card',id:'visa'}}]};
}
test('reembolso total MP de teste exige solicitacao, confirma API e devolve estoque uma vez',async()=>{
    const anterior=env.MERCADO_PAGO;env.MERCADO_PAGO=configMpTeste();const mp=criarServidorMpSimulado();
    try {
        const {id,p}=await fixture();await iniciarPagamentoMp(id,cliente.id);
        const order=[...mp.orders.values()][0];aprovarOrderTeste(order);await consultarPagamentoMp(id);
        await assert.rejects(reembolsarPedidoTesteMp(id,999999),/nao encontrado/);
        const solicitacao=(await solicitarPosVenda(id,cliente.id,'cancelamento','Quero cancelar')).solicitacao;
        await prisma.reembolsoMercadoPago.create({data:{pedidoId:id,solicitacaoId:solicitacao.id,chave:randomUUID(),orderId:order.id}});
        await assert.rejects(atualizarPosVenda(id,solicitacao.id,'encerrada','Reembolso ja foi solicitado ao provedor.'),/Aguarde a confirmacao/);
        const resultado=await reembolsarPedidoTesteMp(id,solicitacao.id);
        assert.equal(resultado.confirmado,true);
        assert.equal((await estado(id)).status,'cancelado');
        assert.equal((await estado(id)).pagamentos[0].status,'reembolsado');
        assert.equal(await estoque(p),5);
        assert.equal((await prisma.solicitacaoPosVenda.findUniqueOrThrow({where:{id:solicitacao.id}})).status,'encerrada');
        assert.equal((await prisma.reembolsoMercadoPago.findUniqueOrThrow({where:{pedidoId:id}})).status,'confirmado');
        assert.equal(mp.chamadas.filter(c=>c.url.endsWith('/refund')).length,1);
        const consultasAntes=mp.chamadas.length;
        mp.simular404AposReembolso();
        await consultarPagamentoMp(id);
        assert.equal(mp.chamadas.length,consultasAntes);
        assert.equal(await estoque(p),5);
        assert.equal((await estado(id)).historico.filter(h=>h.descricao.includes('Reembolso total')).length,1);
    }finally{mp.restaurar();env.MERCADO_PAGO=anterior;}
});
test('reembolso de pedido internacional direto nao aumenta estoque local',async()=>{
    const anterior=env.MERCADO_PAGO;env.MERCADO_PAGO=configMpTeste();const mp=criarServidorMpSimulado();
    try {
        const p=await prisma.produto.create({data:{nome:'Encomenda direta',preco:100,estoque:3,tipoEnvio:'internacional_direto',publicadoNaLoja:false}});
        const pedido=(await criarPedidoReal(cliente.id,[{produtoId:p.id,quantidade:1}],undefined,
            {tipoEnvio:'internacional_direto',permitirProdutoInterno:true,freteInternacionalValor:45,clienteCienteTaxasImportacao:true})).pedido;
        assert.ok(pedido);assert.equal(await estoque(p),3);
        await iniciarPagamentoMp(pedido.id,cliente.id);
        const order=[...mp.orders.values()][0];aprovarOrderTeste(order);await consultarPagamentoMp(pedido.id);
        const solicitacao=(await solicitarPosVenda(pedido.id,cliente.id,'cancelamento',null)).solicitacao;
        assert.equal((await reembolsarPedidoTesteMp(pedido.id,solicitacao.id)).confirmado,true);
        assert.equal(await estoque(p),3);
        assert.equal((await estado(pedido.id)).status,'cancelado');
    }finally{mp.restaurar();env.MERCADO_PAGO=anterior;}
});
test('cobranca em revisao nao inicia reembolso nem prende a solicitacao',async()=>{
    const anterior=env.MERCADO_PAGO;env.MERCADO_PAGO=configMpTeste();const mp=criarServidorMpSimulado();
    try {
        const {id}=await fixture();await iniciarPagamentoMp(id,cliente.id);
        const order=[...mp.orders.values()][0];aprovarOrderTeste(order);await consultarPagamentoMp(id);
        const solicitacao=(await solicitarPosVenda(id,cliente.id,'cancelamento',null)).solicitacao;
        order.status_detail='partially_refunded';
        await assert.rejects(reembolsarPedidoTesteMp(id,solicitacao.id),/Cobranca em revisao/);
        assert.equal(await prisma.reembolsoMercadoPago.count({where:{pedidoId:id}}),0);
        assert.equal(mp.chamadas.filter(c=>c.url.endsWith('/refund')).length,0);
        const encerrada=await atualizarPosVenda(id,solicitacao.id,'encerrada','Pagamento requer revisao manual no provedor.');
        assert.equal(encerrada.status,'encerrada');
    }finally{mp.restaurar();env.MERCADO_PAGO=anterior;}
});
test('MP cria uma tentativa por pedido, soma frete e protege dono, Pix manual e envio',async()=>{
    const anterior=env.MERCADO_PAGO;env.MERCADO_PAGO=configMpTeste();const mp=criarServidorMpSimulado();
    try {
        const {id,p}=await fixture();
        await assert.rejects(iniciarPagamentoMp(id,cliente.id+100000),/nao encontrado/);
        const cancelamento = await solicitarPosVenda(id, cliente.id, 'cancelamento', 'Teste de cancelamento');
        await assert.rejects(iniciarPagamentoMp(id,cliente.id), /antes de pagar/);
        await atualizarPosVenda(id, cancelamento.solicitacao.id, 'encerrada', 'Cliente decidiu continuar com o pedido.');
        assert.equal(mp.chamadas.length,0);
        const respostas=await Promise.all([iniciarPagamentoMp(id,cliente.id),iniciarPagamentoMp(id,cliente.id)]);
        assert.equal(respostas[0].url,respostas[1].url);
        assert.equal(mp.orders.size,1);
        assert.equal((await resumoMercadoPago(id)).linkCriado,true);
        assert.equal(await prisma.cobrancaMercadoPago.count({where:{pedidoId:id}}),1);
        const corpo=JSON.parse(mp.chamadas[0].options.body);
        assert.equal(corpo.total_amount,'28.75');assert.equal(corpo.items[1].title,'Frete');
        assert.equal(corpo.items[1].unit_price,'18.75');assert.ok(corpo.config.payment_method.not_allowed_types.includes('ticket'));
        assert.equal(corpo.config.online.success_url,'https://loja.example/loja/acompanhamento?pedido='+id);
        assert.ok((await pagar(id,'pix')).mensagemErro.includes('Mercado Pago'));
        assert.ok((await status(id,'cancelado')).mensagemErro.includes('Mercado Pago'));
        assert.equal((await estado(id)).status,'pendente');assert.equal(await estoque(p),4);
        await assert.rejects(consultarPagamentoMp(id,cliente.id+100000),/nao encontrado/);
        const ordem=[...mp.orders.values()][0];aprovarOrderTeste(ordem);
        await Promise.all([consultarPagamentoMp(id,cliente.id),consultarPagamentoMp(id,cliente.id)]);
        const pedido=await estado(id);
        assert.equal(pedido.status,'pago');assert.equal(pedido.pagamentos.length,1);
        assert.equal(pedido.pagamentos[0].metodo,'cartao');assert.equal(Number(pedido.pagamentos[0].valor),28.75);
        assert.equal(pedido.historico.filter(h=>h.status==='pago').length,1);
        assert.ok((await status(id,'enviado')).mensagemErro.includes('TESTE'));
    } finally {mp.restaurar();env.MERCADO_PAGO=anterior;}
});
test('MP aceita recusas sem valor antes de uma aprovacao, mas revisa creditos ambiguos',async()=>{
    const anterior=env.MERCADO_PAGO;env.MERCADO_PAGO=configMpTeste();const mp=criarServidorMpSimulado();
    try {
        const primeiro=await fixture();await iniciarPagamentoMp(primeiro.id,cliente.id);
        const order=[...mp.orders.values()][0];aprovarOrderTeste(order);
        const aprovada=order.transactions.payments[0];
        order.transactions.payments=[
            {id:aprovada.id+'A',amount:order.total_amount,status:'failed',status_detail:'rejected_by_issuer',payment_method:{type:'credit_card',id:'visa'}},
            {id:aprovada.id+'B',amount:order.total_amount,paid_amount:'0.00',status:'failed',status_detail:'rejected_by_issuer',payment_method:{type:'credit_card',id:'visa'}},
            aprovada
        ];
        await consultarPagamentoMp(primeiro.id,cliente.id);
        const pago=await estado(primeiro.id);
        assert.equal(pago.status,'pago');assert.equal(pago.pagamentos.length,1);
        assert.equal(pago.pagamentos[0].mercadoPagoId,aprovada.id);
        assert.equal((await resumoMercadoPago(primeiro.id)).revisao,false);
        const diagnostico=await listarTentativasMp(primeiro.id);
        assert.equal(diagnostico.tentativas.length,1);
        assert.deepEqual(diagnostico.tentativas[0].transacoes.map(t=>t.status),['failed','failed','processed']);
        assert.equal(diagnostico.tentativas[0].totalPago,28.75);
        assert.equal(JSON.stringify(diagnostico).includes('payment_method'),false);

        const segundo=await fixture();await iniciarPagamentoMp(segundo.id,cliente.id);
        const dupla=[...mp.orders.values()][1];aprovarOrderTeste(dupla);
        dupla.transactions.payments.push({...dupla.transactions.payments[0],id:dupla.transactions.payments[0].id+'B'});
        await consultarPagamentoMp(segundo.id,cliente.id);
        assert.equal((await estado(segundo.id)).pagamentos.length,0);
        assert.equal((await resumoMercadoPago(segundo.id)).revisao,true);

        const terceiro=await fixture();await iniciarPagamentoMp(terceiro.id,cliente.id);
        const estranho=[...mp.orders.values()][2];aprovarOrderTeste(estranho);
        estranho.transactions.payments.push({id:estranho.transactions.payments[0].id+'C',amount:estranho.total_amount,
            paid_amount:'1.00',status:'failed',status_detail:'rejected_by_issuer',payment_method:{type:'credit_card',id:'visa'}});
        await consultarPagamentoMp(terceiro.id,cliente.id);
        assert.equal((await estado(terceiro.id)).pagamentos.length,0);
        assert.equal((await resumoMercadoPago(terceiro.id)).revisao,true);
    }finally{mp.restaurar();env.MERCADO_PAGO=anterior;}
});
test('MP timeout preserva chave e corpo para retentar; pago/cancelado nao criam cobranca',async()=>{
    const anterior=env.MERCADO_PAGO;env.MERCADO_PAGO=configMpTeste();
    const f=await fixture();let primeiroCorpo,primeiraChave;
    const falha=mock.method(globalThis,'fetch',async(_url,options)=>{primeiroCorpo=options.body;primeiraChave=options.headers['X-Idempotency-Key'];throw Error('timeout');});
    try {await assert.rejects(iniciarPagamentoMp(f.id,cliente.id),/nao respondeu/);}
    finally {falha.mock.restore();}
    const mp=criarServidorMpSimulado();
    try {
        await iniciarPagamentoMp(f.id,cliente.id);
        assert.equal(mp.chamadas[0].options.body,primeiroCorpo);
        assert.equal(mp.chamadas[0].options.headers['X-Idempotency-Key'],primeiraChave);
        for(const encerramento of ['pago','cancelado']){
            const novo=await fixture();
            if(encerramento==='pago')await pagar(novo.id,'pix');else await status(novo.id,'cancelado');
            await assert.rejects(iniciarPagamentoMp(novo.id,cliente.id),/nao esta disponivel/);
            assert.equal(await prisma.cobrancaMercadoPago.count({where:{pedidoId:novo.id}}),0);
        }
    } finally {mp.restaurar();env.MERCADO_PAGO=anterior;}
});
test('MP recusado permite duas novas tentativas no mesmo pedido, sem duplicar estoque',async()=>{
    const anterior=env.MERCADO_PAGO;env.MERCADO_PAGO=configMpTeste();const mp=criarServidorMpSimulado();
    try {
        const {id,p}=await fixture();
        await iniciarPagamentoMp(id,cliente.id);
        const primeira=[...mp.orders.values()][0];
        primeira.status='failed';primeira.status_detail='rejected_by_issuer';
        primeira.last_updated_date='2026-10-31T10:01:00.000Z';
        await consultarPagamentoMp(id,cliente.id);
        const respostas=await Promise.all([iniciarPagamentoMp(id,cliente.id),iniciarPagamentoMp(id,cliente.id)]);
        assert.equal(respostas[0].url,respostas[1].url);
        assert.equal(mp.orders.size,2);
        assert.equal(await prisma.cobrancaMercadoPagoEncerrada.count({where:{pedidoId:id}}),1);
        const diagnostico=await listarTentativasMp(id);
        assert.deepEqual(diagnostico.tentativas.map(t=>t.status),['failed','created']);
        assert.equal((await estado(id)).status,'pendente');assert.equal(await estoque(p),4);
        const segunda=[...mp.orders.values()][1];
        segunda.status='canceled';segunda.status_detail='canceled';
        segunda.last_updated_date='2026-10-31T10:02:00.000Z';
        await consultarPagamentoMp(id,cliente.id);
        await iniciarPagamentoMp(id,cliente.id);
        assert.equal(mp.orders.size,3);
        const terceira=[...mp.orders.values()][2];
        terceira.status='failed';terceira.status_detail='processing_error';
        terceira.last_updated_date='2026-10-31T10:03:00.000Z';
        await consultarPagamentoMp(id,cliente.id);
        await assert.rejects(iniciarPagamentoMp(id,cliente.id),/Limite de tentativas/);
        assert.equal(mp.orders.size,3);
        assert.equal(await prisma.cobrancaMercadoPagoEncerrada.count({where:{pedidoId:id}}),2);
        assert.equal(await estoque(p),4);
    }finally{mp.restaurar();env.MERCADO_PAGO=anterior;}
});
test('MP cancela somente pedido sem pagamento confirmado e devolve estoque uma vez',async()=>{
    const anterior=env.MERCADO_PAGO;env.MERCADO_PAGO=configMpTeste();const mp=criarServidorMpSimulado();
    try {
        const aberto=await fixture();await iniciarPagamentoMp(aberto.id,cliente.id);
        assert.match((await status(aberto.id,'cancelado')).mensagemErro,/cancelamento Mercado Pago/);
        const cancelado=await cancelarPedidoNaoPagoMp(aberto.id);
        assert.equal(cancelado.pedido.status,'cancelado');
        assert.equal((await estado(aberto.id)).pagamentos.length,0);
        assert.equal(await estoque(aberto.p),5);
        assert.equal((await estado(aberto.id)).historico.filter(h=>h.status==='cancelado').length,1);

        const recusado=await fixture();await iniciarPagamentoMp(recusado.id,cliente.id);
        const orderRecusada=[...mp.orders.values()][1];
        orderRecusada.status='failed';orderRecusada.status_detail='rejected_by_issuer';
        orderRecusada.last_updated_date='2026-10-31T10:01:00.000Z';
        await cancelarPedidoNaoPagoMp(recusado.id);
        assert.equal((await estado(recusado.id)).status,'cancelado');
        assert.equal(await estoque(recusado.p),5);

        const pago=await fixture();await iniciarPagamentoMp(pago.id,cliente.id);
        const orderPaga=[...mp.orders.values()][2];aprovarOrderTeste(orderPaga);
        await assert.rejects(cancelarPedidoNaoPagoMp(pago.id),/valor pago/);
        assert.equal((await estado(pago.id)).status,'pendente');
        assert.equal(await estoque(pago.p),4);
    }finally{mp.restaurar();env.MERCADO_PAGO=anterior;}
});
test('MP bloqueia novas cobrancas se uma tentativa antiga for aprovada tardiamente',async()=>{
    const anterior=env.MERCADO_PAGO;env.MERCADO_PAGO=configMpTeste();const mp=criarServidorMpSimulado();
    try {
        const {id,p}=await fixture();await iniciarPagamentoMp(id,cliente.id);
        const primeira=[...mp.orders.values()][0];
        primeira.status='failed';primeira.status_detail='rejected_by_issuer';
        primeira.last_updated_date='2026-10-31T10:01:00.000Z';
        await consultarPagamentoMp(id,cliente.id);await iniciarPagamentoMp(id,cliente.id);
        aprovarOrderTeste(primeira);primeira.last_updated_date='2026-10-31T10:03:00.000Z';
        await consultarTentativaEncerradaMp(primeira.id);
        assert.equal((await resumoMercadoPago(id)).revisao,true);
        await assert.rejects(iniciarPagamentoMp(id,cliente.id),/revisao/);
        assert.equal((await estado(id)).pagamentos.length,0);
        assert.equal(await estoque(p),4);
        assert.equal(mp.orders.size,2);
    }finally{mp.restaurar();env.MERCADO_PAGO=anterior;}
});
test('MP nao aprova pendente, parcial, order divergente, vendedor ou moeda errados',async()=>{
    const anterior=env.MERCADO_PAGO;env.MERCADO_PAGO=configMpTeste();const mp=criarServidorMpSimulado();
    try {
        const {id}=await fixture();await iniciarPagamentoMp(id,cliente.id);const ordem=[...mp.orders.values()][0];
        await consultarPagamentoMp(id,cliente.id);assert.equal((await estado(id)).status,'pendente');
        const original=structuredClone(ordem);aprovarOrderTeste(ordem);
        for(const [campo,valor] of [['currency','USD'],['total_amount','0.01'],['external_reference','outro'],['user_id','987'],['live_mode',true]]){
            const guardado=ordem[campo];ordem[campo]=valor;
            await assert.rejects(consultarPagamentoMp(id,cliente.id));assert.equal((await estado(id)).pagamentos.length,0);
            if(guardado===undefined)delete ordem[campo];else ordem[campo]=guardado;
        }
        ordem.total_paid_amount='1.00';await consultarPagamentoMp(id,cliente.id);
        assert.equal((await estado(id)).status,'pendente');assert.equal((await estado(id)).pagamentos.length,0);
        assert.equal((await prisma.cobrancaMercadoPago.findUniqueOrThrow({where:{pedidoId:id}})).revisao,true);
    } finally {mp.restaurar();env.MERCADO_PAGO=anterior;}
});
test('MP reembolso/contestacao bloqueia aprovacao anterior sem devolver estoque automaticamente',async()=>{
    const anterior=env.MERCADO_PAGO;env.MERCADO_PAGO=configMpTeste();const mp=criarServidorMpSimulado();
    try {
        const {id,p}=await fixture();await iniciarPagamentoMp(id,cliente.id);const ordem=[...mp.orders.values()][0];
        aprovarOrderTeste(ordem);await consultarPagamentoMp(id,cliente.id);
        ordem.status='refunded';ordem.status_detail='refunded';ordem.last_updated_date='2026-10-31T10:02:00Z';
        await consultarPagamentoMp(id,cliente.id);await consultarPagamentoMp(id,cliente.id);
        const pedido=await estado(id);assert.equal(pedido.pagamentos[0].status,'em_revisao');
        assert.equal(pedido.pagamentos.length,1);assert.equal(await estoque(p),4);
        assert.equal(pedido.historico.filter(h=>h.descricao.includes('precisa de revisao')).length,1);
        aprovarOrderTeste(ordem);await consultarPagamentoMp(id,cliente.id); // resposta mais antiga nao desfaz revisao
        assert.equal((await estado(id)).pagamentos[0].status,'em_revisao');
    } finally {mp.restaurar();env.MERCADO_PAGO=anterior;}
});
test('webhook MP exige assinatura e consulta API; corpo forged nao confirma pagamento',async()=>{
    const {default:express}=await import('express');
    const {createHmac}=await import('node:crypto');
    const {mercadoPagoRoutes}=await import('../src/routes/mercado-pago.routes.ts');
    const anterior=env.MERCADO_PAGO;env.MERCADO_PAGO=configMpTeste();const mp=criarServidorMpSimulado();
    const {id}=await fixture();await iniciarPagamentoMp(id,cliente.id);const ordem=[...mp.orders.values()][0];
    // Captura fetch original para chamadas HTTP locais, mantendo a API externa simulada.
    const apiFetch=globalThis.fetch;mp.restaurar();
    const realFetch=globalThis.fetch;
    const interceptar=mock.method(globalThis,'fetch',(url,options)=>String(url).startsWith('http://127.0.0.1:')?realFetch(url,options):apiFetch(url,options));
    const app=express();app.use(express.json());app.use('/mercado-pago',mercadoPagoRoutes);
    const servidor=app.listen(0,'127.0.0.1');await new Promise(resolve=>servidor.once('listening',resolve));
    const base='http://127.0.0.1:'+servidor.address().port+'/mercado-pago';
    try {
        const requestId='req-webhook-123',ts='1793455200000';
        const assinatura='ts='+ts+',v1='+createHmac('sha256',env.MERCADO_PAGO.segredoWebhook)
            .update('id:'+ordem.id+';request-id:'+requestId+';ts:'+ts+';').digest('hex');
        const enviar=(assinaturaAtual,bodyId=ordem.id)=>realFetch(base+'/webhook?data.id='+ordem.id,{
            method:'POST',headers:{'Content-Type':'application/json','x-signature':assinaturaAtual,'x-request-id':requestId},
            body:JSON.stringify({type:'order',live_mode:false,data:{id:bodyId,status:'processed',status_detail:'accredited'}})
        });
        assert.equal((await enviar('errada')).status,401);
        assert.equal((await enviar(assinatura,ordem.id+'A')).status,400);
        assert.equal((await enviar(assinatura)).status,200);
        assert.equal((await estado(id)).status,'pendente');
        aprovarOrderTeste(ordem);
        assert.equal((await enviar(assinatura)).status,200);
        assert.equal((await enviar(assinatura)).status,200);
        assert.equal((await estado(id)).pagamentos.length,1);
        assert.equal((await realFetch(base+'/admin/pedidos/'+id+'/tentativas')).status,401);
        assert.equal((await realFetch(base+'/admin/pedidos/'+id+'/cancelar',{method:'POST'})).status,401);
        assert.equal((await realFetch(base+'/pedidos/'+id+'/iniciar',{method:'POST',headers:{'Content-Type':'application/json','X-Loja-Cliente':'1'},body:'{}'})).status,401);
    } finally {
        servidor.closeAllConnections();await new Promise(resolve=>servidor.close(resolve));
        interceptar.mock.restore();env.MERCADO_PAGO=anterior;
    }
});

test('raio da loja, retirada e entrega sem rastreio preservam estoque e preço cotado', async t => {
    const { taxaLocal } = await import('../src/services/entrega-local.ts');
    assert.deepEqual([0, 2, 2.001, 5, 5.001, 10, 10.001].map(taxaLocal), [10,10,20,20,30,30,null]);
    const anterior = { ...env };
    t.after(() => Object.assign(env, anterior));
    Object.assign(env, { ENTREGA_LOCAL:true, ORIGEM_FIXA:{latitude:-23,longitude:-46}, LOJA_WHATSAPP:'11900000000' });
    t.mock.method(globalThis, 'fetch', async url => {
        const cep = url.split('/').pop();
        if (cep === '99999999') throw Error('indisponível');
        return Response.json({cep, address: 'Rua teste', lat: cep === cliente.cep ? '-23.03' : '-24', lng: '-46'});
    });
    const p = await prisma.produto.create({data:{nome:'Local',preco:10,estoque:2,publicadoNaLoja:true}});
    const itens = [{produtoId:p.id,quantidade:1}];
    for (const cep of ['99999999','20000000']) {
        const { opcoes } = await cotarFrete(cep,itens);
        assert.deepEqual(opcoes.map(o=>o.servicoId),['retirada']);
        assert.equal(opcoes[0].motivoConsulta, cep === '99999999' ? 'sem_localizacao' : 'fora_do_raio');
    }
    const {opcoes} = await cotarFrete(cliente.cep,itens);
    assert.deepEqual(opcoes.map(o=>o.valor),[20,0]);
    for (const opcao of opcoes) {
        const token = opcao.token;
        const cotados = [{produto:p,quantidade:1}];
        assert.throws(()=>validarCotacaoFrete(token,cotados,'20000000'));
        const {pedido} = await criarPedidoReal(cliente.id,itens,undefined,{freteToken:token});
        assert.equal(pedido.total,10+opcao.valor);
        assert.equal(pedido.fretePrazoDias,null);
        assert.equal(pedido.whatsappLoja,env.LOJA_WHATSAPP);
        assert.ok((await status(pedido.id,'enviado')).mensagemErro);
        await pagar(pedido.id,'pix');
        assert.ok((await status(pedido.id,'enviado')).pedido);
        const {acompanhamento} = await obterAcompanhamentoPedido(pedido.id,cliente.id);
        assert.equal(acompanhamento.freteServicoId,opcao.servicoId);
        assert.match(acompanhamento.mensagem,opcao.valor ? /entrega/ : /retirada/);
        await confirmarRecebimento(pedido.id,cliente.id);
    }
    assert.equal(await estoque(p),0);
});
