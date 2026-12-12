// Interpreta o texto lido (OCR) de uma nota fiscal: valor total, data e loja.
// Funções puras: só recebem texto e devolvem o que encontraram (ou null).

const DINHEIRO = /(\d{1,3}(?:[.\s]\d{3})*|\d+)\s*[,.]\s*(\d{2})(?!\d)/g;

// Em ordem de preferência: o que foi pago vale mais que o total bruto.
const ROTULOS_DO_TOTAL = [
  /VALOR\s*A\s*PAGAR/i,
  /VALOR\s*PAGO/i,
  /VALOR\s*TOTAL/i,
  /V[LI]\.?\s*TOTAL/i,
  /TOTAL\s*(?:R\$|GERAL|DA\s*NOTA)?/i,
];

function centavosDe(inteiro, decimal) {
  const n = Number(inteiro.replace(/[.\s]/g, '')) * 100 + Number(decimal);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function valoresDaLinha(linha) {
  return [...linha.matchAll(DINHEIRO)].map((m) => centavosDe(m[1], m[2])).filter(Boolean);
}

export function acharTotal(texto) {
  const linhas = texto.split('\n');
  for (const rotulo of ROTULOS_DO_TOTAL) {
    for (let i = 0; i < linhas.length; i++) {
      if (!rotulo.test(linhas[i])) continue;
      // O valor costuma estar na mesma linha; às vezes vai para a de baixo.
      const valores = valoresDaLinha(linhas[i]).concat(valoresDaLinha(linhas[i + 1] ?? ''));
      if (valores.length) return valores[valores.length - 1];
    }
  }
  // Sem rótulo reconhecível: o maior valor da nota costuma ser o total.
  const todos = linhas.flatMap(valoresDaLinha);
  return todos.length ? Math.max(...todos) : null;
}

export function acharData(texto, hoje) {
  for (const m of texto.matchAll(/(\d{2})\s*[/.-]\s*(\d{2})\s*[/.-]\s*(\d{4}|\d{2})/g)) {
    const [dia, mes] = [Number(m[1]), Number(m[2])];
    const ano = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    const data = new Date(Date.UTC(ano, mes - 1, dia));
    if (data.getUTCMonth() !== mes - 1 || data.getUTCDate() !== dia || ano < 2000) continue;
    const iso = `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    if (iso <= hoje) return iso; // nota não tem data no futuro
  }
  return null;
}

// Nome da loja: primeira linha "de texto" do cabeçalho, antes do CNPJ.
export function acharLoja(texto) {
  const linhas = texto.split('\n').map((l) => l.trim()).filter(Boolean);
  const fim = linhas.findIndex((l) => /CNPJ/i.test(l));
  const cabecalho = linhas.slice(0, fim > 0 ? fim : 4);
  const candidata = cabecalho.find((l) => (l.match(/[A-Za-zÀ-ú]/g) ?? []).length >= 4
    && !/DOCUMENTO|AUXILIAR|NFC-?E|NOTA\s*FISCAL|CUPOM/i.test(l));
  if (!candidata) return null;
  const limpa = candidata.replace(/[^\p{L}\p{N}&.\- ]/gu, ' ').replace(/\s+/g, ' ').trim();
  // "DROGARIA SAO PAULO LTDA" -> "Drogaria Sao Paulo"
  return limpa.replace(/\b(LTDA|EIRELI|ME|EPP|S\.?A\.?)\b\.?/gi, '').trim()
    .toLocaleLowerCase('pt-BR').replace(/(^|\s)\p{L}/gu, (l) => l.toLocaleUpperCase('pt-BR'))
    .slice(0, 80) || null;
}

// Palavras da loja que indicam o segmento (pelo nome dos segmentos iniciais).
const PISTAS = [
  [/FARM|DROG|DROGA/i, 'Saúde'],
  [/SUPERMERC|MERCAD|ATACAD|HORTI|SACOL/i, 'Mercado'],
  [/POSTO|COMBUST|AUTO\s*POSTO|ESTACION/i, 'Transporte'],
  [/RESTAUR|LANCH|PADAR|PIZZ|BURG|CAFE|BAR\b|SORVET/i, 'Alimentação fora'],
  [/CINEMA|TEATRO|INGRESS|LIVRAR/i, 'Lazer'],
];

export function sugerirSegmento(texto, segmentos) {
  for (const [pista, nome] of PISTAS) {
    if (!pista.test(texto)) continue;
    const achado = segmentos.find((s) => s.nome.toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR'));
    if (achado) return achado.id;
  }
  return null;
}

export function lerNota(texto, hoje, segmentos) {
  const limpo = texto.replace(/\r/g, '');
  return {
    centavos: acharTotal(limpo),
    data: acharData(limpo, hoje),
    loja: acharLoja(limpo),
    segmentoId: sugerirSegmento(limpo.split('\n').slice(0, 6).join('\n'), segmentos),
  };
}
