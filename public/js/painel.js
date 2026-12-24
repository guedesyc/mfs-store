// Linhas de cor, capacidade e especificação; ordem e prévia das fotos.
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.mais) {
    const alvo = document.querySelector(`[data-linhas="${b.dataset.mais}"]`);
    alvo.append(document.getElementById(`modelo-${b.dataset.mais}`).content.cloneNode(true));
    alvo.lastElementChild.querySelector('input').focus();
  } else if ('tira' in b.dataset) b.closest('.linha').remove();
  else if ('sobe' in b.dataset || 'desce' in b.dataset) {
    const li = b.closest('li'), outro = 'sobe' in b.dataset ? li.previousElementSibling : li.nextElementSibling;
    if (outro) 'sobe' in b.dataset ? outro.before(li) : outro.after(li);
    b.focus();
  }
});
const campo = document.querySelector('input[name=fotos]'), previa = document.querySelector('[data-previa]');
campo?.addEventListener('change', () => {
  previa.replaceChildren(...[...campo.files].map((f) => { const i = new Image(); i.src = URL.createObjectURL(f); i.alt = f.name; i.onerror = () => i.replaceWith(f.name); return i; }));
});
let enviado = false;
document.querySelectorAll('form').forEach((f) => f.addEventListener('submit', (e) => {
  if (enviado) return e.preventDefault();
  enviado = true; const b = f.querySelector('button.principal'); if (b) b.textContent = 'Um momento...';
}));
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
