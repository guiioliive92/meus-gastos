// O Estado inteiro é um único registro: ou grava tudo, ou nada.
import { estadoInicial } from './modelo.js';

const LOJA = 'dados';
const CHAVE = 'estado';

function abrir(nomeBanco) {
  return new Promise((ok, falha) => {
    const pedido = indexedDB.open(nomeBanco, 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(LOJA);
    pedido.onsuccess = () => ok(pedido.result);
    pedido.onerror = () => falha(pedido.error);
  });
}

async function transacao(nomeBanco, modo, operar) {
  const banco = await abrir(nomeBanco);
  try {
    return await new Promise((ok, falha) => {
      const t = banco.transaction(LOJA, modo);
      const pedido = operar(t.objectStore(LOJA));
      t.oncomplete = () => ok(pedido.result);
      t.onerror = () => falha(t.error);
      t.onabort = () => falha(t.error || new Error('Gravação interrompida.'));
    });
  } finally {
    banco.close();
  }
}

// Erro de leitura é repassado: nunca trocar dados ilegíveis por um estado vazio.
export async function carregar(nomeBanco = 'gastos') {
  const salvo = await transacao(nomeBanco, 'readonly', (loja) => loja.get(CHAVE));
  return salvo === undefined ? estadoInicial() : salvo;
}

export async function salvar(estado, nomeBanco = 'gastos') {
  await transacao(nomeBanco, 'readwrite', (loja) => loja.put(estado, CHAVE));
}

// O PIN fica fora do Estado: não entra no backup nem vai para outro aparelho.
const CHAVE_PIN = 'pin';

export async function carregarPin(nomeBanco = 'gastos') {
  return (await transacao(nomeBanco, 'readonly', (loja) => loja.get(CHAVE_PIN))) ?? null;
}

export async function salvarPin(registro, nomeBanco = 'gastos') {
  await transacao(nomeBanco, 'readwrite', (loja) => (registro
    ? loja.put(registro, CHAVE_PIN)
    : loja.delete(CHAVE_PIN)));
}

export function criarGravador(salvarFn, aoFalhar) {
  return async (novoEstado) => {
    try {
      await salvarFn(novoEstado);
      return true;
    } catch (erro) {
      aoFalhar(erro);
      return false;
    }
  };
}
