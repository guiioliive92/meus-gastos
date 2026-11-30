import { el, botao, visiveis } from './base.js';
import { cicloAtual, cicloDaData, somarCiclos, periodo, situacao, formatarData } from '../ciclo.js';
import { totalDoCiclo, totaisPorSegmento } from '../modelo.js';
import { formatarValor } from '../dinheiro.js';
import { sugerirBackup } from '../backup.js';

export const rotuloDoCiclo = (id) => {
  const { inicio, fim } = periodo(id);
  return `${formatarData(inicio).slice(0, 5)} – ${formatarData(fim).slice(0, 5)}`;
};

export function desenhar(raiz, contexto, parametros = {}) {
  const estado = contexto.estado();
  const hoje = contexto.hoje();
  const atual = cicloAtual(hoje);
  const id = parametros.cicloId || atual;
  // Voltar ao ciclo atual deixa de fixar o ciclo, para acompanhar a virada do dia 15.
  const verCiclo = (alvo) => contexto.ir('ciclo', alvo === atual ? {} : { cicloId: alvo });
  const aqui = { tela: 'ciclo', parametros };

  let legenda = situacao(id, hoje);
  if (id > atual) legenda = id === somarCiclos(atual, 1) ? 'Próximo ciclo' : 'Ciclo futuro';

  const totais = totaisPorSegmento(estado, id);
  const maior = totais[0]?.centavos ?? 0;
  const proximo = somarCiclos(atual, 1);

  const segmentos = totais.map(({ segmento, centavos }) => el('button', {
    type: 'button',
    class: 'linha',
    onclick: () => contexto.ir('lancamentos', { cicloId: id, segmentoId: segmento.id, voltar: aqui }),
  },
  el('span', { class: 'linha-topo' }, el('span', {}, `${segmento.nome} ›`), el('b', {}, formatarValor(centavos))),
  el('span', { class: 'barra' }, el('i', { style: `width:${Math.max(2, Math.round((centavos / maior) * 100))}%` }))));

  raiz.append(...visiveis([
    el('nav', { class: 'menu' },
      botao('Histórico', () => contexto.ir('historico'), 'link'),
      botao('Ajustes', () => contexto.ir('ajustes'), 'link')),
    el('div', { class: 'seletor' },
      el('button', { type: 'button', class: 'seta', 'aria-label': 'Ciclo anterior', onclick: () => verCiclo(somarCiclos(id, -1)) }, '‹'),
      el('span', {}, `Ciclo ${rotuloDoCiclo(id)}`),
      el('button', { type: 'button', class: 'seta', 'aria-label': 'Ciclo seguinte', onclick: () => verCiclo(somarCiclos(id, 1)) }, '›')),
    el('p', { class: 'total' }, formatarValor(totalDoCiclo(estado, id))),
    el('p', { class: 'suave centro' }, legenda),
    id !== atual && botao('Voltar ao ciclo atual', () => verCiclo(atual), 'link bloco'),
    id === atual && cicloDaData(hoje) !== atual && botao(
      `Próximo ciclo: ${formatarValor(totalDoCiclo(estado, proximo))} ›`, () => verCiclo(proximo), 'aviso'),
    id === atual && sugerirBackup(estado, hoje) && botao(
      'Faça um backup dos seus gastos ›', () => contexto.ir('ajustes'), 'aviso'),
    totais.length
      ? el('div', { class: 'caixa' }, segmentos)
      : el('div', { class: 'caixa vazio' }, estado.lancamentos.length
        ? 'Nenhum gasto neste ciclo.'
        : 'Nenhum gasto ainda. Toque em "+ Adicionar gasto" para lançar o primeiro.'),
    totais.length > 0 && botao('Ver todos os lançamentos',
      () => contexto.ir('lancamentos', { cicloId: id, segmentoId: null, voltar: aqui }), 'link bloco'),
    botao('+ Adicionar gasto', () => contexto.ir('formulario', { voltar: aqui }), 'adicionar'),
  ]));
}
