import assert from 'node:assert/strict';
import { test } from 'node:test';
import { distanciaLocal, taxaLocal } from '../src/services/entrega-local.ts';

test('Guarulhos mantém as três faixas sem depender da API externa', async t => {
    const consultas = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 429 }));
    const taxa = async cep => taxaLocal(await distanciaLocal(null, '07134120', cep));
    assert.equal(await taxa('07134120'), 10);
    assert.equal(await taxa('07115000'), 20);
    assert.equal(await taxa('07013121'), 30);
    assert.equal(consultas.mock.callCount(), 0);
    assert.equal(await taxa('01001000'), null);
    assert.equal(consultas.mock.callCount(), 1);
});

test('CEP de origem, três faixas e pontos repetidos ou incompletos', async t => {
    const origem = '07000001';
    const respostas = {
        [origem]: { lat: '-23', lng: '-46' },
        '07000002': { lat: '-23', lng: '-46' },
        '07000003': { lat: '-23.03', lng: '-46' },
        '07000004': { lat: '-23.07', lng: '-46' },
        '07000005': { lat: '-23.12', lng: '-46' },
        '07000006': { lat: '-23.01', lng: '-46', address: '' },
        '07000007': { lat: '-23.01', lng: '-46', cep: '00000000' },
        '07000008': { lat: null, lng: '-46' }
    };
    const consultas = t.mock.method(globalThis, 'fetch', async url => {
        const cep = url.split('/').pop();
        return Response.json({ cep, address: 'Rua teste', ...respostas[cep] });
    });
    const distancia = destino => distanciaLocal(null, origem, destino);
    assert.equal(taxaLocal(await distancia(origem)), 10);
    assert.equal(consultas.mock.callCount(), 0);
    assert.equal(taxaLocal(await distancia('07000003')), 20);
    assert.equal(consultas.mock.calls[0].arguments[0], 'https://cep.awesomeapi.com.br/json/' + origem);
    assert.equal(taxaLocal(await distancia('07000004')), 30);
    assert.equal(taxaLocal(await distancia('07000005')), null);
    for (const cep of ['07000002','07000006','07000007','07000008']) {
        assert.equal(await distancia(cep), null);
    }
});
