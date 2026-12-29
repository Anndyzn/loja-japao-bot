import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import vm from 'node:vm';

const codigo = await readFile(new URL('../public/admin/app.js', import.meta.url), 'utf8');
const trecho = (inicio, fim) => codigo.slice(codigo.indexOf(inicio), codigo.indexOf(fim, codigo.indexOf(inicio)));
const { pesoEmGramas, lerDadosProduto } = vm.runInNewContext([
    trecho('const camposDimensoesProduto', 'const produtosTbody'),
    trecho('function pesoEmGramas(', 'function criarCelulaMedidasProduto('),
    trecho('function lerDadosProduto(', 'produtoForm.addEventListener('),
    '({ pesoEmGramas, lerDadosProduto })'
].join('\n'));

function formulario(pesoGramas) {
    const valores = { nome: 'Produto', pesoGramas, alturaCm: 5, larguraCm: 11, comprimentoCm: 18 };
    return { elements: new Proxy({}, {
        get(_, chave) {
            const valor = valores[chave] ?? '';
            return { value: String(valor), valueAsNumber: valor === '' ? NaN : Number(valor) };
        }
    }) };
}

test('admin preserva pesos em kg ao editar em gramas e mantém dimensões em cm', () => {
    for (const [kg, g] of [[0.001, 1], [0.060, 60], [0.250, 250], [1.001, 1001], [1000, 1000000]]) {
        assert.equal(pesoEmGramas(kg), g);
        const dados = lerDadosProduto(formulario(g));
        assert.equal(dados.pesoKg, kg);
        assert.deepEqual([dados.alturaCm, dados.larguraCm, dados.comprimentoCm], [5, 11, 18]);
    }
});

test('peso ausente aparece vazio e limpar o campo envia null', () => {
    assert.equal(pesoEmGramas(null), '');
    assert.equal(lerDadosProduto(formulario('')).pesoKg, null);
});
