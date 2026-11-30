import { el, topo } from './base.js';
import { cicloAtual } from '../ciclo.js';
import { ciclosComLancamentos, totalDoCiclo } from '../modelo.js';
import { formatarValor } from '../dinheiro.js';
import { rotuloDoCiclo } from './ciclo.js';

export function desenhar(raiz, contexto) {
  const estado = contexto.estado();
  const atual = cicloAtual(contexto.hoje());
  const anteriores = ciclosComLancamentos(estado).filter((id) => id < atual);

  raiz.append(
    topo('Histórico', () => contexto.ir('ciclo')),
    anteriores.length
      ? el('div', { class: 'caixa' }, anteriores.map((id) => el('button', {
        type: 'button', class: 'linha', onclick: () => contexto.ir('ciclo', { cicloId: id }),
      },
      el('span', { class: 'linha-topo' },
        el('span', {}, `${rotuloDoCiclo(id)} · ${id.slice(0, 4)} ›`),
        el('b', {}, formatarValor(totalDoCiclo(estado, id)))))))
      : el('div', { class: 'caixa vazio' }, 'Os ciclos fechados aparecem aqui.'),
  );
}
