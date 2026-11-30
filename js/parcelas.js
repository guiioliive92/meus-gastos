import { cicloAtual, cicloDaData, somarCiclos } from './ciclo.js';
import {
  novoId, validarDados, criarLancamento, buscarLancamento, aplicarMudancas, cicloValido,
} from './modelo.js';

const MAXIMO = 120;

function validarTotal(total) {
  if (!Number.isInteger(total) || total < 2 || total > MAXIMO) {
    throw new Error(`O número de parcelas deve ser de 2 a ${MAXIMO}.`);
  }
}

function criarGrupo(e, dados, { primeira, total, cicloBase, valores, emAndamento }) {
  const grupoId = novoId();
  const parcelas = valores.map((centavos, i) => criarLancamento({ ...dados, centavos }, {
    cicloId: somarCiclos(cicloBase, i),
    parcela: { grupoId, numero: primeira + i, total, primeira, emAndamento },
  }));
  return { ...e, lancamentos: [...e.lancamentos, ...parcelas] };
}

export function adicionarParcelada(e, dados, total) {
  validarDados(e, dados);
  validarTotal(total);
  if (dados.centavos < total) throw new Error('O valor é pequeno demais para esse número de parcelas.');
  const cada = Math.floor(dados.centavos / total);
  const valores = Array(total).fill(cada);
  valores[0] += dados.centavos - cada * total;
  return criarGrupo(e, dados, {
    primeira: 1, total, cicloBase: cicloDaData(dados.data), valores, emAndamento: false,
  });
}

export function adicionarEmAndamento(e, dados, numero, total, hoje) {
  const comData = { ...dados, data: hoje };
  validarDados(e, comData);
  validarTotal(total);
  if (!Number.isInteger(numero) || numero < 1 || numero > total) {
    throw new Error('A parcela atual deve estar entre 1 e o total.');
  }
  return criarGrupo(e, comData, {
    primeira: numero, total, cicloBase: cicloAtual(hoje),
    valores: Array(total - numero + 1).fill(dados.centavos), emAndamento: true,
  });
}

function buscarParcela(e, id) {
  const achada = buscarLancamento(e, id);
  if (!achada.parcela) throw new Error('Este lançamento não é parcelado.');
  return achada;
}

export function editarParcela(e, id, mudancas) {
  const alvo = buscarParcela(e, id);
  const { grupoId, emAndamento } = alvo.parcela;
  const mudouData = mudancas.data !== undefined && mudancas.data !== alvo.data;
  if (mudouData && emAndamento) throw new Error('Compra em andamento não tem data para alterar.');

  return {
    ...e,
    lancamentos: e.lancamentos.map((l) => {
      if (l.parcela?.grupoId !== grupoId) return l;
      const novo = aplicarMudancas(e, l, {
        segmentoId: mudancas.segmentoId,
        descricao: mudancas.descricao,
        data: mudouData ? mudancas.data : undefined,
        centavos: l.id === id ? mudancas.centavos : undefined,
      });
      if (mudouData) {
        novo.cicloId = somarCiclos(cicloDaData(mudancas.data), l.parcela.numero - 1);
      }
      return novo;
    }),
  };
}

function mesesEntre(de, ate) {
  const meses = (id) => Number(id.slice(0, 4)) * 12 + Number(id.slice(5));
  return meses(ate) - meses(de);
}

export function moverParcela(e, id, cicloId) {
  if (!cicloValido(cicloId)) throw new Error('Ciclo inválido.');
  const alvo = buscarParcela(e, id);
  const salto = mesesEntre(alvo.cicloId, cicloId);
  return {
    ...e,
    lancamentos: e.lancamentos.map((l) => (
      l.parcela?.grupoId === alvo.parcela.grupoId && l.parcela.numero >= alvo.parcela.numero
        ? { ...l, cicloId: somarCiclos(l.cicloId, salto) }
        : l
    )),
  };
}

export function apagarCompra(e, grupoId) {
  const restantes = e.lancamentos.filter((l) => l.parcela?.grupoId !== grupoId);
  if (restantes.length === e.lancamentos.length) throw new Error('Compra não encontrada.');
  return { ...e, lancamentos: restantes };
}
