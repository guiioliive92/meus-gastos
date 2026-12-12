// Aplica o tema salvo antes de a página ser desenhada, para não "piscar" escuro no tema claro.
// Script clássico (não módulo), carregado no <head>. A troca nos Ajustes fica em js/aparencia.js.
(function aplicarTemaSalvo() {
  var tema = 'escuro';
  try {
    if (localStorage.getItem('tema') === 'claro') tema = 'claro';
  } catch (e) { /* sem acesso ao armazenamento: fica no escuro */ }
  var raiz = document.documentElement;
  if (tema === 'claro') raiz.setAttribute('data-tema', 'claro');
  var cor = document.querySelector('meta[name="theme-color"]');
  if (cor) cor.setAttribute('content', tema === 'claro' ? '#f4f5f7' : '#0f1115');
  var esquema = document.querySelector('meta[name="color-scheme"]');
  if (esquema) esquema.setAttribute('content', tema === 'claro' ? 'light' : 'dark');
}());
