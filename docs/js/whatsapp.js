// Usado pelo servidor e pela página: monta o link do WhatsApp com a mensagem já escrita.
export function linkWhatsApp(numero, texto) {
  return `https://wa.me/${String(numero).replace(/\D/g, '')}` + (texto ? `?text=${encodeURIComponent(texto)}` : '');
}
export function mensagemProduto({ loja, produto, cor, capacidade, preco, esgotado }) {
  const linhas = [`Olá, ${loja}! Tenho interesse no produto:`, `*${produto}*`];
  if (cor) linhas.push(`Cor: ${cor}`);
  if (capacidade) linhas.push(`Capacidade: ${capacidade}`);
  if (preco) linhas.push(`Preço no site: ${preco}`);
  linhas.push('', esgotado ? 'Podem me avisar quando chegar?' : preco ? 'Está disponível?' : 'Podem me passar o preço e a disponibilidade?');
  return linhas.join('\n');
}
