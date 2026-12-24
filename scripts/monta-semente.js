// Escreve seed/produtos.json. Especificações conferidas em apple.com/br em 24/12/2026; textos próprios.
import fs from 'node:fs';
const n = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
const PRO = [['Bordô', '#5b2130'], ['Glacial', '#b9cbd8'], ['Prateado', '#dcdcda'], ['Preto', '#2b2c2f']];
const F17 = [['Azul-névoa', '#a9bfd6'], ['Lavanda', '#cfc3dd'], ['Sálvia', '#a9b793'], ['Branco', '#f1f0ec'], ['Preto', '#303236']];
const AIR = [['Azul-céu', '#c3d3df'], ['Prateado', '#dfe0e1'], ['Estelar', '#e6dccb'], ['Meia-noite', '#2b3340']];
const MBP = [['Preto-espacial', '#38383b'], ['Prateado', '#dfe0e1']];
const L = [
  { nome: 'iPhone 18 Pro Max', categoria: 'iPhone', destaque: true, cores: PRO, capacidades: ['256 GB', '512 GB', '1 TB', '2 TB'], giro: true,
    chamada: 'Tela de 6,9 polegadas e até 43 horas de vídeo por carga.',
    descricao: 'O maior iPhone da linha Pro é para quem passa o dia no celular: assiste, edita, joga e ainda quer bateria no fim da noite.\n\nA câmera principal de 48 MP tem abertura variável, então dá para escolher entre fundo desfocado e cena inteira nítida na hora da foto. A teleobjetiva alcança 4x e 8x sem perder qualidade óptica.',
    specs: [['Tela', 'OLED Super Retina XDR de 6,9 pol., 2868 x 1320 pixels, até 120 Hz'], ['Chip', 'A20 Pro, CPU de 6 núcleos e GPU de 7 núcleos'], ['Câmeras traseiras', 'Três de 48 MP: principal com abertura variável, ultra-angular e teleobjetiva'], ['Câmera frontal', '18 MP Center Stage'], ['Bateria', 'Até 43 horas de reprodução de vídeo'], ['Resistência', 'IP68: até 6 metros por 30 minutos'], ['Conector', 'USB-C'], ['Estrutura', 'Alumínio, com Ceramic Shield na frente e atrás'], ['Tamanho', '163,4 x 78,0 x 8,75 mm'], ['Peso', '249 g']] },
  { nome: 'iPhone 18 Pro', categoria: 'iPhone', destaque: true, cores: [PRO[1], PRO[0], PRO[2], PRO[3]], capacidades: ['256 GB', '512 GB', '1 TB', '2 TB'],
    chamada: 'As mesmas câmeras do Pro Max em um corpo de 6,3 polegadas.',
    descricao: 'Tudo o que o Pro Max faz com foto e vídeo, em um tamanho que fecha na mão e cabe no bolso da frente.\n\nUsa o mesmo chip A20 Pro e o mesmo conjunto de três câmeras de 48 MP. O que muda é o tamanho da tela e a bateria.',
    specs: [['Tela', 'OLED Super Retina XDR de 6,3 pol., 2622 x 1206 pixels, até 120 Hz'], ['Chip', 'A20 Pro, CPU de 6 núcleos e GPU de 7 núcleos'], ['Câmeras traseiras', 'Três de 48 MP: principal com abertura variável, ultra-angular e teleobjetiva'], ['Câmera frontal', '18 MP Center Stage'], ['Bateria', 'Até 34 horas de reprodução de vídeo'], ['Resistência', 'IP68: até 6 metros por 30 minutos'], ['Conector', 'USB-C'], ['Estrutura', 'Alumínio, com Ceramic Shield na frente e atrás'], ['Tamanho', '150,0 x 71,9 x 8,75 mm'], ['Peso', '211 g']] },
  { nome: 'iPhone 17', categoria: 'iPhone', cores: F17, capacidades: ['256 GB', '512 GB'],
    chamada: 'Leve, com tela de 120 Hz e câmera dupla de 48 MP.',
    descricao: 'Para quem quer um iPhone atual sem precisar da linha Pro. A tela de 6,3 polegadas chega a 120 Hz, então a rolagem e os jogos ficam bem fluidos.\n\nSão duas câmeras de 48 MP atrás, principal e ultra-angular, e uma frontal de 18 MP que enquadra o grupo sozinha.',
    specs: [['Tela', 'OLED Super Retina XDR de 6,3 pol., 2622 x 1206 pixels, até 120 Hz'], ['Chip', 'A19, CPU de 6 núcleos e GPU de 5 núcleos'], ['Câmeras traseiras', 'Duas de 48 MP: principal e ultra-angular'], ['Câmera frontal', '18 MP Center Stage'], ['Bateria', 'Até 30 horas de reprodução de vídeo'], ['Resistência', 'IP68: até 6 metros por 30 minutos'], ['Conector', 'USB-C'], ['Estrutura', 'Alumínio, com Ceramic Shield 2 na frente e vidro atrás'], ['Tamanho', '149,6 x 71,5 x 7,95 mm'], ['Peso', '177 g']] },
  { nome: 'MacBook Air 13 pol. (M5)', categoria: 'Mac', cores: AIR, capacidades: ['512 GB', '1 TB'],
    chamada: 'Pesa 1,23 kg e aguenta até 18 horas de vídeo.',
    descricao: 'O Mac para levar todo dia: fino, leve e com bateria para um dia de aula ou de trabalho longe da tomada.\n\nO chip M5 dá conta de planilhas, reuniões, edição de fotos e vídeos do dia a dia. As versões mudam em memória e armazenamento, então confirme a configuração com a gente no WhatsApp.',
    specs: [['Tela', 'Liquid Retina de 13,6 pol., 2560 x 1664 pixels, 500 nits'], ['Chip', 'M5, CPU de 10 núcleos e GPU de 8 ou 10 núcleos'], ['Memória', 'A partir de 16 GB'], ['Bateria', 'Até 18 horas de streaming de vídeo'], ['Câmera', '12 MP Center Stage'], ['Portas', 'Duas Thunderbolt 4 (USB-C), MagSafe 3 e fone de ouvido'], ['Teclado', 'Retroiluminado, com Touch ID'], ['Tamanho', '30,41 x 21,5 x 1,13 cm'], ['Peso', '1,23 kg']] },
  { nome: 'MacBook Pro 14 pol. (M6)', categoria: 'Mac', cores: MBP, capacidades: ['1 TB', '2 TB', '4 TB'],
    chamada: 'Tela XDR de 120 Hz e até 24 horas de vídeo por carga.',
    descricao: 'Para quem edita vídeo, programa ou trabalha com imagem e precisa de uma tela em que possa confiar na cor.\n\nTem HDMI e leitor de cartão no próprio corpo, então dispensa adaptador no dia a dia. As versões mudam em memória e armazenamento, e a gente confirma a configuração com você no WhatsApp.',
    specs: [['Tela', 'Liquid Retina XDR de 14,2 pol., 3024 x 1964 pixels, até 120 Hz'], ['Chip', 'M6, CPU de 12 núcleos e GPU de 12 núcleos'], ['Memória', 'A partir de 16 GB'], ['Bateria', 'Até 24 horas de streaming de vídeo'], ['Câmera', '12 MP Center Stage'], ['Portas', 'Três Thunderbolt 4 (USB-C), HDMI, cartão SDXC, MagSafe 3 e fone de ouvido'], ['Teclado', 'Retroiluminado, com Touch ID'], ['Tamanho', '31,26 x 22,12 x 1,55 cm'], ['Peso', '1,55 kg']] },
];
const saida = L.map(({ giro, ...p }) => {
  const s = n(p.nome).replace(/-+$/, '');
  const midia = p.cores.map(([c]) => ({ arquivo: `${s}-${n(c)}.webp`, cor: c, legenda: `${p.nome} na cor ${c.toLowerCase()}, imagem ilustrativa` }));
  midia.splice(1, 0, { arquivo: `${s}-frente.webp`, legenda: `${p.nome} visto de outro ângulo, imagem ilustrativa` });
  if (giro) midia.splice(2, 0, { arquivo: `${s}-giro.mp4`, capa: `${s}-giro.webp`, video: true, legenda: `${p.nome} girando, imagem ilustrativa` });
  return { ...p, cores: p.cores.map(([nome, hex]) => ({ nome, hex })), specs: p.specs.map(([nome, valor]) => ({ nome, valor })), midia };
});
fs.writeFileSync(new URL('../seed/produtos.json', import.meta.url), JSON.stringify(saida, null, 1));
console.log(saida.flatMap((p) => p.midia.map((m) => m.arquivo)).join('\n'));
