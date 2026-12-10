import { dataValida, cicloValido, centavosValidos } from './modelo.js';
import { cicloDaData, somarCiclos, periodo } from './ciclo.js';
import { CATEGORIAS_INICIAIS } from './conta.js';

// Sugere backup se não houve nenhum desde o último dia 10 que já passou.
export function sugerirBackup(estado, hoje) {
  if (estado.lancamentos.length === 0) return false;
  const ultimoFechamento = periodo(somarCiclos(cicloDaData(hoje), -1)).fim;
  return estado.ultimoBackupEm === null || estado.ultimoBackupEm < ultimoFechamento;
}

export function gerarBackup(estado, hoje) {
  return JSON.stringify({ app: 'gastos', versao: 1, exportadoEm: hoje, estado }, null, 2);
}

const texto = (v) => typeof v === 'string';
const preenchido = (v) => texto(v) && v.length > 0;
const objeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function exigir(condicao) {
  if (!condicao) throw new Error('Este arquivo não é um backup válido deste app.');
}

function idsUnicos(lista) {
  exigir(Array.isArray(lista) && lista.every((x) => objeto(x) && preenchido(x.id)));
  const ids = new Set(lista.map((x) => x.id));
  exigir(ids.size === lista.length);
  return ids;
}

function parcelaValida(p) {
  return objeto(p) && preenchido(p.grupoId) && typeof p.emAndamento === 'boolean'
    && [p.numero, p.total, p.primeira].every(Number.isInteger)
    && p.primeira >= 1 && p.numero >= p.primeira && p.numero <= p.total;
}

export function lerBackup(conteudo) {
  let arquivo;
  try {
    arquivo = JSON.parse(conteudo);
  } catch {
    exigir(false);
  }
  exigir(objeto(arquivo) && arquivo.app === 'gastos' && arquivo.versao === 1);
  const e = arquivo.estado;
  exigir(objeto(e) && e.versao === 1);

  const segmentos = idsUnicos(e.segmentos);
  exigir(segmentos.size > 0 && e.segmentos.every((s) => preenchido(s.nome)));

  const recorrencias = idsUnicos(e.recorrencias);
  exigir(e.recorrencias.every((r) => typeof r.ativa === 'boolean'
    && Number.isInteger(r.dia) && r.dia >= 1 && r.dia <= 31
    && centavosValidos(r.centavos) && segmentos.has(r.segmentoId)
    && texto(r.descricao) && cicloValido(r.geradaAte)));

  idsUnicos(e.lancamentos);
  exigir(e.lancamentos.every((l) => centavosValidos(l.centavos) && segmentos.has(l.segmentoId)
    && dataValida(l.data) && texto(l.descricao) && cicloValido(l.cicloId)
    && (l.parcela === null || parcelaValida(l.parcela))
    && (l.recorrencia === null || (l.parcela === null && objeto(l.recorrencia)
      && recorrencias.has(l.recorrencia.id) && cicloValido(l.recorrencia.cicloOrigem)))));

  exigir(e.ultimoBackupEm === null || dataValida(e.ultimoBackupEm));
  // Backups antigos não têm limite: campo opcional.
  exigir(e.limiteCentavos == null || centavosValidos(e.limiteCentavos));

  // Backups antigos não têm dinheiro em conta: campos opcionais.
  const listaDeCategorias = e.categoriasConta ?? CATEGORIAS_INICIAIS;
  const categorias = idsUnicos(listaDeCategorias);
  exigir(categorias.size > 0 && listaDeCategorias.every((c) => preenchido(c.nome)));
  const movimentos = e.movimentos ?? [];
  idsUnicos(movimentos);
  exigir(movimentos.every((m) => ['entrada', 'saida', 'aplicacao', 'resgate'].includes(m.tipo)
    && centavosValidos(m.centavos) && dataValida(m.data) && texto(m.descricao)
    && (m.tipo === 'saida' ? categorias.has(m.categoriaId) : m.categoriaId == null)));

  exigir(e.saldoInicialCentavos == null || centavosValidos(e.saldoInicialCentavos));

  return {
    ...e,
    limiteCentavos: e.limiteCentavos ?? null,
    movimentos,
    saldoInicialCentavos: e.saldoInicialCentavos ?? null,
  };
}
