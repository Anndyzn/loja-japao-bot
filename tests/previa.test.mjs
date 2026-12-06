import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import express from 'express';
import { exigirSenhaPrevia } from '../src/middlewares/previa.middleware.ts';

test('prévia protege páginas e API por HTTPS, com health disponível', async t => {
    const senha = 'senha-exclusiva-para-a-previa-isolada';
    const auth = 'Basic ' + Buffer.from('previa:' + senha).toString('base64');
    const app = express();
    app.set('trust proxy', 1);
    app.use(exigirSenhaPrevia(senha));
    app.get('/health', (_req, res) => res.sendStatus(200));
    app.get('/produtos', (req, res) => res.json({ autorizacao: req.get('Authorization') ?? null }));
    const servidor = app.listen(0, '127.0.0.1');
    t.after(() => new Promise(resolve => servidor.close(resolve)));
    await once(servidor, 'listening');
    const url = 'http://127.0.0.1:' + servidor.address().port;
    const https = { 'X-Forwarded-Proto': 'https' };

    assert.equal((await fetch(url + '/health')).status, 200);
    assert.equal((await fetch(url + '/produtos', { headers: { Authorization: auth } })).status, 403);
    for (const rota of ['/loja/', '/admin/', '/produtos', '/uploads/produtos/arquivo.png']) {
        const semSenha = await fetch(url + rota, { headers: https });
        assert.equal(semSenha.status, 401);
        assert.match(semSenha.headers.get('www-authenticate'), /^Basic /);
        assert.match(semSenha.headers.get('cache-control'), /no-store/);
    }
    const senhaErrada = await fetch(url + '/produtos', { headers: { ...https, Authorization: 'Basic eDph' } });
    assert.equal(senhaErrada.status, 401);

    const liberada = await fetch(url + '/produtos', { headers: { ...https, Authorization: auth } });
    assert.equal(liberada.status, 200);
    assert.deepEqual(await liberada.json(), { autorizacao: null });
});

test('prévia rejeita senha curta ao iniciar', () => {
    assert.throws(() => exigirSenhaPrevia('curta'), /LOJA_PREVIA_SENHA/);
});
