// Toda foto enviada é aberta e regravada (WebP): some dado escondido, como GPS, e nada que não seja imagem passa.
import sharp from 'sharp';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { MIDIA } from './banco.js';

const ACEITOS = new Set(['jpeg', 'png', 'webp']);
const ehHeic = (b) => b.length > 12 && b.toString('latin1', 4, 8) === 'ftyp' && /^(heic|heix|hevc|mif1|msf1)/.test(b.toString('latin1', 8, 12));

/** Foto de iPhone (HEIC): no Mac, o próprio sistema converte. */
async function deHeic(buf) {
  if (process.platform !== 'darwin') throw new ErroDeFoto('Fotos HEIC só podem ser convertidas no Mac. Envie em JPG.');
  const pasta = await fs.mkdtemp(path.join(os.tmpdir(), 'mfs-'));
  try {
    const de = path.join(pasta, 'a.heic'), para = path.join(pasta, 'a.jpg');
    await fs.writeFile(de, buf);
    await promisify(execFile)('/usr/bin/sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '92', de, '--out', para], { timeout: 30000 });
    return await fs.readFile(para);
  } finally { await fs.rm(pasta, { recursive: true, force: true }); }
}

export class ErroDeFoto extends Error {}

export async function guardaFoto(buf, nome = 'foto') {
  try {
    if (ehHeic(buf)) buf = await deHeic(buf);
    const info = await sharp(buf, { limitInputPixels: 80e6 }).metadata();
    if (!ACEITOS.has(info.format)) throw new ErroDeFoto(`"${nome}" não é JPG, PNG, WebP ou HEIC.`);
    const recorte = info.hasAlpha && !(await sharp(buf).stats()).isOpaque;
    const id = crypto.randomBytes(12).toString('hex'), arquivo = `${id}.webp`, mini = `${id}-m.webp`;
    const img = sharp(buf, { limitInputPixels: 80e6 }).rotate();
    const g = await img.clone().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 84, effort: 5 }).toFile(path.join(MIDIA, arquivo));
    await img.clone().resize(720, 720, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80, effort: 5 }).toFile(path.join(MIDIA, mini));
    return { tipo: 'foto', arquivo, mini, l: g.width, a: g.height, recorte };
  } catch (e) {
    if (e instanceof ErroDeFoto) throw e;
    throw new ErroDeFoto(`Não consegui abrir "${nome}". Tente outra foto em JPG ou PNG.`);
  }
}
