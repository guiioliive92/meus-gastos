// Operações puras sobre o Estado: cada uma devolve um novo objeto.
import { cicloDaData } from './ciclo.js';

const NOMES_INICIAIS = ['Mercado', 'Alimentação fora', 'Transporte', 'Casa', 'Saúde', 'Lazer', 'Outros'];

export const novoId = () => crypto.randomUUID();

export function estadoInicial() {
  return {
    versao: 1,
    segmentos: NOMES_INICIAIS.map((nome) => ({ id: novoId(), nome })),
    lancamentos: [],
    recorrencias: [],
    ultimoBackupEm: null,
    limiteCentavos: null, // limite de gasto por ciclo; null = sem limite
    movimentos: [], // dinheiro em conta (entradas, saídas, investimentos)
    saldoInicialCentavos: null, // dinheiro em conta antes das movimentações; null = nenhum
  };
}

// Define (ou remove, com null) o limite de gasto de cada ciclo.
export function definirLimite(e, centavos) {
  if (centavos !== null && !centavosValidos(centavos)) throw new Error('Digite um valor maior que zero.');
  return { ...e, limiteCentavos: centavos };
}

export function dataValida(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [a, m, d] = iso.split('-').map(Number);
  const data = new Date(Date.UTC(a, m - 1, d));
  return a >= 2000 && data.getUTCMonth() === m - 1 && data.getUTCDate() === d;
}

export const cicloValido = (id) => typeof id === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(id);

export const centavosValidos = (n) => Number.isSafeInteger(n) && n > 0;

export function validarDados(e, dados) {
  if (!centavosValidos(dados.centavos)) throw new Error('Digite um valor maior que zero.');
  if (!e.segmentos.some((s) => s.id === dados.segmentoId)) throw new Error('Escolha um segmento.');
  if (!dataValida(dados.data)) throw new Error('Informe uma data válida.');
  if (typeof dados.descricao !== 'string') throw new Error('Descrição inválida.');
}

export function criarLancamento(dados, extras = {}) {
  return {
    id: novoId(),
    centavos: dados.centavos,
    segmentoId: dados.segmentoId,
    data: dados.data,
    descricao: dados.descricao.trim(),
    cicloId: cicloDaData(dados.data),
    parcela: null,
    recorrencia: null,
    ...extras,
  };
}

export function buscarLancamento(e, id) {
  const achado = e.lancamentos.find((l) => l.id === id);
  if (!achado) throw new Error('Lançamento não encontrado.');
  return achado;
}

export const trocarLancamento = (e, novo) => ({
  ...e,
  lancamentos: e.lancamentos.map((l) => (l.id === novo.id ? novo : l)),
});

export function adicionarLancamento(e, dados) {
  validarDados(e, dados);
  return { ...e, lancamentos: [...e.lancamentos, criarLancamento(dados)] };
}

// Aplica só os campos de Dados; o ciclo é recalculado apenas se a data mudar de fato.
export function aplicarMudancas(e, lancamento, mudancas) {
  const novo = { ...lancamento };
  for (const campo of ['centavos', 'segmentoId', 'data', 'descricao']) {
    if (mudancas[campo] !== undefined) novo[campo] = mudancas[campo];
  }
  validarDados(e, novo);
  novo.descricao = novo.descricao.trim();
  if (novo.data !== lancamento.data) novo.cicloId = cicloDaData(novo.data);
  return novo;
}

export function editarLancamento(e, id, mudancas) {
  return trocarLancamento(e, aplicarMudancas(e, buscarLancamento(e, id), mudancas));
}

export function apagarLancamento(e, id) {
  buscarLancamento(e, id);
  return { ...e, lancamentos: e.lancamentos.filter((l) => l.id !== id) };
}

export function moverLancamento(e, id, cicloId) {
  if (!cicloValido(cicloId)) throw new Error('Ciclo inválido.');
  return trocarLancamento(e, { ...buscarLancamento(e, id), cicloId });
}

export function lancamentosDoCiclo(e, cicloId) {
  return e.lancamentos
    .filter((l) => l.cicloId === cicloId)
    .sort((a, b) => b.data.localeCompare(a.data));
}

export function totalDoCiclo(e, cicloId) {
  return lancamentosDoCiclo(e, cicloId).reduce((soma, l) => soma + l.centavos, 0);
}

export function totaisPorSegmento(e, cicloId) {
  const itens = lancamentosDoCiclo(e, cicloId);
  return e.segmentos
    .map((segmento) => ({
      segmento,
      centavos: itens.filter((l) => l.segmentoId === segmento.id).reduce((s, l) => s + l.centavos, 0),
    }))
    .filter((t) => t.centavos > 0)
    .sort((a, b) => b.centavos - a.centavos);
}

export function ciclosComLancamentos(e) {
  return [...new Set(e.lancamentos.map((l) => l.cicloId))].sort().reverse();
}

function nomeLivre(e, nome, ignorarId = null) {
  const limpo = String(nome).trim();
  if (!limpo) throw new Error('Digite o nome do segmento.');
  const normal = limpo.toLocaleLowerCase('pt-BR');
  if (e.segmentos.some((s) => s.id !== ignorarId && s.nome.toLocaleLowerCase('pt-BR') === normal)) {
    throw new Error('Já existe um segmento com esse nome.');
  }
  return limpo;
}

export function criarSegmento(e, nome) {
  return { ...e, segmentos: [...e.segmentos, { id: novoId(), nome: nomeLivre(e, nome) }] };
}

export function renomearSegmento(e, id, nome) {
  const limpo = nomeLivre(e, nome, id);
  return { ...e, segmentos: e.segmentos.map((s) => (s.id === id ? { ...s, nome: limpo } : s)) };
}

// Muda a posição de um item numa lista (devolve uma lista nova). Posição fora da lista vai para a ponta.
export function moverNaLista(lista, id, posicao) {
  const de = lista.findIndex((x) => x.id === id);
  if (de < 0) throw new Error('Item não encontrado.');
  const para = Math.max(0, Math.min(lista.length - 1, posicao));
  const nova = lista.filter((x) => x.id !== id);
  nova.splice(para, 0, lista[de]);
  return nova;
}

// Ordem dos segmentos: vale nos Ajustes e no campo Segmento dos formulários.
export function moverSegmento(e, id, posicao) {
  return { ...e, segmentos: moverNaLista(e.segmentos, id, posicao) };
}

export function apagarSegmento(e, id, destinoId = null) {
  if (e.segmentos.length === 1) throw new Error('É preciso manter pelo menos um segmento.');
  const emUso = [...e.lancamentos, ...e.recorrencias].some((x) => x.segmentoId === id);
  const destinoValido = destinoId !== id && e.segmentos.some((s) => s.id === destinoId);
  if (emUso && !destinoValido) throw new Error('Escolha para qual segmento os gastos vão.');
  const trocar = (x) => (x.segmentoId === id ? { ...x, segmentoId: destinoId } : x);
  return {
    ...e,
    segmentos: e.segmentos.filter((s) => s.id !== id),
    lancamentos: e.lancamentos.map(trocar),
    recorrencias: e.recorrencias.map(trocar),
  };
}
