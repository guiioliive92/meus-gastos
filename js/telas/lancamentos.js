import { el, topo, nomeDoSegmento } from './base.js';
import { lancamentosDoCiclo } from '../modelo.js';
import { formatarData } from '../ciclo.js';
import { formatarValor } from '../dinheiro.js';
import { rotuloDoCiclo } from './ciclo.js';

export function desenhar(raiz, contexto, parametros) {
  const estado = contexto.estado();
  const { cicloId, segmentoId, voltar } = parametros;
  const itens = lancamentosDoCiclo(estado, cicloId)
    .filter((l) => !segmentoId || l.segmentoId === segmentoId);
  const soma = itens.reduce((s, l) => s + l.centavos, 0);

  const linha = (l) => {
    const segmento = nomeDoSegmento(estado, l.segmentoId);
    const ativa = l.recorrencia && estado.recorrencias.find((r) => r.id === l.recorrencia.id)?.ativa;
    const detalhes = [
      l.parcela?.emAndamento ? 'em andamento' : formatarData(l.data),
      segmento,
    ].join(' · ');
    return el('button', {
      type: 'button',
      class: 'linha',
      onclick: () => contexto.ir('formulario', { id: l.id, voltar: { tela: 'lancamentos', parametros } }),
    },
    el('span', { class: 'linha-topo' }, el('span', {}, l.descricao || segmento), el('b', {}, formatarValor(l.centavos))),
    el('span', { class: 'suave' }, detalhes,
      l.parcela && el('span', { class: 'etiqueta' }, `${l.parcela.numero}/${l.parcela.total}`),
      ativa && el('span', { class: 'etiqueta' }, 'recorrente')));
  };

  raiz.append(
    topo(segmentoId ? nomeDoSegmento(estado, segmentoId) : 'Todos os lançamentos',
      () => contexto.ir(voltar.tela, voltar.parametros)),
    el('p', { class: 'suave centro' }, `Ciclo ${rotuloDoCiclo(cicloId)} · ${formatarValor(soma)}`),
    itens.length
      ? el('div', { class: 'caixa' }, itens.map(linha))
      : el('div', { class: 'caixa vazio' }, 'Nenhum lançamento aqui.'),
  );
}
