// Dinheiro em conta: entradas, saídas e investimentos, organizados por mês do calendário.
// Operações puras: cada uma devolve um novo Estado.
import { novoId, dataValida, centavosValidos, moverNaLista } from './modelo.js';

export const TIPOS = {
  entrada: 'Entrada',
  saida: 'Saída',
  aplicacao: 'Investimento',
  resgate: 'Resgate',
};

const NOMES_DOS_MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

// Categorias das saídas em conta, separadas dos segmentos do cartão.
// Ids fixos: estados sem a lista usam estas, sem precisar gravar nada.
export const CATEGORIAS_INICIAIS = [
  { id: 'conta-moradia', nome: 'Moradia' },
  { id: 'conta-contas', nome: 'Contas' },
  { id: 'conta-fatura', nome: 'Fatura do cartão' },
  { id: 'conta-outros', nome: 'Outros' },
];

// Estados antigos não têm as listas: tratar como vazia / iniciais.
export const movimentos = (e) => e.movimentos ?? [];
export const categorias = (e) => e.categoriasConta ?? CATEGORIAS_INICIAIS;
export const nomeDaCategoria = (e, id) => categorias(e).find((c) => c.id === id)?.nome ?? 'Sem categoria';

function nomeLivre(e, nome, ignorarId = null) {
  const limpo = String(nome).trim();
  if (!limpo) throw new Error('Digite o nome da categoria.');
  const normal = limpo.toLocaleLowerCase('pt-BR');
  if (categorias(e).some((c) => c.id !== ignorarId && c.nome.toLocaleLowerCase('pt-BR') === normal)) {
    throw new Error('Já existe uma categoria com esse nome.');
  }
  return limpo;
}

export function criarCategoria(e, nome) {
  return { ...e, categoriasConta: [...categorias(e), { id: novoId(), nome: nomeLivre(e, nome) }] };
}

export function renomearCategoria(e, id, nome) {
  const limpo = nomeLivre(e, nome, id);
  return { ...e, categoriasConta: categorias(e).map((c) => (c.id === id ? { ...c, nome: limpo } : c)) };
}

// Ordem das categorias de saída: vale nos Ajustes e no campo Categoria.
export function moverCategoria(e, id, posicao) {
  return { ...e, categoriasConta: moverNaLista(categorias(e), id, posicao) };
}

export const categoriaEmUso = (e, id) => movimentos(e).some((m) => m.categoriaId === id);

// Saídas da categoria apagada vão para destinoId.
export function apagarCategoria(e, id, destinoId = null) {
  if (categorias(e).length === 1) throw new Error('É preciso manter pelo menos uma categoria.');
  const destinoValido = destinoId !== id && categorias(e).some((c) => c.id === destinoId);
  if (categoriaEmUso(e, id) && !destinoValido) throw new Error('Escolha para qual categoria as saídas vão.');
  return {
    ...e,
    categoriasConta: categorias(e).filter((c) => c.id !== id),
    movimentos: movimentos(e).map((m) => (m.categoriaId === id ? { ...m, categoriaId: destinoId } : m)),
  };
}

export const mesDaData = (iso) => iso.slice(0, 7);

export function somarMeses(mes, n) {
  const [ano, m] = mes.split('-').map(Number);
  const indice = ano * 12 + (m - 1) + n;
  return `${Math.floor(indice / 12)}-${String((indice % 12) + 1).padStart(2, '0')}`;
}

export function nomeDoMes(mes) {
  const [ano, m] = mes.split('-').map(Number);
  return `${NOMES_DOS_MESES[m - 1]} de ${ano}`;
}

export function validarMovimento(e, dados) {
  if (!TIPOS[dados.tipo]) throw new Error('Escolha o tipo.');
  if (!centavosValidos(dados.centavos)) throw new Error('Digite um valor maior que zero.');
  if (!dataValida(dados.data)) throw new Error('Informe uma data válida.');
  if (typeof dados.descricao !== 'string') throw new Error('Descrição inválida.');
  if (dados.tipo === 'saida' && !categorias(e).some((c) => c.id === dados.categoriaId)) {
    throw new Error('Escolha uma categoria.');
  }
}

function montar(e, dados, id) {
  validarMovimento(e, dados);
  return {
    id,
    tipo: dados.tipo,
    centavos: dados.centavos,
    data: dados.data,
    descricao: dados.descricao.trim(),
    categoriaId: dados.tipo === 'saida' ? dados.categoriaId : null,
  };
}

export function adicionarMovimento(e, dados) {
  return { ...e, movimentos: [...movimentos(e), montar(e, dados, novoId())] };
}

export function buscarMovimento(e, id) {
  const achado = movimentos(e).find((m) => m.id === id);
  if (!achado) throw new Error('Movimentação não encontrada.');
  return achado;
}

export function editarMovimento(e, id, dados) {
  buscarMovimento(e, id);
  const novo = montar(e, dados, id);
  return { ...e, movimentos: movimentos(e).map((m) => (m.id === id ? novo : m)) };
}

export function apagarMovimento(e, id) {
  buscarMovimento(e, id);
  return { ...e, movimentos: movimentos(e).filter((m) => m.id !== id) };
}

export function movimentosDoMes(e, mes) {
  return movimentos(e)
    .filter((m) => mesDaData(m.data) === mes)
    .sort((a, b) => b.data.localeCompare(a.data));
}

// Grupos das telas de detalhe (cartões da tela Dinheiro).
export const GRUPOS = {
  entradas: { titulo: 'Entradas', tipos: ['entrada'], vazio: 'Nenhuma entrada neste mês.' },
  saidas: { titulo: 'Saídas', tipos: ['saida'], vazio: 'Nenhuma saída neste mês.' },
  investido: { titulo: 'Investido', tipos: ['aplicacao', 'resgate'], vazio: 'Nenhum investimento ou resgate neste mês.' },
};

export const movimentosDoGrupo = (e, mes, grupo) => movimentosDoMes(e, mes)
  .filter((m) => GRUPOS[grupo].tipos.includes(m.tipo));

// Saídas do mês somadas por categoria, da maior para a menor.
export function totaisPorCategoria(e, mes) {
  const somas = new Map();
  for (const m of movimentosDoMes(e, mes).filter((x) => x.tipo === 'saida')) {
    somas.set(m.categoriaId ?? null, (somas.get(m.categoriaId ?? null) ?? 0) + m.centavos);
  }
  return [...somas].map(([id, centavos]) => ({ id, nome: nomeDaCategoria(e, id), centavos }))
    .sort((a, b) => b.centavos - a.centavos);
}

// Quanto cada tipo muda o dinheiro em conta.
const efeitoNaConta = { entrada: 1, saida: -1, aplicacao: -1, resgate: 1 };

export function resumoDoMes(e, mes) {
  const soma = (tipo) => movimentosDoMes(e, mes)
    .filter((m) => m.tipo === tipo).reduce((s, m) => s + m.centavos, 0);
  const entradas = soma('entrada');
  const saidas = soma('saida');
  const aplicado = soma('aplicacao');
  const resgatado = soma('resgate');
  return { entradas, saidas, aplicado, resgatado, sobra: entradas - saidas - aplicado + resgatado };
}

// Dinheiro que já estava em conta antes das movimentações; null = nenhum.
export function definirSaldoInicial(e, centavos) {
  if (centavos !== null && !centavosValidos(centavos)) throw new Error('Digite um valor maior que zero.');
  return { ...e, saldoInicialCentavos: centavos };
}

// Saldo acumulado até o fim do mês informado: saldo inicial + movimentações até ele.
export function saldoAte(e, mes) {
  return movimentos(e)
    .filter((m) => mesDaData(m.data) <= mes)
    .reduce((s, m) => s + efeitoNaConta[m.tipo] * m.centavos, e.saldoInicialCentavos ?? 0);
}

// Total investido até o fim do mês: aplicações menos resgates.
export function investidoAte(e, mes) {
  return movimentos(e)
    .filter((m) => mesDaData(m.data) <= mes && (m.tipo === 'aplicacao' || m.tipo === 'resgate'))
    .reduce((s, m) => s + (m.tipo === 'aplicacao' ? m.centavos : -m.centavos), 0);
}
