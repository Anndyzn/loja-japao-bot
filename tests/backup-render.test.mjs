import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, utimes, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { backupRender, exportacaoRecente, validarSSH } from '../scripts/backup-render.mjs';
import { verificarBackup } from '../scripts/backup.mjs';

async function preparar(t, banco = 'hk_nippon_store_db') {
    const downloads = await mkdtemp(path.join(tmpdir(), 'hk-render-'));
    t.after(async () => {
        if (path.dirname(downloads) !== path.resolve(tmpdir()) || !path.basename(downloads).startsWith('hk-render-')) throw Error();
        await rm(downloads, { recursive: true, force: true });
    });
    await mkdir(path.join(downloads, banco));
    for (const nome of ['toc.dat', '12.dat']) await writeFile(path.join(downloads, banco, nome), 'dados');
    execFileSync('tar', ['-czf', 'loja.dir.tar.gz', banco], { cwd: downloads });
    return { downloads, backups: path.join(downloads, 'backups'), endereco: 'srv-teste@ssh.virginia.render.com',
        baixar: async (_, pasta) => {
            await mkdir(path.join(pasta, 'uploads', 'produtos'), { recursive: true });
            await writeFile(path.join(pasta, 'uploads', 'produtos', 'foto.jpg'), 'foto');
        }
    };
}

test('escolhe a exportação mais recente e ignora download em andamento', async t => {
    const { downloads } = await preparar(t);
    const antigo = path.join(downloads, 'antigo.dir.tar.gz');
    await writeFile(antigo, 'antigo');
    await utimes(antigo, 1, 1);
    await writeFile(path.join(downloads, 'novo.dir.tar.gz.crdownload'), 'parcial');
    assert.equal(path.basename((await exportacaoRecente(downloads)).arquivo), 'loja.dir.tar.gz');
});

test('preserva original e backups anteriores e detecta alterações', async t => {
    const opcoes = await preparar(t);
    const primeiro = await backupRender(opcoes);
    const segundo = await backupRender(opcoes);
    assert.notEqual(primeiro, segundo);
    assert.equal((await verificarBackup(primeiro)).quantidadeUploads, 1);
    assert.deepEqual(await readFile(path.join(opcoes.downloads, 'loja.dir.tar.gz')), await readFile(path.join(segundo, 'banco.dir.tar.gz')));
    await writeFile(path.join(segundo, 'banco.dir.tar.gz'), 'alterado');
    await assert.rejects(verificarBackup(segundo), /corrompido/);
});

test('falha SSH mantém a cópia do banco identificada como incompleta', async t => {
    const opcoes = await preparar(t);
    opcoes.baixar = async () => { throw Error('falha SSH'); };
    await assert.rejects(backupRender(opcoes), /falha SSH/);
    const [pasta] = await readdir(opcoes.backups);
    assert.ok(pasta.endsWith('.incompleto'));
    assert.deepEqual(await readdir(path.join(opcoes.backups, pasta)), ['banco.dir.tar.gz']);
});

test('recusa outra base e gzip truncado antes de iniciar SSH', async t => {
    const opcoes = await preparar(t, 'outro_banco');
    opcoes.baixar = () => assert.fail('SSH inesperado');
    await assert.rejects(backupRender(opcoes), /hk_nippon_store_db/);
    await writeFile(path.join(opcoes.downloads, 'loja.dir.tar.gz'), Buffer.from([31,139]));
    await assert.rejects(backupRender(opcoes), {code:'Z_BUF_ERROR'});
});

test('rejeita opções e servidores fora do Render', () => {
    for (const valor of ['-oProxyCommand=algo', 'srv-test@ssh.virginia.render.com.exemplo', 'ssh srv-t@ssh.virginia.render.com']) {
        assert.throws(() => validarSSH(valor));
    }
});
