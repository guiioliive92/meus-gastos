import { el, botao, topo, visiveis } from './base.js';
import { umaVez } from '../envio.js';
import { lerValor } from '../dinheiro.js';
import {
  TIPOS, categorias, mesDaData, nomeDoMes, adicionarMovimento, editarMovimento, apagarMovimento,
} from '../conta.js';

const campo = (rotulo, controle) => el('label', { class: 'campo' }, el('span', {}, rotulo), controle);
const emReais = (centavos) => (centavos / 100).toFixed(2).replace('.', ',');

const EXEMPLOS = {
  entrada: 'Ex.: Salário',
  saida: 'Ex.: Aluguel',
  aplicacao: 'Ex.: Tesouro Selic',
  resgate: 'Ex.: Resgate CDB',
};

export function desenhar(raiz, contexto, parametros) {
  const estado = contexto.estado();
  const hoje = contexto.hoje();
  const voltar = parametros.voltar || { tela: 'dinheiro', parametros: {} };
  const sair = () => contexto.ir(voltar.tela, voltar.parametros);
  const existente = parametros.id ? (estado.movimentos ?? []).find((m) => m.id === parametros.id) : null;
  if (parametros.id && !existente) {
    sair();
    return;
  }

  let tipo = existente?.tipo ?? 'entrada';
  const valor = el('input', { type: 'text', inputmode: 'decimal', placeholder: '0,00', autocomplete: 'off', class: 'valor' });
  const categoria = el('select', {},
    el('option', { value: '' }, 'Escolha…'),
    categorias(estado).map((c) => el('option', { value: c.id }, c.nome)));
  const data = el('input', { type: 'date' });
  const descricao = el('input', { type: 'text', maxlength: '80' });
  const erro = el('p', { class: 'erro', role: 'alert' });

  // Novo lançamento num mês passado ou futuro começa no dia 1 daquele mês.
  const mesInicial = parametros.mes && parametros.mes !== mesDaData(hoje) ? `${parametros.mes}-01` : hoje;
  data.value = existente ? existente.data : mesInicial;
  if (existente) {
    valor.value = emReais(existente.centavos);
    descricao.value = existente.descricao;
    if (existente.categoriaId) categoria.value = existente.categoriaId;
  }

  const campoCategoria = campo('Categoria', categoria);
  const botoesDeTipo = Object.entries(TIPOS).map(([chave, rotulo]) => el('button', {
    type: 'button',
    'aria-pressed': 'false',
    onclick: () => { tipo = chave; atualizar(); },
  }, rotulo));
  const tipos = el('div', { class: 'tipos', role: 'group', 'aria-label': 'Tipo' }, botoesDeTipo);

  function atualizar() {
    Object.keys(TIPOS).forEach((chave, i) => {
      botoesDeTipo[i].className = chave === tipo ? 'ativo' : '';
      botoesDeTipo[i].setAttribute('aria-pressed', String(chave === tipo));
    });
    campoCategoria.hidden = tipo !== 'saida';
    descricao.placeholder = EXEMPLOS[tipo];
  }

  const executar = umaVez(async (acao) => {
    erro.textContent = '';
    try {
      await acao();
    } catch (falha) {
      erro.textContent = falha.message;
      erro.scrollIntoView({ block: 'nearest' });
    }
  });

  async function salvar() {
    if (tipo === 'saida' && !categoria.value) throw new Error('Escolha uma categoria.');
    const dados = {
      tipo,
      centavos: lerValor(valor.value),
      data: data.value,
      descricao: descricao.value,
      categoriaId: tipo === 'saida' ? categoria.value : null,
    };
    const operacao = existente
      ? (e) => editarMovimento(e, existente.id, dados)
      : (e) => adicionarMovimento(e, dados);
    if (!(await contexto.aplicar(operacao))) return;
    const exibido = voltar.parametros?.mes || mesDaData(hoje);
    sair();
    if (mesDaData(dados.data) !== exibido) contexto.avisar(`Salvo em ${nomeDoMes(mesDaData(dados.data)).toLowerCase()}.`);
  }

  function apagar() {
    executar(async () => {
      if (!confirm('Apagar esta movimentação?')) return;
      if (await contexto.aplicar((e) => apagarMovimento(e, existente.id))) sair();
    });
  }

  const formulario = el('form', { novalidate: true },
    tipos,
    el('label', { class: 'campo' }, el('span', {}, 'Valor (R$)'), valor),
    campoCategoria,
    campo('Data', data),
    campo('Descrição', descricao),
    erro,
    el('button', { type: 'submit', class: 'botao principal' }, 'Salvar'));

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    executar(salvar);
  });

  raiz.append(...visiveis([
    topo(existente ? 'Editar movimentação' : 'Nova movimentação', sair),
    formulario,
    existente && botao('Apagar', apagar, 'botao perigo'),
  ]));
  atualizar();
}
