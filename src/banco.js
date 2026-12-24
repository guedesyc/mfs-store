import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { slug as fazSlug } from './formato.js';

export const RAIZ = path.resolve(import.meta.dirname, '..');
export const DADOS = path.resolve(process.env.DATA_DIR || path.join(RAIZ, 'data'));
export const MIDIA = path.join(DADOS, 'midia');
fs.mkdirSync(MIDIA, { recursive: true, mode: 0o700 });

export const db = new DatabaseSync(path.join(DADOS, 'loja.db'));
db.exec(`
PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;
CREATE TABLE IF NOT EXISTS produtos (
  id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, nome TEXT NOT NULL, categoria TEXT NOT NULL,
  chamada TEXT NOT NULL DEFAULT '', descricao TEXT NOT NULL DEFAULT '', condicao TEXT NOT NULL DEFAULT '',
  preco INTEGER, promo INTEGER, cores TEXT NOT NULL DEFAULT '[]', capacidades TEXT NOT NULL DEFAULT '[]', specs TEXT NOT NULL DEFAULT '[]',
  disponibilidade TEXT NOT NULL DEFAULT 'consulte', destaque INTEGER NOT NULL DEFAULT 0, visivel INTEGER NOT NULL DEFAULT 1,
  criado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS midia (
  id INTEGER PRIMARY KEY, produto INTEGER NOT NULL REFERENCES produtos(id) ON DELETE CASCADE, tipo TEXT NOT NULL DEFAULT 'foto',
  arquivo TEXT NOT NULL, mini TEXT NOT NULL, l INTEGER NOT NULL, a INTEGER NOT NULL, recorte INTEGER NOT NULL DEFAULT 0,
  cor TEXT NOT NULL DEFAULT '', legenda TEXT NOT NULL DEFAULT '', ordem INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS midia_produto ON midia(produto, ordem);
CREATE TABLE IF NOT EXISTS ajustes (chave TEXT PRIMARY KEY, valor TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS admin (id INTEGER PRIMARY KEY CHECK (id = 1), sal TEXT NOT NULL, hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessoes (token TEXT PRIMARY KEY, csrf TEXT NOT NULL, expira INTEGER NOT NULL);
`);

export function transacao(f) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}

const PADRAO = { loja: 'MFS Store', whatsapp: '5571986325586', instagram: 'https://www.instagram.com/mfstore_ba/' };
export function ajustes() {
  return { ...PADRAO, ...Object.fromEntries(db.prepare('SELECT chave, valor FROM ajustes').all().map((r) => [r.chave, r.valor])) };
}
export const ajusta = (chave, valor) => db.prepare('INSERT INTO ajustes VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').run(chave, String(valor));

export const DISPONIBILIDADE = { consulte: 'Consulte a disponibilidade', disponivel: 'Disponível', encomenda: 'Sob encomenda', esgotado: 'Esgotado' };
export const CONDICAO = { '': 'Não informar', lacrado: 'Lacrado', seminovo: 'Seminovo', usado: 'Usado' };

function monta(r) {
  if (!r) return null;
  return { ...r, cores: JSON.parse(r.cores), capacidades: JSON.parse(r.capacidades), specs: JSON.parse(r.specs), destaque: !!r.destaque, visivel: !!r.visivel,
    midia: db.prepare('SELECT * FROM midia WHERE produto = ? ORDER BY ordem, id').all(r.id) };
}
export const listaProdutos = ({ todos = false } = {}) => db.prepare(`SELECT * FROM produtos ${todos ? '' : 'WHERE visivel = 1'} ORDER BY destaque DESC, id`).all().map(monta);
export const produtoPorSlug = (s) => monta(db.prepare('SELECT * FROM produtos WHERE slug = ? AND visivel = 1').get(s));
export const produtoPorId = (id) => monta(db.prepare('SELECT * FROM produtos WHERE id = ?').get(Number(id) || 0));
export const midiaPorArquivo = (f) => db.prepare('SELECT m.*, p.visivel FROM midia m JOIN produtos p ON p.id = m.produto WHERE m.arquivo = ? OR m.mini = ?').get(f, f);

const CAMPOS = ['nome', 'categoria', 'chamada', 'descricao', 'condicao', 'preco', 'promo', 'cores', 'capacidades', 'specs', 'disponibilidade', 'destaque', 'visivel'];
const valores = (p) => CAMPOS.map((c) => { const v = p[c]; return Array.isArray(v) ? JSON.stringify(v) : typeof v === 'boolean' ? Number(v) : v ?? null; });
export function salvaProduto(p, id) {
  if (id) { db.prepare(`UPDATE produtos SET ${CAMPOS.map((c) => c + ' = ?').join(', ')} WHERE id = ?`).run(...valores(p), id); return id; }
  const base = fazSlug(p.nome) || 'produto'; let s = base;
  for (let i = 2; db.prepare('SELECT 1 FROM produtos WHERE slug = ?').get(s); i++) s = `${base}-${i}`;
  return Number(db.prepare(`INSERT INTO produtos (slug, ${CAMPOS.join(', ')}) VALUES (?, ${CAMPOS.map(() => '?').join(', ')})`).run(s, ...valores(p)).lastInsertRowid);
}
export function poeMidia(produto, m) {
  const ordem = db.prepare('SELECT COALESCE(MAX(ordem), -1) + 1 AS n FROM midia WHERE produto = ?').get(produto).n;
  db.prepare('INSERT INTO midia (produto, tipo, arquivo, mini, l, a, recorte, cor, legenda, ordem) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(produto, m.tipo || 'foto', m.arquivo, m.mini, m.l, m.a, Number(!!m.recorte), m.cor || '', m.legenda || '', ordem);
}
export function apagaArquivos(lista) { for (const m of lista) for (const f of [m.arquivo, m.mini]) fs.rmSync(path.join(MIDIA, path.basename(f)), { force: true }); }
export function excluiProduto(p) { db.prepare('DELETE FROM produtos WHERE id = ?').run(p.id); apagaArquivos(p.midia); }
