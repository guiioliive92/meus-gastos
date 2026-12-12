// Tema do app (Escuro ou Claro). É uma preferência do aparelho: fica no localStorage,
// fora do Estado e fora do backup. Se o armazenamento falhar, o app segue no escuro.
export const TEMAS = { escuro: 'Escuro', claro: 'Claro' };
const CORES_DA_BARRA = { escuro: '#0f1115', claro: '#f4f5f7' };

export function temaAtual() {
  return document.documentElement.getAttribute('data-tema') === 'claro' ? 'claro' : 'escuro';
}

export function aplicarTema(tema) {
  const raiz = document.documentElement;
  if (tema === 'claro') raiz.setAttribute('data-tema', 'claro');
  else raiz.removeAttribute('data-tema');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', CORES_DA_BARRA[tema]);
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', tema === 'claro' ? 'light' : 'dark');
  try {
    localStorage.setItem('tema', tema);
  } catch { /* não deu para guardar: vale só até fechar o app */ }
}
