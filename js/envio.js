// Ignora novas chamadas enquanto a anterior não terminou (toque duplo).
export function umaVez(fn) {
  let ocupado = false;
  return async (...args) => {
    if (ocupado) return undefined;
    ocupado = true;
    try {
      return await fn(...args);
    } finally {
      ocupado = false;
    }
  };
}
