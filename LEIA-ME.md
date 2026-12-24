# MFS Store

Loja de iPhone e Mac com painel. O cliente escolhe cor e capacidade e o pedido abre pronto no WhatsApp.

## Uso no dia a dia
1. Dê dois cliques em **Abrir MFS Store.command**. O painel abre no navegador.
2. No primeiro acesso, crie a sua senha.
3. Mude produtos, preços e fotos. A loja deste computador muda na hora: http://localhost:4180
4. Em **Publicar**, clique em "Publicar agora" para mandar as mudanças ao site público.

Esqueceu a senha? Rode `npm run redefinir-senha` nesta pasta. Os produtos continuam lá.

**Cópia de segurança:** guarde a pasta `data`. Nela ficam produtos, fotos e a senha embaralhada. Ela não vai para o GitHub.

## Como funciona
- `server.js` e `src/`: loja e painel, em Node.js e Express. Os dados ficam em `data/loja.db` (SQLite) e as fotos em `data/midia`.
- `src/publica.js`: gera a loja em páginas prontas na pasta `docs/` e envia ao GitHub Pages. O painel nunca é publicado.
- `seed/`: os cinco produtos iniciais, usados só na primeira abertura.
- `public/css/loja.css`: as cores da marca estão no primeiro bloco.
- `config.json`: repositório, conta do GitHub e endereço do site.
- `npm test`: testes automáticos.

O painel só atende neste computador (`127.0.0.1`), e a primeira senha só pode ser criada nele. Para hospedar também o painel, use um servidor com Node.js e disco permanente, com `HOST=0.0.0.0`, `HTTPS=1` e `PROXY=1`. Crie a senha neste computador antes e leve a pasta `data`.

## Imagens
As imagens dos aparelhos são ilustrações em 3D feitas para esta loja, sem material da Apple. Fontes: Montserrat e Inter, com licença livre (OFL).
