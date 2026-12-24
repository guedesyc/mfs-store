import { linkWhatsApp, mensagemProduto } from './whatsapp.js';

const calmo = matchMedia('(prefers-reduced-motion: reduce)');

// Abertura: a imagem parada já está na página; o vídeo só entra se a pessoa aceita movimento e não economiza dados.
const cena = document.querySelector('.cena'), pausa = document.querySelector('.pausa');
if (cena?.dataset.video && !calmo.matches && !navigator.connection?.saveData) {
  const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto' });
  v.src = `${cena.dataset.video}-${matchMedia('(max-width: 760px)').matches ? 'alto' : 'largo'}.mp4`;
  v.setAttribute('aria-hidden', 'true');
  v.addEventListener('playing', () => { v.classList.add('pronto'); pausa.hidden = false; }, { once: true });
  cena.append(v); v.play().catch(() => v.remove());
  pausa.addEventListener('click', () => { if (v.paused) v.play(); else v.pause(); pausa.textContent = v.paused ? 'Continuar vídeo' : 'Pausar vídeo'; });
  new IntersectionObserver(([e]) => { if (pausa.textContent === 'Pausar vídeo') e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }).observe(cena);
}

const produto = document.querySelector('.produto');
if (produto) {
  const pedido = JSON.parse(produto.dataset.pedido), form = produto.querySelector('.escolha');
  const figuras = [...produto.querySelectorAll('.palco figure')], botoes = [...produto.querySelectorAll('[data-foto]')];
  const mostra = (i) => {
    figuras.forEach((f, k) => {
      f.hidden = k !== i; const v = f.querySelector('video');
      if (v) k === i && !calmo.matches ? v.play().catch(() => {}) : v.pause();
    });
    botoes.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  };
  botoes.forEach((b) => b.addEventListener('click', () => mostra(Number(b.dataset.foto))));

  const atualiza = () => {
    const cor = form.querySelector('[name=cor]:checked')?.value, cap = form.querySelector('[name=capacidade]:checked');
    if (cor) form.querySelector('[data-mostra=cor]').textContent = cor;
    let preco = form.querySelector('.valor strong').textContent;
    if (cap) {
      preco = cap.dataset.preco || 'Consulte o preço';
      form.querySelector('.valor strong').textContent = preco;
      const s = form.querySelector('.valor s'); s.textContent = cap.dataset.cheio; s.hidden = !cap.dataset.cheio;
    }
    form.querySelector('.comprar').href = linkWhatsApp(pedido.numero, mensagemProduto({ ...pedido, cor, capacidade: cap?.value, preco: preco.startsWith('R$') ? preco : '' }));
  };
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('change', (e) => {
    atualiza();
    if (e.target.name === 'cor') { const i = figuras.findIndex((f) => f.dataset.cor === e.target.value); if (i >= 0) mostra(i); }
  });
  atualiza(); // o navegador pode ter guardado outra opção ao voltar
  const marcada = form.querySelector('[name=cor]:checked')?.value, i = figuras.findIndex((f) => f.dataset.cor === marcada);
  if (i >= 0 && figuras[i].hidden) mostra(i);
}
