// Primeira abertura: põe os produtos iniciais no banco, uma vez só. Depois disso, quem manda é o painel.
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { RAIZ, MIDIA, ajustes, ajusta, salvaProduto, poeMidia } from './banco.js';
import { guardaFoto } from './midia.js';

export async function semeia() {
  if (ajustes().semeado) return;
  const dir = path.join(RAIZ, 'seed'), itens = JSON.parse(await fs.readFile(path.join(dir, 'produtos.json'), 'utf8'));
  for (const { midia = [], ...p } of itens) {
    const id = salvaProduto({ preco: null, promo: null, condicao: '', disponibilidade: 'consulte', destaque: false, visivel: true, ...p, capacidades: p.capacidades.map((nome) => ({ nome, preco: null })) });
    for (const m of midia) {
      const de = path.join(dir, 'media', m.arquivo); if (!existsSync(de)) continue;
      const g = await guardaFoto(await fs.readFile(m.video ? path.join(dir, 'media', m.capa) : de), m.arquivo);
      if (m.video) {
        await fs.rm(path.join(MIDIA, g.arquivo)); g.arquivo = crypto.randomBytes(12).toString('hex') + '.mp4'; g.tipo = 'video'; await fs.copyFile(de, path.join(MIDIA, g.arquivo));
      }
      poeMidia(id, { ...g, cor: m.cor, legenda: m.legenda });
    }
  }
  ajusta('semeado', '1');
}
