import { el, botao, topo } from './base.js';
import { umaVez } from '../envio.js';
import { lerValor } from '../dinheiro.js';
import {
  definirSaldoInicial, categorias, categoriaEmUso, criarCategoria, renomearCategoria, apagarCategoria, moverCategoria,
} from '../conta.js';
import { alca, tornarOrdenavel } from './arrastar.js';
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

  const saldoInicial = estado.saldoInicialCentavos ?? null;
  const campoSaldo = el('input', { type: 'text', inputmode: 'decimal', placeholder: 'Ex.: 2500,00', 'aria-label': 'Saldo inicial' });
  if (saldoInicial) campoSaldo.value = (saldoInicial / 100).toFixed(2).replace('.', ',');
  const salvarSaldo = () => executar(async () => {
    const digitado = campoSaldo.value.trim();
    const novo = digitado ? lerValor(digitado) : null;
    if (await contexto.aplicar((e) => definirSaldoInicial(e, novo))) {
      contexto.ir('ajustesDinheiro');
      contexto.avisar(novo ? 'Saldo inicial salvo.' : 'Saldo inicial removido.');
    }
  });

  const aplicarERedesenhar = async (operacao, extra = {}) => {
    if (await contexto.aplicar(operacao)) contexto.ir('ajustesDinheiro', extra);
  };
  const lista = categorias(estado);

  function linhaDeCategoria(categoria) {
    const nome = el('input', { type: 'text', maxlength: '30', 'aria-label': `Nome da categoria ${categoria.nome}` });
    nome.value = categoria.nome;
    const destino = el('select', { 'aria-label': 'Categoria de destino' },
      lista.filter((c) => c.id !== categoria.id).map((c) => el('option', { value: c.id }, c.nome)));
    const escolha = el('div', { class: 'escolha', hidden: true },
      el('p', { class: 'suave' }, `Há saídas em "${categoria.nome}". Mover para:`),
      destino,
      botao('Mover e apagar', () => executar(() => aplicarERedesenhar((e) => apagarCategoria(e, categoria.id, destino.value))), 'botao perigo'),
      botao('Cancelar', () => { escolha.hidden = true; }, 'link bloco'));

    return el('div', { class: 'segmento', 'data-id': categoria.id },
      el('div', { class: 'segmento-linha' },
        alca(categoria.id, categoria.nome),
        nome,
        botao('Salvar', () => executar(() => aplicarERedesenhar((e) => renomearCategoria(e, categoria.id, nome.value))), 'link'),
        botao('Apagar', () => {
          if (categoriaEmUso(estado, categoria.id) && lista.length > 1) {
            escolha.hidden = false;
            return;
          }
          executar(async () => {
            if (!confirm(`Apagar a categoria "${categoria.nome}"?`)) return;
            await aplicarERedesenhar((e) => apagarCategoria(e, categoria.id));
          });
        }, 'link vermelho')),
      escolha);
  }

  const novaCategoria = el('input', { type: 'text', maxlength: '30', placeholder: 'Nova categoria', 'aria-label': 'Nova categoria' });

  // Lista de categorias ordenável pela alça; a nova ordem é salva ao soltar.
  const listaDeCategorias = el('div', { class: 'caixa' }, lista.map(linhaDeCategoria));
  tornarOrdenavel(listaDeCategorias, (de, para) => {
    const { id } = lista[de];
    executar(() => aplicarERedesenhar((e) => moverCategoria(e, id, para), { manterRolagem: true, foco: id }));
  });

  raiz.append(
    topo('Ajustes do dinheiro', () => contexto.ir('dinheiro')),
    erro,
    el('h2', {}, 'Saldo inicial'),
    el('p', { class: 'suave' }, 'Quanto você já tinha em conta antes de começar a lançar as movimentações. Ele entra no saldo de todos os meses. Deixe vazio para não usar.'),
    el('div', { class: 'segmento-linha' },
      campoSaldo,
      botao('Salvar', salvarSaldo, 'link')),
    el('h2', {}, 'Categorias de saída'),
    el('p', { class: 'suave' }, 'Usadas nas saídas em conta. São separadas dos segmentos do cartão. Segure ⠿ e arraste para mudar a ordem.'),
    listaDeCategorias,
    el('div', { class: 'segmento-linha' },
      novaCategoria,
      botao('Adicionar', () => executar(() => aplicarERedesenhar((e) => criarCategoria(e, novaCategoria.value))), 'link')),
    ...secaoDePin(contexto, executar, 'ajustesDinheiro'),
    ...secaoDeTema(),
    ...secaoDeBackup(contexto, executar, 'ajustesDinheiro', 'dinheiro'),
  );
  if (parametros.foco) raiz.querySelector(`.alca[data-id="${CSS.escape(parametros.foco)}"]`)?.focus({ preventScroll: true });
}
