import { el, botao, visiveis, iconeCamera } from './base.js';
import { lerNota } from '../nota.js';
import { cicloAtual, cicloDaData, somarCiclos, periodo, situacao, formatarData } from '../ciclo.js';
import { totalDoCiclo, totaisPorSegmento } from '../modelo.js';
import { formatarValor } from '../dinheiro.js';
import { sugerirBackup } from '../backup.js';

export const rotuloDoCiclo = (id) => {
  const { inicio, fim } = periodo(id);
  return `${formatarData(inicio).slice(0, 5)} – ${formatarData(fim).slice(0, 5)}`;
};

export function desenhar(raiz, contexto, parametros = {}) {
  const estado = contexto.estado();
  const hoje = contexto.hoje();
  const atual = cicloAtual(hoje);
  const id = parametros.cicloId || atual;
  // Voltar ao ciclo atual deixa de fixar o ciclo, para acompanhar a virada do dia 11.
  const verCiclo = (alvo) => contexto.ir('ciclo', alvo === atual ? {} : { cicloId: alvo });
  const aqui = { tela: 'ciclo', parametros };

  let legenda = situacao(id, hoje);
  if (id > atual) legenda = id === somarCiclos(atual, 1) ? 'Próximo ciclo' : 'Ciclo futuro';

  const totais = totaisPorSegmento(estado, id);
  const maior = totais[0]?.centavos ?? 0;
  const proximo = somarCiclos(atual, 1);

  const segmentos = totais.map(({ segmento, centavos }) => el('button', {
    type: 'button',
    class: 'linha',
    onclick: () => contexto.ir('lancamentos', { cicloId: id, segmentoId: segmento.id, voltar: aqui }),
  },
  el('span', { class: 'linha-topo' }, el('span', {}, `${segmento.nome} ›`), el('b', {}, formatarValor(centavos))),
  el('span', { class: 'barra' }, el('i', { style: `width:${Math.max(2, Math.round((centavos / maior) * 100))}%` }))));

  const total = totalDoCiclo(estado, id);
  const limite = estado.limiteCentavos ?? null;
  const usado = limite ? total / limite : 0;
  const nivel = usado > 1 ? 'estourou' : usado >= 0.8 ? 'atencao' : '';
  const textoLimite = !limite ? '' : total > limite
    ? `Passou ${formatarValor(total - limite)} do limite`
    : `Restam ${formatarValor(limite - total)}`;
  const blocoLimite = limite && el('div', { class: `limite ${nivel}` },
    el('span', { class: 'linha-topo' },
      el('span', {}, `Limite ${formatarValor(limite)}`),
      el('b', {}, `${Math.round(usado * 100)}%`)),
    el('span', {
      class: 'barra',
      role: 'progressbar',
      'aria-label': 'Gasto em relação ao limite',
      'aria-valuemin': '0',
      'aria-valuemax': '100',
      'aria-valuenow': String(Math.min(100, Math.round(usado * 100))),
    }, el('i', { style: `width:${Math.min(100, Math.round(usado * 100))}%` })),
    el('span', { class: 'suave' }, textoLimite));

  // "Ler a nota": tira a foto, lê aqui mesmo e abre o Novo gasto preenchido para conferir.
  const foto = el('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true });
  const rotuloNota = el('span', {}, 'Ler a nota');
  const botaoNota = el('button', {
    type: 'button',
    class: 'ler-nota-flutuante',
    onclick: () => { contexto.pausarRedesenho(true); foto.click(); },
  }, iconeCamera(), rotuloNota);
  foto.addEventListener('cancel', () => contexto.pausarRedesenho(false));
  foto.addEventListener('change', async () => {
    const [arquivo] = foto.files;
    foto.value = '';
    if (!arquivo || botaoNota.disabled) {
      contexto.pausarRedesenho(false);
      return;
    }
    botaoNota.disabled = true;
    rotuloNota.textContent = 'Lendo a nota…';
    try {
      const { lerTextoDaFoto } = await import('../ocr.js');
      const texto = await lerTextoDaFoto(arquivo, (p) => { rotuloNota.textContent = `Lendo a nota… ${p}%`; });
      const nota = lerNota(texto, hoje, estado.segmentos);
      if (!nota.centavos && !nota.data && !nota.loja) {
        contexto.avisar('Não consegui ler a nota. Tente com mais luz e a nota esticada.');
        return;
      }
      contexto.ir('formulario', { voltar: aqui, nota });
    } catch (falha) {
      console.error(falha);
      contexto.avisar(falha.message || 'Não foi possível ler a nota.');
    } finally {
      botaoNota.disabled = false;
      rotuloNota.textContent = 'Ler a nota';
      contexto.pausarRedesenho(false);
    }
  });

  raiz.append(...visiveis([
    el('nav', { class: 'menu' },
      botao('Histórico', () => contexto.ir('historico'), 'link'),
      botao('Ajustes', () => contexto.ir('ajustes'), 'link')),
    el('div', { class: 'seletor' },
      el('button', { type: 'button', class: 'seta', 'aria-label': 'Ciclo anterior', onclick: () => verCiclo(somarCiclos(id, -1)) }, '‹'),
      el('span', {}, `Ciclo ${rotuloDoCiclo(id)}`),
      el('button', { type: 'button', class: 'seta', 'aria-label': 'Ciclo seguinte', onclick: () => verCiclo(somarCiclos(id, 1)) }, '›')),
    el('p', { class: 'total' }, formatarValor(total)),
    el('p', { class: 'suave centro' }, legenda),
    blocoLimite,
    !limite && id === atual && botao('Definir limite de gastos ›', () => contexto.ir('ajustes'), 'link bloco'),
    id !== atual && botao('Voltar ao ciclo atual', () => verCiclo(atual), 'link bloco'),
    id === atual && cicloDaData(hoje) !== atual && botao(
      `Próximo ciclo: ${formatarValor(totalDoCiclo(estado, proximo))} ›`, () => verCiclo(proximo), 'aviso'),
    id === atual && sugerirBackup(estado, hoje) && botao(
      'Faça um backup dos seus gastos ›', () => contexto.ir('ajustes'), 'aviso'),
    totais.length
      ? el('div', { class: 'caixa' }, segmentos)
      : el('div', { class: 'caixa vazio' }, estado.lancamentos.length
        ? 'Nenhum gasto neste ciclo.'
        : 'Nenhum gasto ainda. Toque em "+ Adicionar gasto" para lançar o primeiro.'),
    totais.length > 0 && botao('Ver todos os lançamentos',
      () => contexto.ir('lancamentos', { cicloId: id, segmentoId: null, voltar: aqui }), 'link bloco'),
    el('div', { class: 'espaco-ler-nota', 'aria-hidden': 'true' }),
    botaoNota,
    foto,
    botao('+ Adicionar gasto', () => contexto.ir('formulario', { voltar: aqui }), 'adicionar'),
  ]));
}
