// Seção de backup, usada nos ajustes do cartão e do dinheiro. O arquivo guarda tudo (cartão e dinheiro).
import { el, botao } from './base.js';
import { formatarData } from '../ciclo.js';
import { gerarRecorrencias } from '../recorrencia.js';
import { gerarBackup, lerBackup } from '../backup.js';

// telaAtual: para onde voltar depois de exportar; telaInicial: para onde ir depois de restaurar.
export function secaoDeBackup(contexto, executar, telaAtual, telaInicial) {
  const estado = contexto.estado();
  const hoje = contexto.hoje();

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
    if (await contexto.aplicar((e) => ({ ...e, ultimoBackupEm: hoje }))) contexto.ir(telaAtual);
  }

  const seletorDeArquivo = el('input', { type: 'file', accept: '.json,application/json', hidden: true });
  seletorDeArquivo.addEventListener('change', () => executar(async () => {
    const [arquivo] = seletorDeArquivo.files;
    if (!arquivo) return;
    const texto = await arquivo.text();
    seletorDeArquivo.value = '';
    const restaurado = lerBackup(texto);
    const pergunta = `Restaurar este backup, com ${restaurado.lancamentos.length} lançamentos do cartão`
      + ` e ${restaurado.movimentos.length} movimentações em conta? Todos os dados atuais serão substituídos.`;
    if (!confirm(pergunta)) return;
    if (await contexto.aplicar(() => gerarRecorrencias(restaurado, hoje))) {
      contexto.ir(telaInicial);
      contexto.avisar('Backup restaurado.');
    }
  }));

  return [
    el('h2', {}, 'Backup'),
    el('p', { class: 'suave' }, estado.ultimoBackupEm
      ? `Último backup: ${formatarData(estado.ultimoBackupEm)}`
      : 'Nenhum backup feito ainda.'),
    el('p', { class: 'suave' }, 'Um único arquivo guarda o cartão e o dinheiro. Salve no app Arquivos ou no iCloud Drive. Sem um backup, apagar o app apaga os dados.'),
    botao('Exportar backup', () => executar(exportar), 'botao principal'),
    botao('Restaurar backup', () => seletorDeArquivo.click()),
    seletorDeArquivo,
  ];
}
