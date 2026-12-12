// Detalhe de um grupo da tela Dinheiro: Entradas, Saídas ou Investido, mês a mês.
import { el, topo, visiveis } from './base.js';
import { formatarValor } from '../dinheiro.js';
import {
  GRUPOS, mesDaData, nomeDoMes, movimentosDoGrupo, totaisPorCategoria, investidoAte,
} from '../conta.js';
import { linhaDeMovimento, seletorDeMes } from './dinheiro.js';

const CLASSE_DO_TOTAL = { entradas: 'positivo', saidas: 'negativo', investido: 'investido' };

export function desenhar(raiz, contexto, parametros) {
  const estado = contexto.estado();
  const atual = mesDaData(contexto.hoje());
  const { grupo } = parametros;
  const mes = parametros.mes || atual;
  const { titulo, vazio } = GRUPOS[grupo];
  const aqui = { tela: 'detalheDinheiro', parametros };
  const verMes = (alvo) => contexto.ir('detalheDinheiro', { grupo, mes: alvo });
  const voltar = () => contexto.ir('dinheiro', mes === atual ? {} : { mes });

  const itens = movimentosDoGrupo(estado, mes, grupo);
  // Investido: aplicações menos resgates do mês. Os outros: soma simples.
  const total = itens.reduce((s, m) => s + (m.tipo === 'resgate' ? -m.centavos : m.centavos), 0);

  let extra = null;
  if (grupo === 'saidas' && itens.length) {
    const categorias = totaisPorCategoria(estado, mes);
    const maior = categorias[0].centavos;
    extra = el('div', { class: 'caixa' }, categorias.map(({ nome, centavos }) => el('div', { class: 'linha' },
      el('span', { class: 'linha-topo' }, el('span', {}, nome), el('b', {}, formatarValor(centavos))),
      el('span', { class: 'barra barra-saida' },
        el('i', { style: `width:${Math.max(2, Math.round((centavos / maior) * 100))}%` })))));
  }
  if (grupo === 'investido') {
    const acumulado = investidoAte(estado, mes);
    extra = el('div', { class: 'caixa' }, el('div', { class: 'linha' }, el('span', { class: 'linha-topo' },
      el('span', {}, mes === atual ? 'Total investido até agora' : `Total investido até o fim de ${nomeDoMes(mes).toLowerCase()}`),
      el('b', { class: 'investido' }, formatarValor(acumulado)))));
  }

  raiz.append(...visiveis([
    topo(titulo, voltar),
    seletorDeMes(mes, verMes),
    el('p', { class: `total ${CLASSE_DO_TOTAL[grupo]}` }, formatarValor(total)),
    el('p', { class: 'suave centro' }, `${titulo} em ${nomeDoMes(mes).toLowerCase()}`),
    extra,
    el('h2', {}, grupo === 'investido' ? 'Investimentos e resgates' : titulo),
    itens.length
      ? el('div', { class: 'caixa' }, itens.map((m) => linhaDeMovimento(contexto, estado, m, aqui)))
      : el('div', { class: 'caixa vazio' }, vazio),
  ]));
}
