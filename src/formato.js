const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const dinheiro = (c) => BRL.format(c / 100).replace(/\u00a0/g, ' ');
export const paraCampo = (c) => c == null ? '' : (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "8.999,90", "8999,9", "8.999" ou "R$ 8999" viram centavos. Vazio vira null; texto inválido vira NaN. */
export function centavos(txt) {
  const s = String(txt ?? '').replace(/R\$|\s/g, '');
  if (!s) return null;
  if (!/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(s)) return NaN;
  const c = Math.round(Number(s.replace(/\./g, '').replace(',', '.')) * 100);
  return c > 0 && c < 1e9 ? c : NaN;
}

export const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
export const soDigitos = (s) => String(s ?? '').replace(/\D/g, '');
export function telefone(n) {
  const m = soDigitos(n).match(/^55(\d{2})(\d{4,5})(\d{4})$/);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : `+${soDigitos(n)}`;
}

/** Preço a mostrar para uma capacidade (ou para o produto, sem capacidade). */
export function preco(p, cap) {
  if (cap?.preco != null) return { cheio: null, valor: cap.preco };
  if (p.preco == null) return { cheio: null, valor: null };
  return p.promo != null ? { cheio: p.preco, valor: p.promo } : { cheio: null, valor: p.preco };
}
/** Menor preço entre as capacidades, para os cartões. */
export function precoDe(p) {
  const v = (p.capacidades.length ? p.capacidades : [null]).map((c) => preco(p, c)).filter((x) => x.valor != null).sort((a, b) => a.valor - b.valor);
  return v.length ? { ...v[0], varia: v.at(-1).valor !== v[0].valor } : { cheio: null, valor: null, varia: false };
}
