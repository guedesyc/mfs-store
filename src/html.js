// Modelo de página com proteção automática: todo valor é escapado, menos o que já é html`...`.
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const MAPA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v).replace(/[&<>"']/g, (c) => MAPA[c]);
const junta = (v) => v == null || v === false || v === true ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(junta).join('') : esc(v);
export const html = (p, ...v) => new Html(p.reduce((s, x, i) => s + junta(v[i - 1]) + x));
export const cru = (s) => new Html(s);
