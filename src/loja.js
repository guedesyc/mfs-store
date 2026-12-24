// Páginas da loja. As mesmas funções servem o site no computador e geram as páginas prontas do GitHub Pages.
import fs from 'node:fs';
import path from 'node:path';
import { html, cru } from './html.js';
import { dinheiro, preco, precoDe, slug, telefone } from './formato.js';
import { linkWhatsApp, mensagemProduto } from '../public/js/whatsapp.js';
import { ajustes, listaProdutos, DISPONIBILIDADE, CONDICAO, RAIZ } from './banco.js';

const versao = (f) => { try { return Math.round(fs.statSync(path.join(RAIZ, 'public', f)).mtimeMs / 1000).toString(36); } catch { return '0'; } };
const existe = (f) => fs.existsSync(path.join(RAIZ, 'public', f));
const CSP = "default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'self'; script-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'";
export const icone = {
  zap: cru('<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3.3 20.7l4.4-1.1A8.8 8.8 0 1 0 12 3.2Z"/><path d="M8.7 8.6c.3 3.6 3 6.3 6.6 6.7l1-1.5-2.1-1.2-1 .9c-1.1-.5-1.9-1.3-2.4-2.4l.9-1L10.5 8Z" stroke-width="1.4"/></svg>'),
  insta: cru('<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="16.9" cy="7.1" r=".6" fill="currentColor"/></svg>'),
};
const amostra = (hex) => html`<svg class="amostra" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="${hex}"/></svg>`;

export function moldura(ctx, { titulo, descricao, corpo, classe = '', imagem }) {
  const a = ctx.a, u = ctx.u, cats = ctx.categorias, geral = linkWhatsApp(a.whatsapp, `Olá, ${a.loja}! Vim pelo site e gostaria de atendimento.`);
  return html`<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0b0e14">
<title>${titulo}</title>
<meta name="description" content="${descricao}">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="${a.loja}">
<meta property="og:title" content="${titulo}"><meta property="og:description" content="${descricao}">
${imagem && ctx.site ? html`<meta property="og:image" content="${ctx.site}${imagem}">` : ''}
<link rel="icon" href="${u('/icone.svg')}" type="image/svg+xml">
<link rel="preload" href="${u('/fonts/montserrat-latin-wght-normal.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${u('/css/loja.css')}?v=${versao('css/loja.css')}">
<script type="module" src="${u('/js/loja.js')}?v=${versao('js/loja.js')}"></script>
</head>
<body class="${classe}">
<a class="pular" href="#conteudo">Ir para o conteúdo</a>
<header class="topo"><div class="largo">
  <a class="marca" href="${u('/')}">${a.loja}</a>
  <nav aria-label="Categorias">${cats.map((c) => html`<a href="${u('/')}#${slug(c)}">${c}</a>`)}<a class="so-largo" href="${u('/')}#como-comprar">Como comprar</a></nav>
  <a class="botao linha" href="${geral}" target="_blank" rel="noopener">${icone.zap}<span>WhatsApp</span></a>
</div></header>
<main id="conteudo">${corpo}</main>
<footer class="rodape"><div class="largo">
  <div><p class="marca">${a.loja}</p><p>Bahia, Brasil</p></div>
  <ul>
    <li><a href="${geral}" target="_blank" rel="noopener">${icone.zap}${telefone(a.whatsapp)}</a></li>
    ${a.instagram ? html`<li><a href="${a.instagram}" target="_blank" rel="noopener">${icone.insta}@${a.instagram.replace(/\/+$/, '').split('/').pop()}</a></li>` : ''}
  </ul>
  <p class="aviso">${a.loja} é uma loja independente, sem vínculo com a Apple Inc. nem autorização ou patrocínio dela. Apple, iPhone, Mac e MacBook são marcas da Apple Inc. As imagens dos produtos são ilustrativas.</p>
</div></footer>
</body></html>`;
}

const foto = (ctx, m, alt, { sizes, preguica = true, classe = '' } = {}) => html`<img class="${m.recorte ? 'recorte' : 'cheia'} ${classe}" src="${ctx.m(m.mini)}" srcset="${ctx.m(m.mini)} ${Math.min(m.l, Math.round(720 * Math.min(1, m.l / m.a)))}w, ${ctx.m(m.arquivo)} ${m.l}w" sizes="${sizes}" width="${m.l}" height="${m.a}" alt="${alt}" ${preguica ? cru('loading="lazy"') : cru('fetchpriority="high"')} decoding="async">`;

function etiquetaPreco(p) {
  const x = precoDe(p);
  if (x.valor == null) return html`<span class="preco consulte">Consulte o preço</span>`;
  return html`<span class="preco">${x.varia ? html`<small>a partir de </small>` : ''}${x.cheio ? html`<s>${dinheiro(x.cheio)}</s> ` : ''}${dinheiro(x.valor)}</span>`;
}

function cartao(ctx, p, grande) {
  const m = p.midia.find((x) => x.tipo === 'foto');
  return html`<li class="cartao ${grande ? 'grande' : ''}"><a href="${ctx.u(`/produto/${p.slug}/`)}">
    <div class="vitrine">${m ? foto(ctx, m, '', { sizes: grande ? '(min-width: 900px) 50vw, 92vw' : '(min-width: 900px) 33vw, 92vw' }) : html`<span class="sem-foto">Foto em breve</span>`}
      ${p.disponibilidade === 'esgotado' ? html`<span class="selo">Esgotado</span>` : p.condicao ? html`<span class="selo">${CONDICAO[p.condicao]}</span>` : ''}</div>
    <div class="texto"><h3>${p.nome}</h3>${p.chamada ? html`<p>${p.chamada}</p>` : ''}
      <div class="pe">${etiquetaPreco(p)}${p.cores.length ? html`<span class="cores" role="img" aria-label="${p.cores.length} ${p.cores.length > 1 ? 'cores' : 'cor'}">${p.cores.map((c) => amostra(c.hex))}</span>` : ''}</div></div>
  </a></li>`;
}

export function contexto({ base = '', site = '', admin = false } = {}) {
  const produtos = listaProdutos();
  return { a: ajustes(), produtos, categorias: [...new Set(produtos.map((p) => p.categoria))], base, site, u: (p) => base + p, m: (f) => `${base}${admin ? '/admin' : ''}/midia/${f}` };
}

export function paginaInicial(ctx) {
  const { a, u, produtos } = ctx;
  const porCat = ctx.categorias.map((c) => [c, produtos.filter((p) => p.categoria === c)]);
  const video = existe('hero/abertura-largo.mp4');
  const corpo = html`
<section class="abertura">
  <div class="cena" data-video="${video ? u('/hero/abertura') : ''}">
    ${existe('hero/abertura-largo.jpg') ? html`<picture><source media="(max-width: 760px)" srcset="${u('/hero/abertura-alto.jpg')}" width="864" height="1080"><img src="${u('/hero/abertura-largo.jpg')}" width="1600" height="900" alt="" fetchpriority="high"></picture>` : ''}
  </div>
  <div class="largo"><h1>iPhone e Mac, <span>direto com a ${a.loja}.</span></h1>
  <p>Escolha o modelo, a cor e a capacidade. O pedido chega pronto no nosso WhatsApp.</p>
  <a class="botao cheio" href="#${slug(ctx.categorias[0] || 'como-comprar')}">Ver os aparelhos</a></div>
  ${video ? html`<button class="pausa" type="button" hidden>Pausar vídeo</button>` : ''}
</section>
${porCat.map(([c, ps]) => html`<section class="largo colecao" id="${slug(c)}"><h2>${c}</h2>
  <ul class="grade g${ps.length % 3 === 2 || ps.length < 3 ? '2' : '3'}">${ps.map((p, i) => cartao(ctx, p, ps.length % 3 === 1 ? i === 0 : ps.length % 3 === 2 ? i < 2 : false))}</ul></section>`)}
${produtos.length ? '' : html`<section class="largo colecao"><h2>Novidades chegando</h2><p>Fale com a gente pelo WhatsApp para saber o que temos hoje.</p></section>`}
<section class="largo compra" id="como-comprar"><h2>Como comprar</h2>
  <ol>
    <li><h3>Escolha no site</h3><p>Abra o aparelho e marque a cor e a capacidade que você quer.</p></li>
    <li><h3>Envie pelo WhatsApp</h3><p>O botão abre a conversa com o seu pedido já escrito. É só enviar.</p></li>
    <li><h3>Combine com a gente</h3><p>Preço final, pagamento e entrega são acertados na conversa.</p></li>
  </ol></section>`;
  return moldura(ctx, { titulo: `${a.loja} | iPhone e Mac na Bahia`, descricao: `iPhone e Mac na ${a.loja}, da Bahia. Escolha modelo, cor e capacidade e peça pelo WhatsApp.`, corpo, classe: 'inicio', imagem: '/hero/abertura-largo.jpg' });
}

export function paginaProduto(ctx, p) {
  const { a, u } = ctx, fotos = p.midia, esgotado = p.disponibilidade === 'esgotado';
  const cap = p.capacidades[0], cor = p.cores[0], x = preco(p, cap);
  const dados = { numero: a.whatsapp, loja: a.loja, produto: p.nome, esgotado };
  const link = linkWhatsApp(a.whatsapp, mensagemProduto({ ...dados, cor: cor?.nome, capacidade: cap?.nome, preco: x.valor != null ? dinheiro(x.valor) : '' }));
  const primeira = Math.max(0, fotos.findIndex((m) => cor && m.cor === cor.nome));
  const outros = [...ctx.produtos.filter((o) => o.id !== p.id && o.categoria === p.categoria), ...ctx.produtos.filter((o) => o.id !== p.id && o.categoria !== p.categoria)].slice(0, 3);
  const corpo = html`<article class="largo produto" data-pedido="${JSON.stringify(dados)}">
  <nav class="trilha" aria-label="Você está em"><a href="${u('/')}">Início</a><a href="${u('/')}#${slug(p.categoria)}">${p.categoria}</a></nav>
  <div class="galeria">
    <div class="palco">${fotos.length ? fotos.map((m, i) => html`<figure data-cor="${m.cor}" ${i === primeira ? '' : cru('hidden')}>${m.tipo === 'video'
      ? html`<video src="${ctx.m(m.arquivo)}" poster="${ctx.m(m.mini)}" width="${m.l}" height="${m.a}" muted loop playsinline controls preload="none" aria-label="${m.legenda || p.nome}"></video>`
      : foto(ctx, m, m.legenda || `${p.nome}${m.cor ? ', ' + m.cor : ''}`, { sizes: '(min-width: 900px) 58vw, 100vw', preguica: i !== primeira })}</figure>`) : html`<p class="sem-foto">Foto em breve</p>`}</div>
    ${fotos.length > 1 ? html`<ul class="miniaturas">${fotos.map((m, i) => html`<li><button type="button" data-foto="${i}" ${i === primeira ? cru('aria-current="true"') : ''} aria-label="${m.tipo === 'video' ? 'Ver o vídeo girando' : `Ver foto ${i + 1}${m.cor ? ': ' + m.cor : ''}`}"><img src="${ctx.m(m.mini)}" alt="" width="${m.l}" height="${m.a}" class="${m.recorte ? 'recorte' : 'cheia'}" loading="lazy">${m.tipo === 'video' ? html`<span class="tocar" aria-hidden="true"></span>` : ''}</button></li>`)}</ul>` : ''}
  </div>
  <form class="escolha">
    <h1>${p.nome}</h1>${p.chamada ? html`<p class="chamada">${p.chamada}</p>` : ''}
    <p class="estado">${[p.condicao && CONDICAO[p.condicao], DISPONIBILIDADE[p.disponibilidade]].filter(Boolean).map((t) => html`<span>${t}</span>`)}</p>
    ${p.cores.length ? html`<fieldset><legend>Cor <output data-mostra="cor">${cor.nome}</output></legend><div class="opcoes cor">${p.cores.map((c, i) => html`<label title="${c.nome}"><input type="radio" name="cor" value="${c.nome}" ${i ? '' : cru('checked')}><span class="bolinha">${amostra(c.hex)}</span><span class="so-leitor">${c.nome}</span></label>`)}</div></fieldset>` : ''}
    ${p.capacidades.length ? html`<fieldset><legend>Capacidade</legend><div class="opcoes cap">${p.capacidades.map((c, i) => { const y = preco(p, c); return html`<label><input type="radio" name="capacidade" value="${c.nome}" data-preco="${y.valor != null ? dinheiro(y.valor) : ''}" data-cheio="${y.cheio != null ? dinheiro(y.cheio) : ''}" ${i ? '' : cru('checked')}><span>${c.nome}</span></label>`; })}</div></fieldset>` : ''}
    <p class="valor" aria-live="polite"><s ${x.cheio ? '' : cru('hidden')}>${x.cheio ? dinheiro(x.cheio) : ''}</s> <strong>${x.valor != null ? dinheiro(x.valor) : 'Consulte o preço'}</strong></p>
    <a class="botao cheio comprar" href="${link}" target="_blank" rel="noopener">${icone.zap}<span>${esgotado ? 'Avisem-me pelo WhatsApp' : 'Comprar pelo WhatsApp'}</span></a>
    <p class="nota">A conversa abre com o produto e as opções já escritos. Pagamento e entrega são combinados por lá.</p>
  </form>
  <div class="sobre">${p.descricao ? html`<section><h2>Sobre o aparelho</h2>${p.descricao.split(/\n\s*\n/).map((t) => html`<p>${t}</p>`)}</section>` : ''}
  ${p.specs.length ? html`<section><h2>Especificações</h2><dl>${p.specs.map((s) => html`<div><dt>${s.nome}</dt><dd>${s.valor}</dd></div>`)}</dl></section>` : ''}</div>
</article>
${outros.length ? html`<section class="largo colecao"><h2>Veja também</h2><ul class="grade g3">${outros.map((o) => cartao(ctx, o))}</ul></section>` : ''}`;
  return moldura(ctx, { titulo: `${p.nome} | ${a.loja}`, descricao: `${p.nome}${p.chamada ? ': ' + p.chamada : ''} Peça pelo WhatsApp da ${a.loja}.`, corpo, classe: 'pagina-produto', imagem: fotos[0] ? `/midia/${fotos[0].mini}` : '' });
}

export const paginaNaoAchada = (ctx) => moldura(ctx, { titulo: `Página não encontrada | ${ctx.a.loja}`, descricao: 'Página não encontrada.', corpo: html`<section class="largo vazio"><h1>Essa página não existe mais</h1><p>O aparelho pode ter saído da vitrine. Veja o que temos agora.</p><a class="botao cheio" href="${ctx.u('/')}">Ir para a loja</a></section>` });
