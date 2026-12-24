#!/bin/zsh -l
# Dê dois cliques neste arquivo para abrir a loja e o painel. Feche a janela para desligar.
cd "$(dirname "$0")" || exit 1
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then echo "Falta o Node.js, o programa que faz a loja funcionar. Baixe em nodejs.org."; read -r; exit 1; fi
if curl -s -o /dev/null --max-time 2 http://localhost:4180/; then open "http://localhost:4180/admin"; exit 0; fi
[ -d node_modules ] || npm install --omit=dev || { echo "Não consegui preparar a loja. Confira a internet e tente de novo."; read -r; exit 1; }
(for i in {1..60}; do curl -s -o /dev/null --max-time 1 http://localhost:4180/ && open "http://localhost:4180/admin" && break; sleep 0.5; done) &
echo "Loja aberta. Deixe esta janela aberta enquanto usa o painel."
npm start
