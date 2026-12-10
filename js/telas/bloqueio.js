// Tela de bloqueio: só os 4 campos do PIN, nada mais.
import { el, botao } from './base.js';

const TAMANHO = 4;
const ERROS_PARA_AJUDA = 3; // mostra "Esqueci o PIN"
const ERROS_PARA_PAUSA = 5; // a cada 5 erros, espera
const PAUSA_MS = 30000;

export function desenhar(raiz, { conferir, esqueci }) {
  let erros = 0;
  let conferindo = false;

  const caixas = Array.from({ length: TAMANHO }, () => el('span', { class: 'pin-caixa', 'aria-hidden': 'true' }));
  // Um único campo invisível sobre as caixas: tocar nas caixas abre o teclado numérico.
  const entrada = el('input', {
    type: 'password',
    inputmode: 'numeric',
    pattern: '[0-9]*',
    maxlength: String(TAMANHO),
    autocomplete: 'off',
    class: 'pin-entrada',
    'aria-label': 'PIN',
  });
  const ajuda = botao('Esqueci o PIN', esqueci, 'link pin-esqueci');
  ajuda.hidden = true;
  const tela = el('div', { class: 'pin' }, el('div', { class: 'pin-caixas' }, caixas, entrada), ajuda);

  function mostrar() {
    const n = entrada.value.length;
    caixas.forEach((c, i) => {
      c.classList.toggle('cheia', i < n);
      c.classList.toggle('atual', i === n && !entrada.disabled);
    });
  }

  async function tentar() {
    conferindo = true;
    const certo = await conferir(entrada.value);
    conferindo = false;
    if (certo) return; // o app troca a tela
    erros += 1;
    tela.classList.add('errado');
    setTimeout(() => {
      tela.classList.remove('errado');
      entrada.value = '';
      mostrar();
    }, 400);
    if (erros >= ERROS_PARA_AJUDA) ajuda.hidden = false;
    if (erros % ERROS_PARA_PAUSA === 0) {
      entrada.disabled = true;
      setTimeout(() => {
        entrada.disabled = false;
        mostrar();
        entrada.focus();
      }, PAUSA_MS);
    }
  }

  entrada.addEventListener('input', () => {
    entrada.value = entrada.value.replace(/\D/g, '').slice(0, TAMANHO);
    mostrar();
    if (entrada.value.length === TAMANHO && !conferindo) tentar();
  });

  raiz.append(tela);
  mostrar();
  entrada.focus();
}
