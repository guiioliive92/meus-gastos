// Reordenar uma lista arrastando pela alça (dedo, mouse ou caneta) ou pelo teclado (setas na alça).
// Feito com Pointer Events: o arrastar-e-soltar nativo dos navegadores não funciona bem no iPhone.
import { el, icone } from './base.js';

const BORDA_DE_ROLAGEM = 80; // px perto do topo/fundo da tela que fazem a página rolar

// Alça de uma linha. `nome` vai no rótulo para leitores de tela.
export const alca = (id, nome) => el('button', {
  type: 'button',
  class: 'alca',
  'data-id': id,
  'aria-label': `Mover ${nome}. Use as setas para cima e para baixo.`,
}, icone('alca'));

// `lista`: elemento cujos filhos são as linhas (cada uma com uma .alca).
// `aoSoltar(de, para)`: chamado quando a posição muda.
export function tornarOrdenavel(lista, aoSoltar) {
  let arrasto = null;

  const terminar = () => {
    if (!arrasto) return;
    const { linha, linhas, de, para } = arrasto;
    for (const l of linhas) { l.style.transform = ''; l.classList.remove('arrastando', 'deslocando'); }
    document.body.classList.remove('ordenando');
    arrasto = null;
    if (para !== de) aoSoltar(de, para);
    else linha.querySelector('.alca')?.focus({ preventScroll: true });
  };

  lista.addEventListener('pointerdown', (evento) => {
    const pega = evento.target.closest('.alca');
    if (!pega || !lista.contains(pega) || evento.button > 0) return;
    evento.preventDefault();
    const linhas = [...lista.children];
    const linha = linhas.find((l) => l.contains(pega));
    const de = linhas.indexOf(linha);
    arrasto = {
      linha, linhas, de, para: de,
      inicioY: evento.clientY, rolagem: window.scrollY,
      caixas: linhas.map((l) => l.getBoundingClientRect()),
    };
    pega.setPointerCapture(evento.pointerId);
    linha.classList.add('arrastando');
    for (const l of linhas) if (l !== linha) l.classList.add('deslocando');
    document.body.classList.add('ordenando');
  });

  lista.addEventListener('pointermove', (evento) => {
    if (!arrasto) return;
    const { linha, linhas, de, caixas } = arrasto;
    // Rolagem automática perto das bordas da tela.
    if (evento.clientY < BORDA_DE_ROLAGEM) window.scrollBy(0, -10);
    else if (evento.clientY > window.innerHeight - BORDA_DE_ROLAGEM) window.scrollBy(0, 10);
    const dy = evento.clientY - arrasto.inicioY + (window.scrollY - arrasto.rolagem);
    linha.style.transform = `translateY(${dy}px)`;
    // Nova posição: o centro da linha arrastada passou do meio de qual vizinha?
    const centro = caixas[de].top + caixas[de].height / 2 + dy;
    let para = de;
    for (let i = 0; i < de; i++) if (centro < caixas[i].top + caixas[i].height / 2) { para = i; break; }
    if (para === de) for (let i = linhas.length - 1; i > de; i--) if (centro > caixas[i].top + caixas[i].height / 2) { para = i; break; }
    arrasto.para = para;
    // As vizinhas abrem espaço.
    const altura = caixas[de].height;
    linhas.forEach((l, i) => {
      if (i === de) return;
      let desloca = 0;
      if (de < para && i > de && i <= para) desloca = -altura;
      if (de > para && i < de && i >= para) desloca = altura;
      l.style.transform = desloca ? `translateY(${desloca}px)` : '';
    });
  });

  lista.addEventListener('pointerup', terminar);
  lista.addEventListener('pointercancel', terminar);
  lista.addEventListener('lostpointercapture', terminar);

  // Teclado: setas na alça sobem/descem uma posição.
  lista.addEventListener('keydown', (evento) => {
    const pega = evento.target.closest('.alca');
    if (!pega || (evento.key !== 'ArrowUp' && evento.key !== 'ArrowDown')) return;
    evento.preventDefault();
    const linhas = [...lista.children];
    const de = linhas.findIndex((l) => l.contains(pega));
    const para = de + (evento.key === 'ArrowUp' ? -1 : 1);
    if (para >= 0 && para < linhas.length) aoSoltar(de, para);
  });
}
