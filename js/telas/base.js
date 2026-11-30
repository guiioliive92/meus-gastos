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

export const nomeDoSegmento = (estado, id) => estado.segmentos.find((s) => s.id === id)?.nome ?? 'Sem segmento';
