import { el, botao, visiveis } from './base.js';
import { formatarData } from '../ciclo.js';
import { formatarValor } from '../dinheiro.js';
import {
  TIPOS, nomeDaCategoria, mesDaData, somarMeses, nomeDoMes, movimentosDoMes, resumoDoMes, saldoAte, investidoAte,
} from '../conta.js';

// Sinal e cor de cada tipo, do ponto de vista do dinheiro em conta.
const APARENCIA = {
  entrada: { sinal: '+', classe: 'positivo' },
  saida: { sinal: '−', classe: 'negativo' },
  aplicacao: { sinal: '', classe: 'investido' },
  resgate: { sinal: '+', classe: 'positivo' },
};

export function desenhar(raiz, contexto, parametros = {}) {
  const estado = contexto.estado();
  const atual = mesDaData(contexto.hoje());
  const mes = parametros.mes || atual;
  // Voltar ao mês atual deixa de fixar o mês, para acompanhar a virada.
  const verMes = (alvo) => contexto.ir('dinheiro', alvo === atual ? {} : { mes: alvo });
  const aqui = { tela: 'dinheiro', parametros };

  const saldo = saldoAte(estado, mes);
  const resumo = resumoDoMes(estado, mes);
  const investidoNoMes = resumo.aplicado - resumo.resgatado;
  const itens = movimentosDoMes(estado, mes);

  const linha = (m) => {
    const { sinal, classe } = APARENCIA[m.tipo];
    const detalhes = [formatarData(m.data), TIPOS[m.tipo],
      m.tipo === 'saida' && nomeDaCategoria(estado, m.categoriaId)].filter(Boolean).join(' · ');
    return el('button', {
      type: 'button',
      class: 'linha',
      onclick: () => contexto.ir('movimento', { id: m.id, voltar: aqui }),
    },
    el('span', { class: 'linha-topo' },
      el('span', {}, m.descricao || TIPOS[m.tipo]),
      el('b', { class: classe }, `${sinal} ${formatarValor(m.centavos)}`.trim())),
    el('span', { class: 'suave' }, detalhes));
  };

  raiz.append(...visiveis([
    el('nav', { class: 'menu' },
      el('span', {}),
      botao('Ajustes', () => contexto.ir('ajustesDinheiro'), 'link')),
    el('div', { class: 'seletor' },
      el('button', { type: 'button', class: 'seta', 'aria-label': 'Mês anterior', onclick: () => verMes(somarMeses(mes, -1)) }, '‹'),
      el('span', {}, nomeDoMes(mes)),
      el('button', { type: 'button', class: 'seta', 'aria-label': 'Mês seguinte', onclick: () => verMes(somarMeses(mes, 1)) }, '›')),
    el('p', { class: `total${saldo < 0 ? ' negativo' : ''}` }, formatarValor(saldo)),
    el('p', { class: 'suave centro' }, mes === atual ? 'Saldo em conta' : `Saldo no fim de ${nomeDoMes(mes).toLowerCase()}`),
    mes !== atual && botao('Voltar ao mês atual', () => verMes(atual), 'link bloco'),
    el('div', { class: 'resumo' },
      el('div', {}, el('span', {}, 'Entradas'), el('b', { class: 'positivo' }, formatarValor(resumo.entradas))),
      el('div', {}, el('span', {}, 'Saídas'), el('b', { class: 'negativo' }, formatarValor(resumo.saidas))),
      el('div', {}, el('span', {}, 'Investido'), el('b', { class: 'investido' }, formatarValor(investidoNoMes)))),
    el('div', { class: 'caixa' },
      el('div', { class: 'linha' }, el('span', { class: 'linha-topo' },
        el('span', {}, 'Sobrou no mês'),
        el('b', { class: resumo.sobra < 0 ? 'negativo' : 'positivo' }, formatarValor(resumo.sobra)))),
      el('div', { class: 'linha' }, el('span', { class: 'linha-topo' },
        el('span', {}, 'Total investido'),
        el('b', { class: 'investido' }, formatarValor(investidoAte(estado, mes)))))),
    el('h2', {}, 'Movimentações'),
    itens.length
      ? el('div', { class: 'caixa' }, itens.map(linha))
      : el('div', { class: 'caixa vazio' }, 'Nenhuma movimentação neste mês. Toque em "+ Adicionar movimentação" para lançar a primeira.'),
    botao('+ Adicionar movimentação', () => contexto.ir('movimento', { mes, voltar: aqui }), 'adicionar'),
  ]));
}
