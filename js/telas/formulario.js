import { el, botao, topo, iconeCamera } from './base.js';
import { lerNota } from '../nota.js';
import { umaVez } from '../envio.js';
import { cicloDaData, cicloAtual, somarCiclos } from '../ciclo.js';
import { lerValor } from '../dinheiro.js';
import { adicionarLancamento, editarLancamento, apagarLancamento, moverLancamento } from '../modelo.js';
import { adicionarParcelada, adicionarEmAndamento, editarParcela, moverParcela, apagarCompra } from '../parcelas.js';
import {
  adicionarRecorrente, tornarRecorrente, gerarRecorrencias, editarRecorrente,
  encerrarRecorrencia, apagarRecorrente,
} from '../recorrencia.js';
import { rotuloDoCiclo } from './ciclo.js';

const campo = (rotulo, controle) => el('label', { class: 'campo' }, el('span', {}, rotulo), controle);
const caixaDeMarcar = (rotulo, controle) => el('label', { class: 'marcar' }, controle, el('span', {}, rotulo));
const emReais = (centavos) => (centavos / 100).toFixed(2).replace('.', ',');

export function desenhar(raiz, contexto, parametros) {
  const estado = contexto.estado();
  const hoje = contexto.hoje();
  const voltar = parametros.voltar || { tela: 'ciclo', parametros: {} };
  const sair = () => contexto.ir(voltar.tela, voltar.parametros);
  const lancamento = parametros.id ? estado.lancamentos.find((l) => l.id === parametros.id) : null;
  if (parametros.id && !lancamento) {
    sair();
    return;
  }
  const parcela = lancamento?.parcela;
  const recorrenciaAtiva = Boolean(lancamento?.recorrencia
    && estado.recorrencias.find((r) => r.id === lancamento.recorrencia.id)?.ativa);

  const valor = el('input', { type: 'text', inputmode: 'decimal', placeholder: '0,00', autocomplete: 'off', class: 'valor' });
  const segmento = el('select', {},
    !lancamento && el('option', { value: '' }, 'Escolha…'),
    estado.segmentos.map((s) => el('option', { value: s.id }, s.nome)));
  const data = el('input', { type: 'date' });
  const descricao = el('input', { type: 'text', maxlength: '80', placeholder: 'Opcional' });
  const parcelado = el('input', { type: 'checkbox' });
  const andamento = el('input', { type: 'checkbox' });
  const recorrente = el('input', { type: 'checkbox' });
  const numeroAtual = el('input', { type: 'text', inputmode: 'numeric' });
  const totalParcelas = el('input', { type: 'text', inputmode: 'numeric' });
  const erro = el('p', { class: 'erro', role: 'alert' });

  data.value = lancamento ? lancamento.data : hoje;
  if (lancamento) {
    valor.value = emReais(lancamento.centavos);
    segmento.value = lancamento.segmentoId;
    descricao.value = lancamento.descricao;
    recorrente.checked = recorrenciaAtiva;
  }

  const rotuloValor = el('span', {}, 'Valor (R$)');
  const campoData = campo('Data da compra', data);
  const campoNumero = campo('Parcela atual', numeroAtual);
  const campoTotal = campo('Total de parcelas', totalParcelas);
  const linhaAndamento = caixaDeMarcar('Já está em andamento', andamento);
  const blocoParcelas = el('div', {}, linhaAndamento, el('div', { class: 'dupla' }, campoNumero, campoTotal));

  function atualizarCampos() {
    const emAndamento = parcela ? parcela.emAndamento : parcelado.checked && andamento.checked;
    campoData.hidden = emAndamento;
    if (lancamento) return;
    blocoParcelas.hidden = !parcelado.checked;
    campoNumero.hidden = !andamento.checked;
    recorrente.disabled = parcelado.checked;
    parcelado.disabled = recorrente.checked;
    if (!parcelado.checked) rotuloValor.textContent = 'Valor (R$)';
    else rotuloValor.textContent = andamento.checked ? 'Valor da parcela (R$)' : 'Valor total (R$)';
  }
  for (const controle of [parcelado, andamento, recorrente]) controle.addEventListener('change', atualizarCampos);

  const dadosDigitados = () => {
    if (!segmento.value) throw new Error('Escolha um segmento.');
    return { centavos: lerValor(valor.value), segmentoId: segmento.value, data: data.value, descricao: descricao.value };
  };
  const inteiro = (controle) => (/^\d+$/.test(controle.value.trim()) ? Number(controle.value) : NaN);

  // Um único envio por vez, para qualquer botão desta tela.
  const executar = umaVez(async (acao) => {
    erro.textContent = '';
    try {
      await acao();
    } catch (falha) {
      erro.textContent = falha.message;
      erro.scrollIntoView({ block: 'nearest' });
    }
  });

  async function aplicarESair(operacao) {
    if (await contexto.aplicar(operacao)) sair();
  }

  async function salvarNovo() {
    const dados = dadosDigitados();
    const total = inteiro(totalParcelas);
    const numero = inteiro(numeroAtual);
    let operacao;
    let entrou = cicloDaData(dados.data);
    if (parcelado.checked && andamento.checked) {
      entrou = cicloAtual(hoje);
      operacao = (e) => adicionarEmAndamento(e, dados, numero, total, hoje);
    } else if (parcelado.checked) {
      operacao = (e) => adicionarParcelada(e, dados, total);
    } else if (recorrente.checked) {
      operacao = (e) => gerarRecorrencias(adicionarRecorrente(e, dados), hoje);
    } else {
      operacao = (e) => adicionarLancamento(e, dados);
    }
    if (!(await contexto.aplicar(operacao))) return;
    const exibido = voltar.parametros?.cicloId || cicloAtual(hoje);
    sair();
    if (entrou !== exibido) contexto.avisar(`Salvo no ciclo ${rotuloDoCiclo(entrou)}.`);
  }

  async function salvarEdicao() {
    const dados = dadosDigitados();
    if (parcela?.emAndamento) delete dados.data;
    const { id } = lancamento;
    const encerrar = recorrenciaAtiva && !recorrente.checked;
    if (encerrar && !confirm('Remover a recorrência? As repetições dos ciclos seguintes a este serão apagadas.')) return;
    await aplicarESair((e) => {
      if (parcela) return editarParcela(e, id, dados);
      let novo = lancamento.recorrencia ? editarRecorrente(e, id, dados) : editarLancamento(e, id, dados);
      if (encerrar) novo = encerrarRecorrencia(novo, id);
      else if (!recorrenciaAtiva && recorrente.checked) novo = tornarRecorrente(novo, id);
      return gerarRecorrencias(novo, hoje);
    });
  }

  const mover = (passo) => executar(async () => {
    const destino = somarCiclos(lancamento.cicloId, passo);
    const aviso = parcela && parcela.numero < parcela.total ? ' As parcelas seguintes vão junto.' : '';
    if (!confirm(`Mover para o ciclo ${rotuloDoCiclo(destino)}?${aviso} Alterações não salvas nesta tela são descartadas.`)) return;
    if (await contexto.aplicar((e) => (parcela ? moverParcela : moverLancamento)(e, lancamento.id, destino))) {
      sair();
      contexto.avisar(`Movido para o ciclo ${rotuloDoCiclo(destino)}.`);
    }
  });

  const escolhaDeApagar = el('div', { class: 'caixa escolha', hidden: true },
    el('p', {}, 'Este gasto é recorrente. O que apagar?'),
    botao('Só este', () => executar(() => aplicarESair((e) => apagarRecorrente(e, lancamento.id, false))), 'botao perigo'),
    botao('Este e encerrar a recorrência', () => executar(async () => {
      if (!confirm('Apagar este lançamento, as repetições seguintes e encerrar a recorrência?')) return;
      await aplicarESair((e) => apagarRecorrente(e, lancamento.id, true));
    }), 'botao perigo'),
    botao('Cancelar', () => { escolhaDeApagar.hidden = true; }, 'link bloco'));

  function apagar() {
    if (recorrenciaAtiva) {
      escolhaDeApagar.hidden = false;
      escolhaDeApagar.scrollIntoView({ block: 'nearest' });
      return;
    }
    executar(async () => {
      if (parcela) {
        const quantas = contexto.estado().lancamentos.filter((l) => l.parcela?.grupoId === parcela.grupoId).length;
        if (!confirm(`Apagar a compra inteira? As ${quantas} parcelas lançadas serão apagadas, inclusive as de ciclos anteriores.`)) return;
        await aplicarESair((e) => apagarCompra(e, parcela.grupoId));
      } else {
        if (!confirm('Apagar este lançamento?')) return;
        await aplicarESair((e) => apagarLancamento(e, lancamento.id));
      }
    });
  }

  // "Ler a nota": tira a foto, lê o texto no aparelho e preenche o formulário para conferir.
  const statusDaNota = el('p', { class: 'suave', role: 'status' });
  const foto = el('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true });
  const botaoNota = el('button', { type: 'button', class: 'botao ler-nota', onclick: () => foto.click() },
    iconeCamera(), el('span', {}, 'Ler a nota'));
  foto.addEventListener('change', () => executar(async () => {
    const [arquivo] = foto.files;
    foto.value = '';
    if (!arquivo) return;
    botaoNota.disabled = true;
    statusDaNota.textContent = 'Lendo a nota…';
    try {
      const { lerTextoDaFoto } = await import('../ocr.js');
      const texto = await lerTextoDaFoto(arquivo, (p) => { statusDaNota.textContent = `Lendo a nota… ${p}%`; });
      const lido = lerNota(texto, hoje, estado.segmentos);
      if (lido.centavos) valor.value = emReais(lido.centavos);
      if (lido.data) data.value = lido.data;
      if (lido.loja && !descricao.value.trim()) descricao.value = lido.loja;
      if (lido.segmentoId && !segmento.value) segmento.value = lido.segmentoId;
      const achou = [lido.centavos && 'valor', lido.data && 'data', lido.loja && 'loja'].filter(Boolean);
      statusDaNota.textContent = achou.length
        ? `Li ${achou.join(', ').replace(/, ([^,]*)$/, ' e $1')} da nota. Confira antes de salvar.`
        : 'Não consegui ler os dados. Tente com mais luz e a nota esticada, ou preencha à mão.';
    } catch (falha) {
      statusDaNota.textContent = '';
      throw falha;
    } finally {
      botaoNota.disabled = false;
    }
  }));
  const blocoNota = el('div', {}, botaoNota, foto, statusDaNota);

  let explicacao = null;
  if (parcela) explicacao = `Parcela ${parcela.numero} de ${parcela.total}. Descrição e segmento valem para todas; o valor, só para esta.`;
  else if (recorrenciaAtiva) explicacao = 'Gasto recorrente. Valor, segmento e descrição valem deste em diante; a data, só para este.';

  const formulario = el('form', { novalidate: true },
    explicacao && el('p', { class: 'suave' }, explicacao),
    !lancamento && blocoNota,
    el('label', { class: 'campo' }, rotuloValor, valor),
    campo('Segmento', segmento),
    campoData,
    campo('Descrição', descricao),
    !lancamento && caixaDeMarcar('Compra parcelada', parcelado),
    !lancamento && blocoParcelas,
    !parcela && caixaDeMarcar('Compra recorrente', recorrente),
    erro,
    el('button', { type: 'submit', class: 'botao principal' }, 'Salvar'));

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    executar(lancamento ? salvarEdicao : salvarNovo);
  });

  raiz.append(
    topo(lancamento ? 'Editar gasto' : 'Novo gasto', sair),
    formulario,
    ...(lancamento ? [
      el('p', { class: 'suave centro' }, `Está no ciclo ${rotuloDoCiclo(lancamento.cicloId)}`),
      el('div', { class: 'dupla' },
        botao('← Ciclo anterior', () => mover(-1)),
        botao('Ciclo seguinte →', () => mover(1))),
      botao('Apagar', apagar, 'botao perigo'),
      escolhaDeApagar,
    ] : []),
  );
  atualizarCampos();
}
