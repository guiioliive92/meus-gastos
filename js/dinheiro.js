const comVirgula = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/;
const comPonto = /^(\d+)\.(\d{1,2})$/; // teclado que usa ponto como decimal

export function lerValor(texto) {
  const limpo = String(texto).replace(/R\$|\s/g, '');
  const achado = limpo.match(comVirgula) || limpo.match(comPonto);
  if (achado) {
    const reais = achado[1].replace(/\./g, '');
    const centavos = Number(reais) * 100 + Number((achado[2] || '').padEnd(2, '0'));
    if (reais.length <= 9 && centavos > 0) return centavos;
  }
  throw new Error('Digite um valor maior que zero, como 25,90.');
}

const formato = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatarValor(centavos) {
  return formato.format(centavos / 100);
}
