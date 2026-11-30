import { cicloDaData, somarCiclos, dataNoCiclo } from './ciclo.js';
import {
  novoId, validarDados, criarLancamento, buscarLancamento, aplicarMudancas, trocarLancamento, apagarLancamento,
} from './modelo.js';

const novaRecorrencia = (l, geradaAte) => ({
  id: novoId(),
  ativa: true,
  dia: Number(l.data.slice(8)),
  centavos: l.centavos,
  segmentoId: l.segmentoId,
  descricao: l.descricao,
  geradaAte,
});

export function adicionarRecorrente(e, dados) {
  validarDados(e, dados);
  const base = criarLancamento(dados);
  const recorrencia = novaRecorrencia(base, base.cicloId);
  const lancamento = { ...base, recorrencia: { id: recorrencia.id, cicloOrigem: base.cicloId } };
  return {
    ...e,
    lancamentos: [...e.lancamentos, lancamento],
    recorrencias: [...e.recorrencias, recorrencia],
  };
}

export function tornarRecorrente(e, id) {
  const alvo = buscarLancamento(e, id);
  if (alvo.parcela) throw new Error('Uma compra parcelada não pode ser recorrente.');
  const anterior = alvo.recorrencia && e.recorrencias.find((r) => r.id === alvo.recorrencia.id);
  if (anterior?.ativa) throw new Error('Este gasto já é recorrente.');

  const origem = alvo.recorrencia ? alvo.recorrencia.cicloOrigem : cicloDaData(alvo.data);
  // Se restaram repetições da recorrência antiga, a nova começa depois da última delas.
  const jaCobertos = alvo.recorrencia
    ? e.lancamentos.filter((l) => l.recorrencia?.id === alvo.recorrencia.id).map((l) => l.recorrencia.cicloOrigem)
    : [];
  const geradaAte = [origem, ...jaCobertos].sort().at(-1);
  const recorrencia = novaRecorrencia(alvo, geradaAte);
  const comRecorrencia = trocarLancamento(e, {
    ...alvo, recorrencia: { id: recorrencia.id, cicloOrigem: origem },
  });
  return { ...comRecorrencia, recorrencias: [...e.recorrencias, recorrencia] };
}

// Cria as repetições até o ciclo que já começou na data de hoje.
export function gerarRecorrencias(e, hoje) {
  const limite = cicloDaData(hoje);
  const novos = [];
  const recorrencias = e.recorrencias.map((r) => {
    if (!r.ativa || r.geradaAte >= limite) return r;
    let ciclo = r.geradaAte;
    while (ciclo < limite) {
      ciclo = somarCiclos(ciclo, 1);
      novos.push(criarLancamento({ ...r, data: dataNoCiclo(ciclo, r.dia) }, {
        cicloId: ciclo, recorrencia: { id: r.id, cicloOrigem: ciclo },
      }));
    }
    return { ...r, geradaAte: ciclo };
  });
  if (novos.length === 0) return e;
  return { ...e, recorrencias, lancamentos: [...e.lancamentos, ...novos] };
}

function buscarRecorrente(e, id) {
  const achado = buscarLancamento(e, id);
  if (!achado.recorrencia) throw new Error('Este lançamento não é recorrente.');
  return achado;
}

const ehSeguinte = (l, alvo) => l.recorrencia?.id === alvo.recorrencia.id
  && l.recorrencia.cicloOrigem > alvo.recorrencia.cicloOrigem;

// Data vale só para o escolhido. Os demais campos, quando mudam, valem dele em diante.
export function editarRecorrente(e, id, mudancas) {
  const alvo = buscarRecorrente(e, id);
  const editado = aplicarMudancas(e, alvo, mudancas);
  // Recorrência encerrada: o lançamento é tratado como um gasto comum.
  if (!e.recorrencias.find((r) => r.id === alvo.recorrencia.id)?.ativa) return trocarLancamento(e, editado);
  const alterados = {};
  for (const campo of ['centavos', 'segmentoId', 'descricao']) {
    if (editado[campo] !== alvo[campo]) alterados[campo] = editado[campo];
  }
  return {
    ...e,
    lancamentos: e.lancamentos.map((l) => {
      if (l.id === id) return editado;
      return ehSeguinte(l, alvo) ? { ...l, ...alterados } : l;
    }),
    recorrencias: e.recorrencias.map((r) => (r.id === alvo.recorrencia.id ? { ...r, ...alterados } : r)),
  };
}

export function encerrarRecorrencia(e, id) {
  const alvo = buscarRecorrente(e, id);
  return {
    ...e,
    lancamentos: e.lancamentos.filter((l) => !ehSeguinte(l, alvo)),
    recorrencias: e.recorrencias.map((r) => (r.id === alvo.recorrencia.id ? { ...r, ativa: false } : r)),
  };
}

export function apagarRecorrente(e, id, encerrar) {
  buscarRecorrente(e, id);
  return apagarLancamento(encerrar ? encerrarRecorrencia(e, id) : e, id);
}
