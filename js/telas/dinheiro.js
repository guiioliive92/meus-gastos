import { el, botao, visiveis } from './base.js';
import { formatarData } from '../ciclo.js';
import { formatarValor } from '../dinheiro.js';
import {
  TIPOS, nomeDaCategoria, mesDaData, somarMeses, nomeDoMes, movimentosDoMes, resumoDoMes, saldoAte,
} from '../conta.js';

// Sinal e cor de cada tipo, do ponto de vista do dinheiro em conta.
const APARENCIA = {
  entrada: { sinal: '+', classe: 'positivo' },
  saida: { sinal: '−', classe: 'negativo' },
  aplicacao: { sinal: '', classe: 'investido' },
  resgate: { sinal: '+', classe: 'positivo' },
};

// Uma movimentação na lista; tocar abre a edição e depois volta para `voltar`.
export function linhaDeMovimento(contexto, estado, m, voltar) {
  const { sinal, classe } = APARENCIA[m.tipo];
  const detalhes = [formatarData(m.data), TIPOS[m.tipo],
    m.tipo === 'saida' && nomeDaCategoria(estado, m.categoriaId)].filter(Boolean).join(' · ');
  return el('button', {
    type: 'button',
    class: 'linha',
    onclick: () => contexto.ir('movimento', { id: m.id, voltar }),
  },
  el('span', { class: 'linha-topo' },
    el('span', {}, m.descricao || TIPOS[m.tipo]),
    el('b', { class: classe }, `${sinal} ${formatarValor(m.centavos)}`.trim())),
  el('span', { class: 'suave' }, detalhes));
}

// Seletor ‹ mês ›, usado na tela Dinheiro e nas telas de detalhe.
export const seletorDeMes = (mes, verMes) => el('div', { class: 'seletor' },
  el('button', { type: 'button', class: 'seta', 'aria-label': 'Mês anterior', onclick: () => verMes(somarMeses(mes, -1)) }, '‹'),
  el('span', {}, nomeDoMes(mes)),
  el('button', { type: 'button', class: 'seta', 'aria-label': 'Mês seguinte', onclick: () => verMes(somarMeses(mes, 1)) }, '›'));

export function desenhar(raiz, contexto, parametros = {}) {
  const estado = contexto.estado();
  const atual = mesDaData(contexto.hoje());
  const mes = parametros.mes || atual;
  // Voltar ao mês atual deixa de fixar o mês, para acompanhar a virada.
  const verMes = (alvo) => contexto.ir('dinheiro', alvo === atual ? {} : { mes: alvo });
  const aqui = { tela: 'dinheiro', parametros };

  const saldo = saldoAte(estado, mes);
  const resumo = resumoDoMes(estado, mes);
  const itens = movimentosDoMes(estado, mes);

  // Cada cartão abre o detalhe daquele grupo, no mesmo mês.
  const cartao = (grupo, rotulo, centavos, classe) => el('button', {
    type: 'button',
    onclick: () => contexto.ir('detalheDinheiro', { grupo, mes }),
  }, el('span', {}, `${rotulo} ›`), el('b', { class: classe }, formatarValor(centavos)));

  raiz.append(...visiveis([
    el('nav', { class: 'menu' },
      el('span', {}),
      botao('Ajustes', () => contexto.ir('ajustesDinheiro'), 'link')),
    seletorDeMes(mes, verMes),
    el('p', { class: `total${saldo < 0 ? ' negativo' : ''}` }, formatarValor(saldo)),
    el('p', { class: 'suave centro' }, mes === atual ? 'Saldo em conta' : `Saldo no fim de ${nomeDoMes(mes).toLowerCase()}`),
    mes !== atual && botao('Voltar ao mês atual', () => verMes(atual), 'link bloco'),
    el('div', { class: 'resumo' },
      cartao('entradas', 'Entradas', resumo.entradas, 'positivo'),
      cartao('saidas', 'Saídas', resumo.saidas, 'negativo'),
      cartao('investido', 'Investido', resumo.aplicado - resumo.resgatado, 'investido')),
    el('h2', {}, 'Movimentações'),
    itens.length
      ? el('div', { class: 'caixa' }, itens.map((m) => linhaDeMovimento(contexto, estado, m, aqui)))
      : el('div', { class: 'caixa vazio' }, 'Nenhuma movimentação neste mês. Toque em "+ Adicionar movimentação" para lançar a primeira.'),
    botao('+ Adicionar movimentação', () => contexto.ir('movimento', { mes, voltar: aqui }), 'adicionar'),
  ]));
}
