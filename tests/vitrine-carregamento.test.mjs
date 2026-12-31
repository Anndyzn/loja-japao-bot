import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import vm from 'node:vm';

const codigo = await readFile(new URL('../public/loja/app.js', import.meta.url), 'utf8');

test('vitrine só exige medidas para envio nacional por transportadora', () => {
    const trecho = codigo.slice(codigo.indexOf('function produtoEhInternacional('), codigo.indexOf('function sincronizarCarrinhoComProdutos('));
    const indisponivel = vm.runInNewContext(trecho + '\nentregaIndisponivel');
    const produto = { tipoEnvio: 'nacional', estoque: 1, medidasEnvioPendentes: ['pesoKg', 'alturaCm'] };
    assert.equal(indisponivel(produto), true);
    assert.equal(indisponivel({ ...produto, entregaLocal: true }), false);
    assert.equal(indisponivel({ ...produto, medidasEnvioPendentes: [] }), false);
    assert.equal(indisponivel({ ...produto, tipoEnvio: 'internacional_direto' }), false);
});

const funcoesDaGrade = codigo.slice(codigo.indexOf('function obterProdutosDaCategoria('), codigo.indexOf('async function carregarProdutos('));

function montarVitrine(colunas) {
    const estado = {
        produtos: Array.from({ length: 15 }, (_, indice) => ({ id: indice + 1, categoria: indice % 3 ? 'skincare' : 'maquiagem' })),
        produtosNaGrade: 0,
        produtoAberto: null,
        categoryFilter: { value: '' },
        catalogResults: { textContent: '' },
        loadMoreProducts: { classList: { toggle: (_, oculto) => { estado.botaoOculto = oculto; } } },
        catalogObserver: null,
        productsGrid: {
            cards: [],
            replaceChildren(...cards) { this.cards = cards; },
            append(...cards) { this.cards.push(...cards); }
        },
        getComputedStyle: () => ({ gridTemplateColumns: Array(colunas).fill('200px').join(' ') }),
        criarCardProduto: produto => ({ ...produto, querySelector: () => ({ focus: () => { estado.produtoEmFoco = produto.id; } }) })
    };
    return vm.runInNewContext(funcoesDaGrade + '\nthis', estado);
}

test('a vitrine acrescenta duas linhas sem recriar os cartões já exibidos', () => {
    const vitrine = montarVitrine(3);
    vitrine.renderizarProdutos(true);
    assert.equal(vitrine.productsGrid.cards.length, 6);
    assert.equal(vitrine.catalogResults.textContent, '6 de 15 produtos');
    const primeiroCard = vitrine.productsGrid.cards[0];

    vitrine.carregarMaisProdutos();
    assert.equal(vitrine.productsGrid.cards.length, 12);
    assert.equal(vitrine.productsGrid.cards[0], primeiroCard);

    vitrine.carregarMaisProdutos(true);
    assert.deepEqual(vitrine.productsGrid.cards.map(produto => produto.id), Array.from({ length: 15 }, (_, indice) => indice + 1));
    assert.equal(vitrine.produtoEmFoco, 13);
    assert.equal(vitrine.botaoOculto, true);
});

test('em duas colunas, a troca de categoria reinicia a grade com os produtos do filtro', () => {
    const vitrine = montarVitrine(2);
    vitrine.renderizarProdutos(true);
    assert.equal(vitrine.productsGrid.cards.length, 4);
    vitrine.carregarMaisProdutos();
    assert.equal(vitrine.productsGrid.cards.length, 8);

    vitrine.categoryFilter.value = 'maquiagem';
    vitrine.renderizarProdutos(true);
    assert.equal(vitrine.productsGrid.cards.length, 4);
    assert.equal(vitrine.catalogResults.textContent, '4 de 5 produtos');
    vitrine.carregarMaisProdutos();
    assert.deepEqual(vitrine.productsGrid.cards.map(produto => produto.id), [1, 4, 7, 10, 13]);
    assert.equal(vitrine.botaoOculto, true);
});
