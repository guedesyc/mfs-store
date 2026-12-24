// Páginas do painel. Quem protege as rotas é o server.js; aqui só há telas.
import { html, cru } from './html.js';
import { paraCampo, precoDe, dinheiro, telefone } from './formato.js';
import { ajustes, DISPONIBILIDADE, CONDICAO } from './banco.js';
import { SENHA_MIN } from './seguranca.js';

function moldura({ titulo, corpo, csrf, ok, erro, aqui }) {
  const a = ajustes(), item = (id, href, t) => html`<a href="${href}" ${aqui === id ? cru('aria-current="page"') : ''}>${t}</a>`;
  return html`<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>${titulo} | Painel ${a.loja}</title><link rel="icon" href="/icone.svg" type="image/svg+xml"><link rel="stylesheet" href="/css/painel.css"><script type="module" src="/js/painel.js"></script></head>
<body>${csrf ? html`<header><div class="caixa"><strong>${a.loja}</strong><nav>${item('produtos', '/admin', 'Produtos')}${item('ajustes', '/admin/ajustes', 'Ajustes')}${item('publicar', '/admin/publicar', 'Publicar')}</nav>
<a href="/" target="_blank" rel="noopener">Ver a loja</a><form method="post" action="/admin/sair"><input type="hidden" name="csrf" value="${csrf}"><button class="texto">Sair</button></form></div></header>` : ''}
<main class="caixa ${csrf ? '' : 'estreita'}">${ok ? html`<p class="aviso bom" role="status">${ok}</p>` : ''}${erro ? html`<div class="aviso ruim" role="alert">${[].concat(erro).map((e) => html`<p>${e}</p>`)}</div>` : ''}${corpo}</main></body></html>`;
}

export const telaPrimeira = ({ erro } = {}) => moldura({ titulo: 'Primeiro acesso', erro, corpo: html`<h1>Crie a senha do painel</h1>
<p>Este é o primeiro acesso. A senha fica guardada embaralhada neste computador e ninguém consegue lê-la depois, então anote em um lugar seguro.</p>
<form method="post" action="/admin/primeiro-acesso" class="pilha">
<label>Senha <small>pelo menos ${SENHA_MIN} caracteres</small><input type="password" name="senha" minlength="${SENHA_MIN}" maxlength="200" autocomplete="new-password" required autofocus></label>
<label>Repita a senha<input type="password" name="repete" minlength="${SENHA_MIN}" maxlength="200" autocomplete="new-password" required></label>
<button class="principal">Criar senha e entrar</button></form>` });

export const telaBloqueada = () => moldura({ titulo: 'Painel', corpo: html`<h1>Painel ainda não configurado</h1><p>A primeira senha só pode ser criada no computador onde a loja está instalada.</p>` });

export const telaEntrar = ({ erro } = {}) => moldura({ titulo: 'Entrar', erro, corpo: html`<h1>Entrar no painel</h1>
<form method="post" action="/admin/entrar" class="pilha"><label>Senha<input type="password" name="senha" maxlength="200" autocomplete="current-password" required autofocus></label><button class="principal">Entrar</button></form>` });

export const telaErro = ({ csrf, titulo, texto }) => moldura({ titulo, csrf, corpo: html`<h1>${titulo}</h1><p>${texto}</p><p><a href="/admin">Voltar ao painel</a></p>` });

export function telaProdutos({ csrf, ok, produtos }) {
  return moldura({ titulo: 'Produtos', csrf, ok, aqui: 'produtos', corpo: html`<div class="linha-titulo"><h1>Produtos</h1><a class="principal" href="/admin/produtos/novo">Novo produto</a></div>
${produtos.length ? html`<ul class="lista">${produtos.map((p) => { const m = p.midia[0], x = precoDe(p); return html`<li class="${p.visivel ? '' : 'oculto'}">
  <span class="mini">${m ? html`<img src="/admin/midia/${m.mini}" alt="" loading="lazy">` : ''}</span>
  <div><a href="/admin/produtos/${p.id}"><strong>${p.nome}</strong></a><small>${p.categoria} · ${x.valor == null ? 'Consulte o preço' : dinheiro(x.valor)} · ${DISPONIBILIDADE[p.disponibilidade]}${p.destaque ? ' · Destaque' : ''}${p.visivel ? '' : ' · Oculto na loja'}</small></div>
  <div class="acoes"><a href="/admin/produtos/${p.id}">Editar</a>
  <form method="post" action="/admin/produtos/${p.id}/visivel"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="visivel" value="${p.visivel ? 0 : 1}"><button class="texto">${p.visivel ? 'Ocultar' : 'Mostrar'}</button></form>
  <a class="perigo" href="/admin/produtos/${p.id}/excluir">Excluir</a></div></li>`; })}</ul>` : html`<p>Nenhum produto ainda. Comece pelo botão "Novo produto".</p>`}` });
}

const opcoes = (o, v) => Object.entries(o).map(([k, t]) => html`<option value="${k}" ${k === v ? cru('selected') : ''}>${t}</option>`);
const tira = html`<button type="button" class="texto perigo" data-tira>Remover</button>`;
const linhaCor = (c = {}) => html`<div class="linha"><label>Nome da cor<input name="cor_nome" maxlength="40" value="${c.nome || ''}"></label><label class="curto">Tom<input type="color" name="cor_hex" value="${c.hex || '#888888'}"></label>${tira}</div>`;
const linhaCap = (c = {}) => html`<div class="linha"><label>Capacidade<input name="cap_nome" maxlength="40" value="${c.nome || ''}" placeholder="256 GB"></label><label>Preço desta capacidade <small>opcional</small><input name="cap_preco" inputmode="decimal" value="${paraCampo(c.preco)}" placeholder="0,00"></label>${tira}</div>`;
const linhaSpec = (s = {}) => html`<div class="linha"><label>Item<input name="spec_nome" maxlength="60" value="${s.nome || ''}" placeholder="Tela"></label><label class="largo">Detalhe<input name="spec_valor" maxlength="300" value="${s.valor || ''}"></label>${tira}</div>`;
const grupoLinhas = (id, itens, f, mais) => html`<div class="linhas" data-linhas="${id}">${itens.map(f)}</div><template id="modelo-${id}">${f()}</template><button type="button" class="secundario" data-mais="${id}">${mais}</button>`;

export function telaProduto({ csrf, ok, erro, p, categorias }) {
  const novo = !p.id;
  return moldura({ titulo: novo ? 'Novo produto' : p.nome, csrf, ok, erro, aqui: 'produtos', corpo: html`<p><a href="/admin">Voltar aos produtos</a></p>
<div class="linha-titulo"><h1>${novo ? 'Novo produto' : p.nome}</h1>${!novo && p.visivel ? html`<a href="/produto/${p.slug}/" target="_blank" rel="noopener">Ver na loja</a>` : ''}</div>
<form method="post" action="/admin/produtos/${novo ? 'novo' : p.id}" enctype="multipart/form-data" class="produto">
<input type="hidden" name="csrf" value="${csrf}">
<fieldset><legend>Básico</legend>
  <label>Nome<input name="nome" required maxlength="120" value="${p.nome || ''}"></label>
  <div class="duas"><label>Categoria<input name="categoria" required maxlength="40" list="categorias" value="${p.categoria || ''}"></label><datalist id="categorias">${categorias.map((c) => html`<option value="${c}">`)}</datalist>
  <label>Condição do aparelho<select name="condicao">${opcoes(CONDICAO, p.condicao || '')}</select></label></div>
  <label>Frase curta <small>aparece embaixo do nome</small><input name="chamada" maxlength="160" value="${p.chamada || ''}"></label>
  <label>Descrição <small>pule uma linha para separar parágrafos</small><textarea name="descricao" rows="6" maxlength="6000">${p.descricao || ''}</textarea></label></fieldset>
<fieldset><legend>Preço</legend><p class="dica">Deixe vazio para mostrar "Consulte o preço".</p>
  <div class="duas"><label>Preço (R$)<input name="preco" inputmode="decimal" placeholder="0,00" value="${p.precoTxt ?? paraCampo(p.preco)}"></label>
  <label>Preço promocional (R$) <small>opcional</small><input name="promo" inputmode="decimal" placeholder="0,00" value="${p.promoTxt ?? paraCampo(p.promo)}"></label></div></fieldset>
<fieldset><legend>Capacidades</legend><p class="dica">Se preencher um preço aqui, ele vale no lugar do preço geral.</p>${grupoLinhas('cap', p.capacidades || [], linhaCap, 'Adicionar capacidade')}</fieldset>
<fieldset><legend>Cores</legend>${grupoLinhas('cor', p.cores || [], linhaCor, 'Adicionar cor')}</fieldset>
<fieldset><legend>Fotos</legend><p class="dica">A primeira foto é a capa. Ligue uma foto a uma cor para ela aparecer quando o cliente escolher essa cor.</p>
  <ol class="fotos" data-fotos>${(p.midia || []).map((m) => html`<li><input type="hidden" name="midia_id" value="${m.id}"><img src="/admin/midia/${m.mini}" alt="${m.legenda || 'Foto do produto'}">
    <div><label>${m.tipo === 'video' ? 'Vídeo girando, cor' : 'Cor da foto'}<select name="midia_cor"><option value="">Todas</option>${(p.cores || []).map((c) => html`<option ${c.nome === m.cor ? cru('selected') : ''}>${c.nome}</option>`)}</select></label>
    <label>Legenda<input name="midia_legenda" maxlength="160" value="${m.legenda}"></label>
    <div class="acoes"><button type="button" class="texto" data-sobe>Subir</button><button type="button" class="texto" data-desce>Descer</button><label class="caixinha"><input type="checkbox" name="midia_apaga" value="${m.id}"> Apagar ao salvar</label></div></div></li>`)}</ol>
  <label>Adicionar fotos <small>JPG, PNG, WebP ou HEIC, até 12 por vez, 20 MB cada</small><input type="file" name="fotos" accept="image/jpeg,image/png,image/webp,image/heic,.heic" multiple></label><div class="previa" data-previa></div></fieldset>
<fieldset><legend>Especificações</legend>${grupoLinhas('spec', p.specs || [], linhaSpec, 'Adicionar especificação')}</fieldset>
<fieldset><legend>Na loja</legend><label>Disponibilidade<select name="disponibilidade">${opcoes(DISPONIBILIDADE, p.disponibilidade || 'consulte')}</select></label>
  <label class="caixinha"><input type="checkbox" name="destaque" value="1" ${p.destaque ? cru('checked') : ''}> Destaque: aparece primeiro</label>
  <label class="caixinha"><input type="checkbox" name="visivel" value="1" ${p.visivel ?? true ? cru('checked') : ''}> Visível na loja</label></fieldset>
<div class="barra"><button class="principal">Salvar</button>${novo ? '' : html`<a class="perigo" href="/admin/produtos/${p.id}/excluir">Excluir produto</a>`}</div></form>` });
}

export const telaExcluir = ({ csrf, p }) => moldura({ titulo: 'Excluir', csrf, aqui: 'produtos', corpo: html`<h1>Excluir ${p.nome}?</h1><p>O produto e todas as fotos dele serão apagados de vez. Não dá para desfazer. Se quiser só tirar da vitrine, use "Ocultar".</p>
<form method="post" action="/admin/produtos/${p.id}/excluir" class="barra"><input type="hidden" name="csrf" value="${csrf}"><button class="principal vermelho">Excluir de vez</button><a href="/admin/produtos/${p.id}">Cancelar</a></form>` });

export function telaAjustes({ csrf, ok, erro, a }) {
  return moldura({ titulo: 'Ajustes', csrf, ok, erro, aqui: 'ajustes', corpo: html`<h1>Ajustes</h1>
<form method="post" action="/admin/ajustes"><input type="hidden" name="csrf" value="${csrf}"><fieldset><legend>Loja</legend>
<label>Nome da loja<input name="loja" required maxlength="40" value="${a.loja}"></label>
<label>WhatsApp <small>com DDD</small><input name="whatsapp" required inputmode="tel" maxlength="30" value="${telefone(a.whatsapp)}"></label>
<label>Link do Instagram<input name="instagram" type="url" maxlength="200" value="${a.instagram}" placeholder="https://www.instagram.com/sua_loja/"></label></fieldset><div class="barra"><button class="principal">Salvar ajustes</button></div></form>
<form method="post" action="/admin/senha"><input type="hidden" name="csrf" value="${csrf}"><fieldset><legend>Trocar a senha</legend>
<label>Senha atual<input type="password" name="atual" required maxlength="200" autocomplete="current-password"></label>
<label>Nova senha <small>pelo menos ${SENHA_MIN} caracteres</small><input type="password" name="senha" required minlength="${SENHA_MIN}" maxlength="200" autocomplete="new-password"></label>
<label>Repita a nova senha<input type="password" name="repete" required minlength="${SENHA_MIN}" maxlength="200" autocomplete="new-password"></label></fieldset><div class="barra"><button class="secundario">Trocar senha</button></div></form>` });
}

export function telaPublicar({ csrf, ok, erro, ligado, site, ultima, visiveis }) {
  return moldura({ titulo: 'Publicar', csrf, ok, erro, aqui: 'publicar', corpo: html`<h1>Publicar no site</h1>
${ligado ? html`<p>O que você muda no painel aparece na hora só neste computador. Este botão envia a vitrine, com ${visiveis} ${visiveis === 1 ? 'produto visível' : 'produtos visíveis'}, para o endereço público:</p><p><a href="${site}/" target="_blank" rel="noopener">${site}</a></p>
<p class="dica">${ultima ? `Último envio: ${ultima}.` : 'Ainda não houve envio.'} O site leva um ou dois minutos para atualizar.</p>
<form method="post" action="/admin/publicar"><input type="hidden" name="csrf" value="${csrf}"><button class="principal">Publicar agora</button></form>`
    : html`<p>O endereço público ainda não foi ligado. Por enquanto a loja só aparece neste computador.</p>`}` });
}
