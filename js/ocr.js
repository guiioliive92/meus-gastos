// Leitura de texto em fotos (OCR) com Tesseract.js, tudo no próprio aparelho.
// A biblioteca (~5 MB) fica em vendor/tesseract e só é carregada no primeiro uso.

const PASTA = new URL('../vendor/tesseract/', import.meta.url).href;
const LADO_MAXIMO = 1800; // fotos maiores só deixam a leitura lenta

let carregando = null;

function carregarBiblioteca() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  carregando ??= new Promise((ok, falha) => {
    const script = document.createElement('script');
    script.src = `${PASTA}tesseract.min.js`;
    script.onload = () => ok(window.Tesseract);
    script.onerror = () => {
      carregando = null;
      falha(new Error('Não foi possível carregar o leitor de notas. Verifique a internet e tente de novo.'));
    };
    document.head.append(script);
  });
  return carregando;
}

async function abrirImagem(arquivo) {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(arquivo);
    } catch { /* cai para o caminho com <img> */ }
  }
  const endereco = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = endereco;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(endereco);
  }
}

// Reduz, passa para tons de cinza e aumenta o contraste: o papel térmico é claro e apagado.
async function prepararFoto(arquivo) {
  const imagem = await abrirImagem(arquivo);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
  const tela = document.createElement('canvas');
  tela.width = Math.round(imagem.width * escala);
  tela.height = Math.round(imagem.height * escala);
  const ctx = tela.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(imagem, 0, 0, tela.width, tela.height);
  const pixels = ctx.getImageData(0, 0, tela.width, tela.height);
  const d = pixels.data;
  for (let i = 0; i < d.length; i += 4) {
    const cinza = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const contraste = Math.max(0, Math.min(255, (cinza - 128) * 1.5 + 128));
    d[i] = d[i + 1] = d[i + 2] = contraste;
  }
  ctx.putImageData(pixels, 0, 0);
  return tela;
}

// aoProgredir recebe de 0 a 100.
export async function lerTextoDaFoto(arquivo, aoProgredir = () => {}) {
  const Tesseract = await carregarBiblioteca();
  const foto = await prepararFoto(arquivo);
  const worker = await Tesseract.createWorker('por', 1, {
    workerPath: `${PASTA}worker.min.js`,
    corePath: PASTA,
    langPath: `${PASTA}lang`,
    workerBlobURL: false, // a política de segurança da página não aceita workers de blob
    logger: (m) => {
      if (m.status === 'recognizing text') aoProgredir(Math.round(m.progress * 100));
    },
  });
  try {
    const { data } = await worker.recognize(foto);
    return data.text;
  } finally {
    await worker.terminate();
  }
}
