import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { db } from './banco.js';

const scrypt = promisify(crypto.scrypt), CUSTO = { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
const DIAS = 7, sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
export const SENHA_MIN = 10;

export const temAdmin = () => !!db.prepare('SELECT 1 FROM admin').get();
export async function defineSenha(senha, { primeira = false } = {}) {
  const sal = crypto.randomBytes(16), hash = await scrypt(senha.normalize('NFKC'), sal, 64, CUSTO);
  const sql = primeira ? 'INSERT OR IGNORE INTO admin VALUES (1, ?, ?)' : 'INSERT OR REPLACE INTO admin VALUES (1, ?, ?)';
  const ok = db.prepare(sql).run(sal.toString('hex'), hash.toString('hex')).changes > 0;
  if (ok) db.exec('DELETE FROM sessoes');
  return ok;
}
export async function confereSenha(senha) {
  const a = db.prepare('SELECT sal, hash FROM admin').get(); if (!a) return false;
  return crypto.timingSafeEqual(await scrypt(String(senha).normalize('NFKC'), Buffer.from(a.sal, 'hex'), 64, CUSTO), Buffer.from(a.hash, 'hex'));
}

// Limite de tentativas: 5 erros seguram a entrada por 15 minutos.
const erros = new Map();
export const bloqueado = (ip) => { const e = erros.get(ip); if (e && e.ate < Date.now()) { erros.delete(ip); return false; } return !!e && e.n >= 5; };
export const errou = (ip) => { if (erros.size > 5000) erros.clear(); erros.set(ip, { n: (erros.get(ip)?.n || 0) + 1, ate: Date.now() + 15 * 60e3 }); };
export const acertou = (ip) => erros.delete(ip);

const COOKIE = 'mfs_admin', seguro = process.env.HTTPS === '1';
export function abreSessao(res) {
  db.prepare('DELETE FROM sessoes WHERE expira < ?').run(Date.now());
  const token = crypto.randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessoes VALUES (?, ?, ?)').run(sha(token), crypto.randomBytes(24).toString('base64url'), Date.now() + DIAS * 864e5);
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'strict', secure: seguro, path: '/admin', maxAge: DIAS * 864e5 });
}
const tokenDe = (req) => (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
export function sessao(req) {
  const t = tokenDe(req); if (!t) return null;
  const s = db.prepare('SELECT * FROM sessoes WHERE token = ?').get(sha(t));
  return s && s.expira > Date.now() ? s : null;
}
export function fechaSessao(req, res) {
  const t = tokenDe(req); if (t) db.prepare('DELETE FROM sessoes WHERE token = ?').run(sha(t));
  res.clearCookie(COOKIE, { path: '/admin' });
}
export const csrfOk = (s, v) => typeof v === 'string' && crypto.timingSafeEqual(Buffer.from(sha(v)), Buffer.from(sha(s.csrf)));

/** Só o próprio computador: conexão local, endereço local e nenhum intermediário no caminho. */
export function ehLocal(req) {
  const ip = req.socket.remoteAddress || '', host = (req.headers.host || '').replace(/:\d+$/, '').toLowerCase();
  const intermediario = ['x-forwarded-for', 'x-forwarded-host', 'x-real-ip', 'forwarded', 'via', 'cf-connecting-ip'].some((h) => req.headers[h]);
  return /^(127\.|::1$|::ffff:127\.)/.test(ip) && ['localhost', '127.0.0.1', '[::1]'].includes(host) && !intermediario;
}
/** Formulário vindo de outro site é recusado antes de ser lido. */
export function mesmaOrigem(req) {
  const sfs = req.headers['sec-fetch-site']; if (sfs && sfs !== 'same-origin') return false;
  const o = req.headers.origin; if (!o) return true;
  try { return new URL(o).host === req.headers.host; } catch { return false; }
}
