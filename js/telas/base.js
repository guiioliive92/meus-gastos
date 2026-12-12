// Descarta o que for condicional e não deve aparecer (o append nativo escreveria "false").
export const visiveis = (itens) => itens.flat().filter((f) => f !== null && f !== undefined && f !== false);

// Cria elementos. Textos entram sempre como nós de texto, nunca como HTML.
export function el(tag, atributos = {}, ...filhos) {
  const no = document.createElement(tag);
  for (const [nome, valor] of Object.entries(atributos)) {
    if (nome.startsWith('on')) no.addEventListener(nome.slice(2), valor);
    else if (nome === 'class') no.className = valor;
    else if (valor !== false && valor !== null && valor !== undefined) {
      no.setAttribute(nome, valor === true ? '' : valor);
    }
  }
  no.append(...visiveis(filhos));
  return no;
}

export const botao = (rotulo, aoTocar, classe = 'botao') => el('button', { type: 'button', class: classe, onclick: aoTocar }, rotulo);

export const topo = (titulo, aoVoltar) => el('header', { class: 'topo' },
  botao('‹ Voltar', aoVoltar, 'link'),
  el('h1', {}, titulo));

// Ícones de traço (SVG precisa de createElementNS, por isso fora do el()).
const ICONES = {
  camera: [
    ['path', { d: 'M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z' }],
    ['circle', { cx: '12', cy: '13.5', r: '3.5' }],
  ],
  carteira: [
    ['path', { d: 'M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v3' }],
    ['path', { d: 'M3 5v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3' }],
    ['path', { d: 'M17 12h4v4h-4a2 2 0 0 1 0-4z' }],
  ],
  alca: [ // seis pontos (grip), preenchidos
    ['circle', { cx: '9', cy: '6', r: '1.6', fill: 'currentColor', stroke: 'none' }],
    ['circle', { cx: '15', cy: '6', r: '1.6', fill: 'currentColor', stroke: 'none' }],
    ['circle', { cx: '9', cy: '12', r: '1.6', fill: 'currentColor', stroke: 'none' }],
    ['circle', { cx: '15', cy: '12', r: '1.6', fill: 'currentColor', stroke: 'none' }],
    ['circle', { cx: '9', cy: '18', r: '1.6', fill: 'currentColor', stroke: 'none' }],
    ['circle', { cx: '15', cy: '18', r: '1.6', fill: 'currentColor', stroke: 'none' }],
  ],
  cartao: [
    ['rect', { x: '2.5', y: '5', width: '19', height: '14', rx: '2.5' }],
    ['path', { d: 'M2.5 10h19' }],
    ['path', { d: 'M6.5 15h4' }],
  ],
};

export function icone(nome) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  for (const [k, v] of Object.entries({
    width: '20', height: '20', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
  })) svg.setAttribute(k, v);
  for (const [tag, atributos] of ICONES[nome]) {
    const parte = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(atributos)) parte.setAttribute(k, v);
    svg.append(parte);
  }
  return svg;
}

export const iconeCamera = () => icone('camera');

export const nomeDoSegmento = (estado, id) => estado.segmentos.find((s) => s.id === id)?.nome ?? 'Sem segmento';
