// PIN de acesso. Nunca guarda o PIN em si: só um hash PBKDF2 com sal aleatório.
// É uma tela de bloqueio, não criptografia: os dados continuam legíveis no aparelho.

const ITERACOES = 150000;

export const formatoValido = (pin) => /^\d{4}$/.test(pin);

const paraBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const deBase64 = (texto) => Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));

async function derivar(pin, sal, iteracoes) {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: iteracoes }, chave, 256);
}

export async function criarRegistro(pin) {
  if (!formatoValido(pin)) throw new Error('O PIN precisa ter 4 números.');
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivar(pin, sal, ITERACOES);
  return { sal: paraBase64(sal), hash: paraBase64(hash), iteracoes: ITERACOES };
}

export async function conferir(registro, pin) {
  if (!formatoValido(pin)) return false;
  const hash = paraBase64(await derivar(pin, deBase64(registro.sal), registro.iteracoes));
  // Comparação sem sair cedo, para não vazar por tempo quantos caracteres batem.
  let diferenca = hash.length ^ registro.hash.length;
  for (let i = 0; i < Math.min(hash.length, registro.hash.length); i++) {
    diferenca |= hash.charCodeAt(i) ^ registro.hash.charCodeAt(i);
  }
  return diferenca === 0;
}
