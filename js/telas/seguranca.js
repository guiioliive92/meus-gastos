// Seção "PIN de acesso", usada nos ajustes do cartão e do dinheiro. O PIN vale para o app todo.
import { el, botao } from './base.js';

const campoDePin = (rotulo) => el('input', {
  type: 'password', inputmode: 'numeric', pattern: '[0-9]*', maxlength: '4', autocomplete: 'off',
  placeholder: rotulo, 'aria-label': rotulo,
});

export function secaoDePin(contexto, executar, telaAtual) {
  const titulo = el('h2', {}, 'PIN de acesso');

  if (contexto.pin.ativo()) {
    const atual = campoDePin('PIN atual');
    const desativar = () => executar(async () => {
      await contexto.pin.desativar(atual.value.trim());
      contexto.ir(telaAtual);
      contexto.avisar('PIN desativado.');
    });
    return [
      titulo,
      el('p', { class: 'suave' }, 'Ativado. O app pede o PIN ao abrir e ao voltar depois de 5 minutos fora dele.'),
      el('div', { class: 'segmento-linha' }, atual, botao('Desativar', desativar, 'link vermelho')),
    ];
  }

  const novo = campoDePin('Novo PIN');
  const repetir = campoDePin('Repita o PIN');
  const ativar = () => executar(async () => {
    if (novo.value.trim() !== repetir.value.trim()) throw new Error('Os PINs não conferem.');
    await contexto.pin.ativar(novo.value.trim());
    contexto.ir(telaAtual);
    contexto.avisar('PIN ativado.');
  });
  return [
    titulo,
    el('p', { class: 'suave' }, 'Peça um PIN de 4 números ao abrir o app e ao voltar depois de 5 minutos fora dele.'),
    el('div', { class: 'segmento-linha' }, novo, repetir),
    botao('Ativar PIN', ativar),
  ];
}
