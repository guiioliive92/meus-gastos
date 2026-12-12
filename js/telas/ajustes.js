import { el, botao, topo } from './base.js';
import { umaVez } from '../envio.js';
import { criarSegmento, renomearSegmento, apagarSegmento, definirLimite, moverSegmento } from '../modelo.js';
import { alca, tornarOrdenavel } from './arrastar.js';
import { lerValor } from '../dinheiro.js';
import { secaoDeBackup } from './backup.js';
import { secaoDePin } from './seguranca.js';
import { secaoDeTema } from './aparencia.js';

export function desenhar(raiz, contexto, parametros = {}) {
  const estado = contexto.estado();
  const erro = el('p', { class: 'erro', role: 'alert' });

  const executar = umaVez(async (acao) => {
    erro.textContent = '';
    try {
      await acao();
    } catch (falha) {
      erro.textContent = falha.message;
      erro.scrollIntoView({ block: 'nearest' });
    }
  });
  const aplicarERedesenhar = async (operacao, extra = {}) => {
    if (await contexto.aplicar(operacao)) contexto.ir('ajustes', extra);
  };

  function linhaDeSegmento(segmento) {
    const nome = el('input', { type: 'text', maxlength: '30', 'aria-label': `Nome do segmento ${segmento.nome}` });
    nome.value = segmento.nome;
    const emUso = [...estado.lancamentos, ...estado.recorrencias].some((x) => x.segmentoId === segmento.id);
    const destino = el('select', { 'aria-label': 'Segmento de destino' },
      estado.segmentos.filter((s) => s.id !== segmento.id).map((s) => el('option', { value: s.id }, s.nome)));
    const escolha = el('div', { class: 'escolha', hidden: true },
      el('p', { class: 'suave' }, `Há gastos em "${segmento.nome}". Mover para:`),
      destino,
      botao('Mover e apagar', () => executar(() => aplicarERedesenhar((e) => apagarSegmento(e, segmento.id, destino.value))), 'botao perigo'),
      botao('Cancelar', () => { escolha.hidden = true; }, 'link bloco'));

    return el('div', { class: 'segmento', 'data-id': segmento.id },
      el('div', { class: 'segmento-linha' },
        alca(segmento.id, segmento.nome),
        nome,
        botao('Salvar', () => executar(() => aplicarERedesenhar((e) => renomearSegmento(e, segmento.id, nome.value))), 'link'),
        botao('Apagar', () => {
          if (emUso && estado.segmentos.length > 1) {
            escolha.hidden = false;
            return;
          }
          executar(async () => {
            if (!confirm(`Apagar o segmento "${segmento.nome}"?`)) return;
            await aplicarERedesenhar((e) => apagarSegmento(e, segmento.id));
          });
        }, 'link vermelho')),
      escolha);
  }

  const novoNome = el('input', { type: 'text', maxlength: '30', placeholder: 'Novo segmento', 'aria-label': 'Novo segmento' });

  const limite = estado.limiteCentavos ?? null;
  const campoLimite = el('input', { type: 'text', inputmode: 'decimal', placeholder: 'Ex.: 3000,00', 'aria-label': 'Limite de gastos por ciclo' });
  if (limite) campoLimite.value = (limite / 100).toFixed(2).replace('.', ',');
  const salvarLimite = () => executar(() => {
    const digitado = campoLimite.value.trim();
    return aplicarERedesenhar((e) => definirLimite(e, digitado ? lerValor(digitado) : null));
  });

  // Lista de segmentos ordenável pela alça; a nova ordem é salva ao soltar.
  const listaDeSegmentos = el('div', { class: 'caixa' }, estado.segmentos.map(linhaDeSegmento));
  tornarOrdenavel(listaDeSegmentos, (de, para) => {
    const { id } = estado.segmentos[de];
    executar(() => aplicarERedesenhar((e) => moverSegmento(e, id, para), { manterRolagem: true, foco: id }));
  });

  raiz.append(
    topo('Ajustes do cartão', () => contexto.ir('ciclo')),
    erro,
    el('h2', {}, 'Limite do ciclo'),
    el('p', { class: 'suave' }, 'Quanto você quer gastar, no máximo, em cada ciclo. Deixe vazio para não usar limite.'),
    el('div', { class: 'segmento-linha' },
      campoLimite,
      botao('Salvar', salvarLimite, 'link')),
    el('h2', {}, 'Segmentos'),
    el('p', { class: 'suave' }, 'Segure ⠿ e arraste para mudar a ordem.'),
    listaDeSegmentos,
    el('div', { class: 'segmento-linha' },
      novoNome,
      botao('Adicionar', () => executar(() => aplicarERedesenhar((e) => criarSegmento(e, novoNome.value))), 'link')),
    ...secaoDePin(contexto, executar, 'ajustes'),
    ...secaoDeTema(),
    ...secaoDeBackup(contexto, executar, 'ajustes', 'ciclo'),
  );
  // Depois de mover pelo teclado, o foco volta para a alça do mesmo item.
  if (parametros.foco) raiz.querySelector(`.alca[data-id="${CSS.escape(parametros.foco)}"]`)?.focus({ preventScroll: true });
}
