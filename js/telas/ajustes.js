import { el, botao, topo } from './base.js';
import { umaVez } from '../envio.js';
import { formatarData } from '../ciclo.js';
import { criarSegmento, renomearSegmento, apagarSegmento, definirLimite } from '../modelo.js';
import { lerValor } from '../dinheiro.js';
import { gerarRecorrencias } from '../recorrencia.js';
import { gerarBackup, lerBackup } from '../backup.js';

export function desenhar(raiz, contexto) {
  const estado = contexto.estado();
  const hoje = contexto.hoje();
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
  const aplicarERedesenhar = async (operacao) => {
    if (await contexto.aplicar(operacao)) contexto.ir('ajustes');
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

    return el('div', { class: 'segmento' },
      el('div', { class: 'segmento-linha' },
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

  async function exportar() {
    const conteudo = gerarBackup({ ...estado, ultimoBackupEm: hoje }, hoje);
    const arquivo = new File([conteudo], `gastos-backup-${hoje}.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [arquivo] })) {
      try {
        // Precisa ser a primeira espera após o toque, exigência do iPhone.
        await navigator.share({ files: [arquivo] });
      } catch (falha) {
        if (falha.name === 'AbortError') return; // cancelado: não conta como backup
        throw new Error('Não foi possível compartilhar o arquivo.');
      }
    } else {
      const endereco = URL.createObjectURL(arquivo);
      el('a', { href: endereco, download: arquivo.name }).click();
      setTimeout(() => URL.revokeObjectURL(endereco), 1000);
    }
    await aplicarERedesenhar((e) => ({ ...e, ultimoBackupEm: hoje }));
  }

  const seletorDeArquivo = el('input', { type: 'file', accept: '.json,application/json', hidden: true });
  seletorDeArquivo.addEventListener('change', () => executar(async () => {
    const [arquivo] = seletorDeArquivo.files;
    if (!arquivo) return;
    const texto = await arquivo.text();
    seletorDeArquivo.value = '';
    const restaurado = lerBackup(texto);
    const pergunta = `Restaurar este backup, com ${restaurado.lancamentos.length} lançamentos? Todos os dados atuais serão substituídos.`;
    if (!confirm(pergunta)) return;
    if (await contexto.aplicar(() => gerarRecorrencias(restaurado, hoje))) {
      contexto.ir('ciclo');
      contexto.avisar('Backup restaurado.');
    }
  }));

  const limite = estado.limiteCentavos ?? null;
  const campoLimite = el('input', { type: 'text', inputmode: 'decimal', placeholder: 'Ex.: 3000,00', 'aria-label': 'Limite de gastos por ciclo' });
  if (limite) campoLimite.value = (limite / 100).toFixed(2).replace('.', ',');
  const salvarLimite = () => executar(() => {
    const digitado = campoLimite.value.trim();
    return aplicarERedesenhar((e) => definirLimite(e, digitado ? lerValor(digitado) : null));
  });

  raiz.append(
    topo('Ajustes', () => contexto.ir('ciclo')),
    erro,
    el('h2', {}, 'Limite do ciclo'),
    el('p', { class: 'suave' }, 'Quanto você quer gastar, no máximo, em cada ciclo. Deixe vazio para não usar limite.'),
    el('div', { class: 'segmento-linha' },
      campoLimite,
      botao('Salvar', salvarLimite, 'link')),
    el('h2', {}, 'Segmentos'),
    el('div', { class: 'caixa' }, estado.segmentos.map(linhaDeSegmento)),
    el('div', { class: 'segmento-linha' },
      novoNome,
      botao('Adicionar', () => executar(() => aplicarERedesenhar((e) => criarSegmento(e, novoNome.value))), 'link')),
    el('h2', {}, 'Backup'),
    el('p', { class: 'suave' }, estado.ultimoBackupEm
      ? `Último backup: ${formatarData(estado.ultimoBackupEm)}`
      : 'Nenhum backup feito ainda.'),
    el('p', { class: 'suave' }, 'Salve o arquivo no app Arquivos ou no iCloud Drive. Sem um backup, apagar o app apaga os gastos.'),
    botao('Exportar backup', () => executar(exportar), 'botao principal'),
    botao('Restaurar backup', () => seletorDeArquivo.click()),
    seletorDeArquivo,
  );
}
