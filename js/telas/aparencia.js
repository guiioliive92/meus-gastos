// Seção "Tema" (Escuro | Claro), usada nos ajustes do cartão e do dinheiro. Troca na hora.
import { el } from './base.js';
import { TEMAS, temaAtual, aplicarTema } from '../aparencia.js';

export function secaoDeTema() {
  const botoes = Object.entries(TEMAS).map(([chave, rotulo]) => el('button', {
    type: 'button',
    'aria-pressed': String(chave === temaAtual()),
    onclick: () => {
      aplicarTema(chave);
      for (const [i, outra] of Object.keys(TEMAS).entries()) botoes[i].setAttribute('aria-pressed', String(outra === chave));
    },
  }, rotulo));
  return [
    el('h2', {}, 'Tema'),
    el('p', { class: 'suave' }, 'Vale só para este aparelho.'),
    el('div', { class: 'opcoes', role: 'group', 'aria-label': 'Tema do app' }, botoes),
  ];
}
