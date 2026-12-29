import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, lstat, mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { parseEnv, promisify } from 'node:util';
import { createGunzip } from 'node:zlib';
import { assinatura, listarArquivos, verificarBackup } from './backup.mjs';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const executar = promisify(execFile);

export async function exportacaoRecente(downloads) {
    const candidatas = [];
    for (const item of await readdir(downloads, { withFileTypes: true })) {
        if (!item.isFile() || !/\.dir(?: \(\d+\))?\.tar\.gz$|\.dir\.tar \(\d+\)\.gz$/i.test(item.name)) continue;
        const arquivo = path.join(downloads, item.name);
        const info = await lstat(arquivo);
        candidatas.push({ arquivo, data: info.mtimeMs });
    }
    const recente = candidatas.sort((a, b) => b.data - a.data)[0];
    if (!recente) throw new Error('Baixe a exportação .dir.tar.gz do Render e aguarde o fim do download em ' + downloads);
    return recente;
}

async function conferirExportacao(arquivo) {
    // Confere o gzip até o final e lista o tar sem extrair dados de clientes.
    await pipeline(createReadStream(arquivo), createGunzip(), async function (chunks) {
        for await (const chunk of chunks) { /* Apenas validar o fluxo. */ }
    });
    const { stdout } = await executar('tar', ['-tzf', arquivo], { windowsHide: true });
    const nomes = stdout.split(/\r?\n/);
    if (!nomes.some(n => /(^|\/)hk_nippon_store_db\/toc\.dat$/.test(n)) ||
        !nomes.some(n => /(^|\/)hk_nippon_store_db\/\d+\.dat(?:\.gz)?$/.test(n))) {
        throw new Error('A exportação não contém o catálogo e os dados de hk_nippon_store_db. Confira o download.');
    }
}

export function validarSSH(endereco) {
    if (!/^srv-[a-z0-9]+@ssh\.[a-z0-9-]+\.render\.com$/.test(endereco)) {
        throw new Error('Use somente o endereço srv-...@ssh.regiao.render.com de Connect → SSH.');
    }
}

async function copiarUploads(endereco, pasta) {
    // O próprio OpenSSH pede a frase secreta no terminal.
    const proc = spawn('scp', ['-s', '-r', '-o', 'ConnectTimeout=20', endereco + ':/var/data/uploads', '.'],
        { cwd: pasta, stdio: 'inherit' });
    await new Promise((resolve, reject) => {
        proc.once('error', reject);
        proc.once('close', code => code === 0 ? resolve() : reject(new Error('Falha no download das fotos. Confira a chave SSH e o endereço do serviço.')));
    });
}

export async function backupRender({ downloads, backups, endereco, baixar = copiarUploads }) {
    validarSSH(endereco);
    const { arquivo, data } = await exportacaoRecente(downloads);
    console.log('Exportação selecionada:', path.basename(arquivo), 'modificada em', new Date(data).toLocaleString('pt-BR'));
    if (Date.now() - data > 86400000) console.warn('Atenção: o download tem mais de 24 horas. Gere uma exportação atual antes de um deploy.');
    await conferirExportacao(arquivo);
    const original = await assinatura(arquivo);
    await mkdir(backups, { recursive: true });
    const nome = 'render-' + new Date().toISOString().replaceAll(':', '-') + '-' + randomUUID().slice(0, 8);
    const destino = path.join(backups, nome);
    const pasta = destino + '.incompleto';
    await mkdir(pasta, { mode: 0o700 });
    console.log('Pasta temporária até concluir a verificação:', pasta);
    const banco = 'banco.dir.tar.gz';
    await copyFile(arquivo, path.join(pasta, banco));
    if ((await assinatura(path.join(pasta, banco))).sha256 !== original.sha256) throw new Error('A cópia do banco diverge do original.');
    console.log('Banco conferido. Baixando uploads do Render...');
    await baixar(endereco, pasta);
    const imagens = await listarArquivos(path.join(pasta, 'uploads'));
    if (!imagens.length) throw new Error('Nenhuma foto recebida. Confira o disco do Render.');
    const arquivos = [{ caminho: banco, ...original }];
    for (const imagem of imagens) {
        const caminho = 'uploads/' + imagem;
        arquivos.push({ caminho, ...await assinatura(path.join(pasta, caminho)) });
    }
    const manifesto = { formato: 2, criadoEm: new Date().toISOString(), exportacao: path.basename(arquivo),
        quantidadeUploads: imagens.length, arquivos };
    await writeFile(path.join(pasta, 'manifesto.json'), JSON.stringify(manifesto, null, 2) + '\n', { flag: 'wx' });
    await verificarBackup(pasta);
    await rename(pasta, destino);
    console.log('Backup concluído com ' + imagens.length + ' arquivo(s) de uploads:', destino);
    return destino;
}

async function iniciar() {
    let local = {};
    try { local = parseEnv(await readFile(path.join(raiz, '.env'), 'utf8')); }
    catch (erro) { if (erro.code !== 'ENOENT') throw erro; }
    let endereco = process.env.RENDER_SSH || local.RENDER_SSH;
    if (!endereco) {
        if (!process.stdin.isTTY) throw new Error('Configure RENDER_SSH no .env local.');
        const terminal = createInterface({ input: process.stdin, output: process.stdout });
        try { endereco = (await terminal.question('Endereço SSH do Render (usuario@servidor): ')).trim(); }
        finally { terminal.close(); }
    }
    const downloads = process.env.RENDER_DOWNLOADS || local.RENDER_DOWNLOADS || path.join(homedir(), 'Downloads');
    await backupRender({ downloads, backups: path.join(raiz, 'backups'), endereco });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    iniciar().catch(erro => {
        console.error('Backup do Render não concluído:', erro.message);
        process.exitCode = 1;
    });
}
