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

// Ícone de câmera (SVG precisa de createElementNS, por isso fora do el()).
export function iconeCamera() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  for (const [k, v] of Object.entries({
    width: '20', height: '20', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
  })) svg.setAttribute(k, v);
  const corpo = document.createElementNS(ns, 'path');
  corpo.setAttribute('d', 'M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z');
  const lente = document.createElementNS(ns, 'circle');
  for (const [k, v] of Object.entries({ cx: '12', cy: '13.5', r: '3.5' })) lente.setAttribute(k, v);
  svg.append(corpo, lente);
  return svg;
}

export const nomeDoSegmento = (estado, id) => estado.segmentos.find((s) => s.id === id)?.nome ?? 'Sem segmento';
