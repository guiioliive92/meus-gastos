// Para publicar uma atualização do app, aumente o número da versão abaixo.
const VERSAO = 'gastos-v13';
// O leitor de notas (vendor/, ~5 MB) não entra na lista abaixo: é guardado no
// primeiro uso, num cache próprio que sobrevive às atualizações do app.
const CACHE_DO_LEITOR = 'leitor-de-notas-v1';

const ARQUIVOS = [
  'index.html',
  'estilo.css',
  'manifest.webmanifest',
  'icones/icone-180.png',
  'icones/icone-192.png',
  'icones/icone-512.png',
  'js/app.js',
  'js/aparencia.js',
  'js/armazenamento.js',
  'js/backup.js',
  'js/ciclo.js',
  'js/conta.js',
  'js/dia.js',
  'js/dinheiro.js',
  'js/envio.js',
  'js/modelo.js',
  'js/nota.js',
  'js/ocr.js',
  'js/parcelas.js',
  'js/pin.js',
  'js/recorrencia.js',
  'js/tema.js',
  'js/telas/ajustes.js',
  'js/telas/ajustesDinheiro.js',
  'js/telas/aparencia.js',
  'js/telas/arrastar.js',
  'js/telas/backup.js',
  'js/telas/base.js',
  'js/telas/bloqueio.js',
  'js/telas/ciclo.js',
  'js/telas/detalheDinheiro.js',
  'js/telas/dinheiro.js',
  'js/telas/formulario.js',
  'js/telas/historico.js',
  'js/telas/lancamentos.js',
  'js/telas/movimento.js',
  'js/telas/seguranca.js',
];

// Este arquivo só cuida dos arquivos do app. Os gastos (IndexedDB) não são tocados.
self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(VERSAO)
    .then((cache) => cache.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' })))));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(caches.keys().then((nomes) => Promise.all(nomes
    .filter((n) => n.startsWith('gastos-') && n !== VERSAO)
    .map((n) => caches.delete(n)))));
});

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  if (pedido.method !== 'GET' || new URL(pedido.url).origin !== self.location.origin) return;
  if (new URL(pedido.url).pathname.includes('/vendor/')) {
    evento.respondWith(caches.open(CACHE_DO_LEITOR).then(async (cache) => {
      const guardado = await cache.match(pedido);
      if (guardado) return guardado;
      const resposta = await fetch(pedido);
      if (resposta.ok) cache.put(pedido, resposta.clone());
      return resposta;
    }));
    return;
  }
  evento.respondWith(caches.open(VERSAO).then(async (cache) => {
    const guardado = await cache.match(pedido.mode === 'navigate' ? 'index.html' : pedido);
    return guardado || fetch(pedido);
  }));
});
