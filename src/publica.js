// Gera a loja em páginas prontas (sem painel, sem banco, sem senha) e envia para o GitHub Pages.
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { RAIZ, MIDIA } from './banco.js';
import { contexto, paginaInicial, paginaProduto, paginaNaoAchada } from './loja.js';

const roda = promisify(execFile);
export const config = JSON.parse(await fs.readFile(path.join(RAIZ, 'config.json'), 'utf8'));
const DA_LOJA = ['css/loja.css', 'js/loja.js', 'js/whatsapp.js', 'fonts', 'hero', 'icone.svg'];

export async function gera(destino, site = config.site) {
  const ctx = contexto({ base: new URL(site).pathname.replace(/\/$/, ''), site }), tmp = destino + '.novo';
  await fs.rm(tmp, { recursive: true, force: true });
  const grava = async (f, s) => { const c = path.join(tmp, f); await fs.mkdir(path.dirname(c), { recursive: true }); await fs.writeFile(c, String(s)); };
  await grava('index.html', paginaInicial(ctx)); await grava('404.html', paginaNaoAchada(ctx)); await grava('.nojekyll', '');
  for (const p of ctx.produtos) await grava(`produto/${p.slug}/index.html`, paginaProduto(ctx, p));
  for (const f of DA_LOJA) if (existsSync(path.join(RAIZ, 'public', f))) await fs.cp(path.join(RAIZ, 'public', f), path.join(tmp, f), { recursive: true });
  await fs.mkdir(path.join(tmp, 'midia'), { recursive: true });
  for (const m of ctx.produtos.flatMap((p) => p.midia)) for (const f of new Set([m.arquivo, m.mini])) await fs.copyFile(path.join(MIDIA, f), path.join(tmp, 'midia', f));
  await fs.rm(destino, { recursive: true, force: true }); await fs.rename(tmp, destino);
  return ctx.produtos.length;
}

export const pasta = path.join(RAIZ, config.github.pasta);
export const ligado = () => existsSync(path.join(RAIZ, '.git')) && config.github.ligado === true;

/** Usa a conta do GitHub já conectada neste computador; nenhuma chave é guardada no projeto. */
export async function publica() {
  const { conta, repositorio, ramo, pasta: dir } = config.github;
  await gera(pasta);
  const { stdout } = await roda('gh', ['auth', 'token', '--user', conta]);
  const env = { ...process.env, GH_TOKEN: stdout.trim(), GIT_TERMINAL_PROMPT: '0' }, git = (...a) => roda('git', a, { cwd: RAIZ, env, timeout: 180000 });
  await git('add', '-A', '--', dir);
  const mudou = await git('diff', '--cached', '--quiet', '--', dir).then(() => false, () => true);
  if (mudou) await git('commit', '-m', 'Atualiza a vitrine', '--', dir);
  await git('-c', 'credential.helper=', '-c', 'credential.helper=!gh auth git-credential', 'push', `https://github.com/${repositorio}.git`, `HEAD:${ramo}`);
  return mudou;
}
