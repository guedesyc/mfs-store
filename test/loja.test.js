import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const dados = fs.mkdtempSync(path.join(os.tmpdir(), 'mfs-teste-')); process.env.DATA_DIR = dados;
const { app } = await import('../server.js'), { gera } = await import('../src/publica.js'), { db } = await import('../src/banco.js'), { centavos } = await import('../src/formato.js');
const srv = app.listen(0, '127.0.0.1'); await new Promise((r) => srv.once('listening', r));
const { port } = srv.address(), B = `http://127.0.0.1:${port}`;
after(() => { srv.close(); fs.rmSync(dados, { recursive: true, force: true }); });

const senha = crypto.randomBytes(12).toString('hex'); let cookie = '';
const get = (u, h = {}) => fetch(B + u, { redirect: 'manual', headers: { cookie, ...h } });
const post = (u, d, h = {}) => fetch(B + u, { method: 'POST', redirect: 'manual', headers: { cookie, ...h }, body: d instanceof FormData ? d : new URLSearchParams(d) });
const csrf = async () => (await (await get('/admin')).text()).match(/name="csrf" value="([^"]+)"/)[1];
/** fetch não deixa trocar o Host; o http cru deixa. */
const cru = (u, headers, corpo) => new Promise((ok, no) => { const r = http.request({ port, host: '127.0.0.1', path: u, method: corpo ? 'POST' : 'GET', headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers } }, (x) => { x.resume(); ok(x.statusCode); }); r.on('error', no); r.end(corpo); });
const forma = (o) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) for (const x of [].concat(v)) x instanceof Blob ? f.append(k, x, 'foto.png') : f.append(k, x); return f; };

test('preço em formato brasileiro', () => {
  assert.equal(centavos('8.999,90'), 899990); assert.equal(centavos('R$ 8.999'), 899900); assert.equal(centavos('8999,9'), 899990); assert.equal(centavos(''), null);
  for (const x of ['8.99', 'abc', '-5', '1,234.50', '0']) assert.ok(Number.isNaN(centavos(x)), x);
});
test('a primeira senha só nasce no próprio computador', async () => {
  const corpo = `senha=${senha}&repete=${senha}`;
  assert.equal(await cru('/admin/primeiro-acesso', { host: 'loja.com.br' }, corpo), 403);
  assert.equal(await cru('/admin/primeiro-acesso', { host: 'localhost', 'x-forwarded-for': '200.1.1.1' }, corpo), 403);
  assert.equal((await post('/admin/primeiro-acesso', { senha, repete: senha }, { origin: 'https://site-ruim.com' })).status, 403);
  assert.equal((await post('/admin/primeiro-acesso', { senha: 'curta', repete: 'curta' })).status, 400);
  const r = await post('/admin/primeiro-acesso', { senha, repete: senha }); assert.equal(r.status, 303);
  const c = r.headers.get('set-cookie'); assert.match(c, /HttpOnly/); assert.match(c, /SameSite=Strict/);
  assert.equal((await post('/admin/primeiro-acesso', { senha: 'outra-senha-longa', repete: 'outra-senha-longa' })).status, 403);
  const a = db.prepare('SELECT * FROM admin').get(); assert.ok(!JSON.stringify(a).includes(senha)); assert.equal(a.hash.length, 128);
  cookie = c.split(';')[0];
});
test('sem entrar, nenhuma rota do painel funciona', async () => {
  const guarda = cookie; cookie = '';
  for (const u of ['/admin', '/admin/produtos/1', '/admin/produtos/novo', '/admin/produtos/1/excluir', '/admin/ajustes', '/admin/publicar', '/admin/midia/x.webp']) { const r = await get(u); assert.equal(r.status, 302, u); assert.equal(r.headers.get('location'), '/admin/entrar'); }
  const antes = db.prepare('SELECT COUNT(*) n FROM produtos').get().n;
  for (const u of ['/admin/produtos/novo', '/admin/produtos/1', '/admin/produtos/1/excluir', '/admin/produtos/1/visivel', '/admin/ajustes', '/admin/senha', '/admin/publicar', '/admin/sair']) assert.equal((await post(u, forma({ nome: 'x', categoria: 'y', fotos: new Blob(['x']) }))).status, 401, u);
  cookie = 'mfs_admin=' + 'a'.repeat(43); assert.equal((await post('/admin/produtos/1/excluir', {})).status, 401);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM produtos').get().n, antes); cookie = guarda;
});
test('com sessão, mas sem a chave da página, nada muda', async () => {
  assert.equal((await post('/admin/produtos/1/excluir', { csrf: 'errada' })).status, 403);
  assert.equal((await post('/admin/produtos/novo', forma({ nome: 'x', categoria: 'y' }))).status, 403);
  assert.equal((await post('/admin/ajustes', { csrf: await csrf(), loja: 'X' }, { origin: 'https://site-ruim.com' })).status, 403);
});
test('cria, edita, oculta e exclui um produto, e a loja acompanha', async () => {
  const c = await csrf(), png = new Blob([await sharp({ create: { width: 900, height: 700, channels: 3, background: '#884422' } }).withExif({ IFD0: { Copyright: 'segredo' } }).png().toBuffer()]);
  const base = { csrf: c, nome: 'Aparelho <b>Teste</b>', categoria: 'iPhone', preco: '5.000,00', promo: '4.500,00', cor_nome: ['Azul', 'Rosa'], cor_hex: ['#0000ff', 'javascript:1'], cap_nome: ['128 GB', '256 GB'], cap_preco: ['', '5.600,00'], spec_nome: 'Tela', spec_valor: '6 pol.', visivel: '1', disponibilidade: 'disponivel' };
  assert.equal((await post('/admin/produtos/novo', forma({ ...base, promo: '6.000,00' }))).status, 400);
  assert.equal((await post('/admin/produtos/novo', forma({ ...base, fotos: new Blob(['<svg onload=alert(1)>']) }))).status, 400);
  let r = await post('/admin/produtos/novo', forma({ ...base, fotos: [png, png] })); assert.equal(r.status, 303);
  const id = r.headers.get('location').match(/\d+/)[0], u = '/produto/aparelho-b-teste-b';
  let h = await (await get(u)).text(); assert.ok(h.includes('Aparelho &lt;b&gt;Teste')); assert.ok(!h.includes('<b>Teste')); assert.ok(!h.includes('javascript:1')); assert.ok(h.includes('R$ 4.500,00')); assert.ok(h.includes('R$ 5.600,00'));
  const m = db.prepare('SELECT * FROM midia WHERE produto = ? ORDER BY ordem').all(id); assert.equal(m.length, 2);
  const f = await get('/midia/' + m[0].arquivo); assert.equal(f.status, 200); assert.equal((await sharp(Buffer.from(await f.arrayBuffer())).metadata()).exif, undefined);
  r = await post(`/admin/produtos/${id}`, forma({ ...base, nome: 'Aparelho Novo', preco: '', promo: '', cap_preco: ['', ''], cor_nome: ['Marinho', 'Rosa'], midia_id: [m[1].id, m[0].id].map(String), midia_cor: ['Azul', ''], midia_legenda: ['capa', ''], midia_apaga: String(m[0].id) })); assert.equal(r.status, 303);
  h = await (await get(u)).text(); assert.ok(h.includes('Aparelho Novo')); assert.ok(h.includes('Consulte o preço'));
  const depois = db.prepare('SELECT * FROM midia WHERE produto = ?').all(id); assert.equal(depois.length, 1); assert.equal(depois[0].id, m[1].id);
  assert.ok(!fs.existsSync(path.join(dados, 'midia', m[0].arquivo)));
  await post(`/admin/produtos/${id}/visivel`, { csrf: c, visivel: '0' }); assert.equal((await get(u)).status, 404); assert.equal((await get('/midia/' + m[1].arquivo)).status, 404); assert.equal((await get('/admin/midia/' + m[1].arquivo)).status, 200);
  const site = path.join(dados, 'site'); await gera(site, 'https://exemplo.github.io/mfs-store');
  const ini = fs.readFileSync(path.join(site, 'index.html'), 'utf8'); assert.ok(!ini.includes('Aparelho Novo')); assert.ok(ini.includes('href="/mfs-store/produto/iphone-17/"'));
  const tudo = fs.readdirSync(site, { recursive: true }).map(String); assert.ok(!tudo.some((x) => /admin|painel|\.db|src/.test(x)), tudo.join()); assert.ok(!tudo.some((x) => x.includes(m[1].arquivo)));
  assert.equal((await post(`/admin/produtos/${id}/excluir`, { csrf: c })).status, 303); assert.equal((await get(`/admin/produtos/${id}`)).status, 404); assert.ok(!fs.existsSync(path.join(dados, 'midia', m[1].arquivo)));
});
test('troca o WhatsApp e o Instagram', async () => {
  const c = await csrf();
  assert.equal((await post('/admin/ajustes', { csrf: c, loja: 'MF Store', whatsapp: '123', instagram: '' })).status, 400);
  assert.equal((await post('/admin/ajustes', { csrf: c, loja: 'MF Store', whatsapp: '(71) 90000-0000', instagram: 'javascript:alert(1)' })).status, 400);
  await post('/admin/ajustes', { csrf: c, loja: 'MF Store', whatsapp: '(71) 90000-0000', instagram: 'https://www.instagram.com/outra/' });
  const h = await (await get('/produto/iphone-17')).text(); assert.ok(h.includes('wa.me/5571900000000?text=Ol%C3%A1%2C%20MF%20Store')); assert.ok(h.includes('@outra'));
});
test('cinco senhas erradas travam a entrada', async () => {
  cookie = ''; for (let i = 0; i < 5; i++) assert.equal((await post('/admin/entrar', { senha: 'errada-errada' })).status, 401);
  assert.equal((await post('/admin/entrar', { senha })).status, 429);
});
