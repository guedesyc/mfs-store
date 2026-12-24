import express from 'express';
import multer from 'multer';
import path from 'node:path';
import { RAIZ, MIDIA, ajustes, ajusta, listaProdutos, produtoPorSlug, produtoPorId, midiaPorArquivo, salvaProduto, poeMidia, apagaArquivos, excluiProduto, transacao, db, DISPONIBILIDADE, CONDICAO } from './src/banco.js';
import { centavos, soDigitos } from './src/formato.js';
import * as S from './src/seguranca.js';
import * as T from './src/painel.js';
import { contexto, paginaInicial, paginaProduto, paginaNaoAchada } from './src/loja.js';
import { guardaFoto, ErroDeFoto } from './src/midia.js';
import { semeia } from './src/semente.js';
import * as P from './src/publica.js';

await semeia();
export const app = express();
app.disable('x-powered-by');
app.set('trust proxy', process.env.PROXY === '1' ? 1 : false);
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Cross-Origin-Opener-Policy': 'same-origin',
    'Content-Security-Policy': "default-src 'none'; img-src 'self' data: blob:; media-src 'self'; style-src 'self'; script-src 'self'; font-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" });
  next();
});
app.use(express.static(path.join(RAIZ, 'public'), { index: false, maxAge: 0 }));

// ---------- Loja ----------
app.get('/', (req, res) => res.send(String(paginaInicial(contexto()))));
app.get('/produto/:slug', (req, res, next) => { const p = produtoPorSlug(req.params.slug); p ? res.send(String(paginaProduto(contexto(), p))) : next(); });
const enviaMidia = (res, f) => res.set('Cache-Control', 'private, max-age=86400').sendFile(path.basename(f), { root: MIDIA });
app.get('/midia/:f', (req, res, next) => { const m = midiaPorArquivo(req.params.f); m?.visivel ? enviaMidia(res, req.params.f) : next(); });

// ---------- Painel ----------
const adm = express.Router();
adm.use((req, res, next) => { res.set('Cache-Control', 'no-store'); if (req.method !== 'GET' && !S.mesmaOrigem(req)) return res.status(403).send('Pedido recusado.'); next(); });
const campos = express.urlencoded({ extended: false, limit: '64kb' });
const senhaNova = (b) => { const s = String(b?.senha ?? ''); return s.length < S.SENHA_MIN ? `A senha precisa ter pelo menos ${S.SENHA_MIN} caracteres.` : s.length > 200 ? 'Senha longa demais.' : s !== b.repete ? 'As duas senhas não estão iguais.' : null; };

adm.get('/primeiro-acesso', (req, res) => S.temAdmin() ? res.redirect('/admin/entrar') : S.ehLocal(req) ? res.send(String(T.telaPrimeira())) : res.status(403).send(String(T.telaBloqueada())));
adm.post('/primeiro-acesso', campos, async (req, res) => {
  if (!S.ehLocal(req) || S.temAdmin()) return res.status(403).send(String(T.telaBloqueada()));
  const erro = senhaNova(req.body); if (erro) return res.status(400).send(String(T.telaPrimeira({ erro })));
  if (!await S.defineSenha(req.body.senha, { primeira: true })) return res.status(403).send(String(T.telaBloqueada()));
  S.abreSessao(res); res.redirect(303, '/admin');
});
adm.get('/entrar', (req, res) => !S.temAdmin() ? res.redirect('/admin/primeiro-acesso') : S.sessao(req) ? res.redirect('/admin') : res.send(String(T.telaEntrar())));
adm.post('/entrar', campos, async (req, res) => {
  if (S.bloqueado(req.ip)) return res.status(429).send(String(T.telaEntrar({ erro: 'Muitas tentativas. Espere 15 minutos e tente de novo.' })));
  S.errou(req.ip); // conta antes de conferir, para tentativas simultâneas não passarem do limite
  if (!await S.confereSenha(String(req.body?.senha ?? '').slice(0, 200))) return res.status(401).send(String(T.telaEntrar({ erro: 'Senha incorreta.' })));
  S.acertou(req.ip); S.abreSessao(res); res.redirect(303, '/admin');
});

// Daqui para baixo, só com sessão. Nada do corpo do pedido (nem foto) é lido antes desta porta.
adm.use((req, res, next) => {
  req.s = S.sessao(req); if (req.s) return next();
  if (req.method === 'GET') return res.redirect(S.temAdmin() ? '/admin/entrar' : '/admin/primeiro-acesso');
  res.status(401).send('Entre no painel primeiro.');
});
const confere = (req, res, next) => S.csrfOk(req.s, req.body?.csrf) ? next() : res.status(403).send(String(T.telaErro({ csrf: req.s.csrf, titulo: 'Página antiga', texto: 'Esta página ficou aberta tempo demais. Volte e tente de novo.' })));
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024, files: 12, fields: 600, fieldSize: 64 * 1024 } }).array('fotos', 12);
const recebe = (req, res, next) => upload(req, res, (e) => { if (!e) return next(); req.erroUpload = e.code === 'LIMIT_FILE_SIZE' ? 'Uma das fotos passa de 20 MB.' : e.code === 'LIMIT_UNEXPECTED_FILE' || e.code === 'LIMIT_FILE_COUNT' ? 'Envie no máximo 12 fotos por vez.' : 'Não consegui receber as fotos.'; res.status(400).send(String(T.telaErro({ csrf: req.s.csrf, titulo: 'Foto não enviada', texto: req.erroUpload + ' Nada foi alterado. Volte e tente de novo.' }))); });
const OK = { salvo: 'Alterações salvas. Já aparecem na loja.', criado: 'Produto criado.', excluido: 'Produto excluído.', oculto: 'Produto oculto.', mostrado: 'Produto visível na loja.', senha: 'Senha trocada.', publicado: 'Enviado. O site atualiza em um ou dois minutos.', igual: 'O site já estava atualizado.' };
const ok = (req) => Object.hasOwn(OK, req.query.ok) ? OK[req.query.ok] : undefined;

adm.get('/', (req, res) => res.send(String(T.telaProdutos({ csrf: req.s.csrf, ok: ok(req), produtos: listaProdutos({ todos: true }) }))));
adm.post('/sair', campos, confere, (req, res) => { S.fechaSessao(req, res); res.redirect(303, '/admin/entrar'); });
adm.get('/midia/:f', (req, res, next) => midiaPorArquivo(req.params.f) ? enviaMidia(res, req.params.f) : next());

const lista = (v) => v == null ? [] : [].concat(v).map((x) => String(x).trim());
const texto = (v, max) => String(Array.isArray(v) ? v[0] : v ?? '').trim().replace(/\r\n/g, '\n').slice(0, max);
function lerProduto(b) {
  const erros = [], p = { nome: texto(b.nome, 120), categoria: texto(b.categoria, 40), chamada: texto(b.chamada, 160), descricao: texto(b.descricao, 6000) };
  if (!p.nome) erros.push('Escreva o nome do produto.'); if (!p.categoria) erros.push('Escreva a categoria.');
  p.condicao = Object.hasOwn(CONDICAO, b.condicao ?? '') ? b.condicao ?? '' : ''; p.disponibilidade = Object.hasOwn(DISPONIBILIDADE, b.disponibilidade ?? '') ? b.disponibilidade : 'consulte';
  p.destaque = b.destaque === '1'; p.visivel = b.visivel === '1';
  p.preco = centavos(b.preco); p.promo = centavos(b.promo); p.precoTxt = texto(b.preco, 20); p.promoTxt = texto(b.promo, 20);
  if (Number.isNaN(p.preco) || Number.isNaN(p.promo)) erros.push('Preço inválido. Use o formato 8.999,90.');
  else if (p.promo != null && (p.preco == null || p.promo >= p.preco)) erros.push('O preço promocional precisa ser menor que o preço.');
  const unicos = (l) => new Set(l.map((x) => x.nome.toLowerCase())).size === l.length;
  const hex = lista(b.cor_hex); p.cores = lista(b.cor_nome).map((nome, i) => ({ nome: nome.slice(0, 40), hex: /^#[0-9a-f]{6}$/i.test(hex[i]) ? hex[i] : '#888888' })).filter((c) => c.nome).slice(0, 20);
  const cp = lista(b.cap_preco); p.capacidades = lista(b.cap_nome).map((nome, i) => ({ nome: nome.slice(0, 40), preco: centavos(cp[i]) })).filter((c) => c.nome).slice(0, 20);
  if (p.capacidades.some((c) => Number.isNaN(c.preco))) { erros.push('Preço inválido em uma das capacidades. Use o formato 8.999,90.'); p.capacidades.forEach((c) => { if (Number.isNaN(c.preco)) c.preco = null; }); }
  if (!unicos(p.cores)) erros.push('Há duas cores com o mesmo nome.'); if (!unicos(p.capacidades)) erros.push('Há duas capacidades com o mesmo nome.');
  const sv = lista(b.spec_valor); p.specs = lista(b.spec_nome).map((nome, i) => ({ nome: nome.slice(0, 60), valor: (sv[i] || '').slice(0, 300) })).filter((s) => s.nome && s.valor).slice(0, 60);
  return { p, erros };
}
const categorias = () => [...new Set(['iPhone', 'Mac', ...listaProdutos({ todos: true }).map((p) => p.categoria)])];

adm.get('/produtos/novo', (req, res) => res.send(String(T.telaProduto({ csrf: req.s.csrf, p: {}, categorias: categorias() }))));
const busca = (req, res, next) => { req.p = produtoPorId(req.params.id); req.p ? next() : res.status(404).send(String(T.telaErro({ csrf: req.s.csrf, titulo: 'Produto não encontrado', texto: 'Ele pode já ter sido excluído.' }))); };
adm.get('/produtos/:id', busca, (req, res) => res.send(String(T.telaProduto({ csrf: req.s.csrf, ok: ok(req), p: req.p, categorias: categorias() }))));

async function salva(req, res) {
  const { p, erros } = lerProduto(req.body), atual = req.p, novas = [];
  if (!erros.length) for (const f of req.files || []) {
    try { novas.push(await guardaFoto(f.buffer, Buffer.from(f.originalname, 'latin1').toString('utf8').slice(0, 80))); }
    catch (e) { if (!(e instanceof ErroDeFoto)) { apagaArquivos(novas); throw e; } erros.push(e.message); }
  }
  if (erros.length) { apagaArquivos(novas); return res.status(400).send(String(T.telaProduto({ csrf: req.s.csrf, erro: [...erros, ...(req.files?.length ? ['Nada foi salvo. Escolha as fotos de novo depois de corrigir.'] : [])], p: { ...atual, ...p }, categorias: categorias() }))); }
  const b = req.body, ids = lista(b.midia_id).map(Number), mc = lista(b.midia_cor), ml = lista(b.midia_legenda), apaga = new Set(lista(b.midia_apaga).map(Number)), foram = [];
  const corDa = (nome) => { // cor renomeada na mesma posição continua ligada à foto
    if (p.cores.some((c) => c.nome === nome)) return nome;
    const i = atual?.cores.length === p.cores.length ? atual.cores.findIndex((c) => c.nome === nome) : -1; return i >= 0 ? p.cores[i].nome : '';
  };
  let id;
  try {
    id = transacao(() => {
      const id = salvaProduto(p, atual?.id);
      ids.forEach((m, i) => {
        const x = atual?.midia.find((y) => y.id === m); if (!x) return;
        if (apaga.has(m)) { foram.push(x); db.prepare('DELETE FROM midia WHERE id = ?').run(m); }
        else db.prepare('UPDATE midia SET ordem = ?, cor = ?, legenda = ? WHERE id = ?').run(i, corDa(mc[i]), (ml[i] || '').slice(0, 160), m);
      });
      novas.forEach((m) => poeMidia(id, m)); return id;
    });
  } catch (e) { apagaArquivos(novas); throw e; }
  apagaArquivos(foram); res.redirect(303, `/admin/produtos/${id}?ok=${atual ? 'salvo' : 'criado'}`);
}
adm.post('/produtos/novo', recebe, confere, salva);
adm.post('/produtos/:id', busca, recebe, confere, salva);
adm.post('/produtos/:id/visivel', busca, campos, confere, (req, res) => { const v = req.body.visivel === '1'; db.prepare('UPDATE produtos SET visivel = ? WHERE id = ?').run(Number(v), req.p.id); res.redirect(303, `/admin?ok=${v ? 'mostrado' : 'oculto'}`); });
adm.get('/produtos/:id/excluir', busca, (req, res) => res.send(String(T.telaExcluir({ csrf: req.s.csrf, p: req.p }))));
adm.post('/produtos/:id/excluir', busca, campos, confere, (req, res) => { excluiProduto(req.p); res.redirect(303, '/admin?ok=excluido'); });

adm.get('/ajustes', (req, res) => res.send(String(T.telaAjustes({ csrf: req.s.csrf, ok: ok(req), a: ajustes() }))));
adm.post('/ajustes', campos, confere, (req, res) => {
  const a = { loja: texto(req.body.loja, 40), whatsapp: soDigitos(req.body.whatsapp), instagram: texto(req.body.instagram, 200) }, erro = [];
  if (a.whatsapp.length === 10 || a.whatsapp.length === 11) a.whatsapp = '55' + a.whatsapp;
  if (!a.loja) erro.push('Escreva o nome da loja.'); if (a.whatsapp.length < 12 || a.whatsapp.length > 15) erro.push('Confira o WhatsApp: use o DDD e o número, como (71) 90000-0000.');
  if (a.instagram && !/^https:\/\/(www\.)?instagram\.com\/[\w.]+\/?$/.test(a.instagram)) erro.push('O link do Instagram precisa ser como https://www.instagram.com/sua_loja/');
  if (erro.length) return res.status(400).send(String(T.telaAjustes({ csrf: req.s.csrf, erro, a })));
  for (const [k, v] of Object.entries(a)) ajusta(k, v); res.redirect(303, '/admin/ajustes?ok=salvo');
});
adm.post('/senha', campos, confere, async (req, res) => {
  let erro = senhaNova(req.body);
  if (S.bloqueado(req.ip)) erro = 'Muitas tentativas. Espere 15 minutos.';
  else if (!erro) { S.errou(req.ip); if (!await S.confereSenha(String(req.body.atual ?? '').slice(0, 200))) erro = 'A senha atual está incorreta.'; else S.acertou(req.ip); }
  if (erro) return res.status(400).send(String(T.telaAjustes({ csrf: req.s.csrf, erro, a: ajustes() })));
  await S.defineSenha(req.body.senha); S.abreSessao(res); res.redirect(303, '/admin/ajustes?ok=senha');
});

const telaPub = (req, o = {}) => String(T.telaPublicar({ csrf: req.s.csrf, ligado: P.ligado(), site: P.config.site, ultima: ajustes().ultimo_envio, visiveis: listaProdutos().length, ...o }));
let enviando = false;
adm.get('/publicar', (req, res) => res.send(telaPub(req, { ok: ok(req) })));
adm.post('/publicar', campos, confere, async (req, res) => {
  if (!P.ligado() || enviando) return res.status(409).send(telaPub(req, { erro: enviando ? 'Já há um envio em andamento.' : 'O endereço público ainda não foi ligado.' }));
  enviando = true;
  try { const mudou = await P.publica(); ajusta('ultimo_envio', new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })); res.redirect(303, `/admin/publicar?ok=${mudou ? 'publicado' : 'igual'}`); }
  catch (e) { console.error('Falha ao publicar:', e.stderr || e.message); res.status(502).send(telaPub(req, { erro: 'O envio falhou. Confira a internet e a conta do GitHub neste computador e tente de novo.' })); }
  finally { enviando = false; }
});
adm.use((req, res) => res.status(404).send(String(T.telaErro({ csrf: req.s.csrf, titulo: 'Página não encontrada', texto: 'Esse endereço não existe no painel.' }))));
app.use('/admin', adm);

app.use((req, res) => res.status(404).send(String(paginaNaoAchada(contexto()))));
app.use((e, req, res, next) => { console.error(e); if (res.headersSent) return next(e); res.status(e.status >= 400 && e.status < 500 ? e.status : 500).send('Algo deu errado. Volte e tente de novo.'); });

if (process.argv[1] === import.meta.filename) {
  const porta = Number(process.env.PORT) || 4180, host = process.env.HOST || '127.0.0.1';
  app.listen(porta, host, (e) => { if (e) { console.error(e.code === 'EADDRINUSE' ? 'A loja já está aberta neste computador.' : e.message); process.exit(1); } console.log(`Loja:   http://localhost:${porta}\nPainel: http://localhost:${porta}/admin`); });
}
