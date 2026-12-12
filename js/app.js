import { criarRelogio } from './dia.js';
import { carregar, salvar, criarGravador, carregarPin, salvarPin } from './armazenamento.js';
import { gerarRecorrencias } from './recorrencia.js';
import { estadoInicial } from './modelo.js';
import { criarRegistro, conferir as conferirPin, formatoValido } from './pin.js';
import { desenhar as bloqueio } from './telas/bloqueio.js';
import { el, icone } from './telas/base.js';
import { desenhar as ciclo } from './telas/ciclo.js';
import { desenhar as lancamentos } from './telas/lancamentos.js';
import { desenhar as historico } from './telas/historico.js';
import { desenhar as formulario } from './telas/formulario.js';
import { desenhar as ajustes } from './telas/ajustes.js';
import { desenhar as dinheiro } from './telas/dinheiro.js';
import { desenhar as movimento } from './telas/movimento.js';
import { desenhar as ajustesDinheiro } from './telas/ajustesDinheiro.js';
import { desenhar as detalheDinheiro } from './telas/detalheDinheiro.js';

const telas = {
  ciclo, lancamentos, historico, formulario, ajustes, dinheiro, movimento, ajustesDinheiro, detalheDinheiro,
};
// Telas que mostram o menu do rodapé, na ordem em que aparecem.
const SECOES = {
  dinheiro: { rotulo: 'Dinheiro', icone: 'carteira' },
  ciclo: { rotulo: 'Cartão', icone: 'cartao' },
};
const raiz = document.getElementById('app');
const caixaDeAviso = document.getElementById('aviso');

let estado = null;
const relogio = criarRelogio();
let tela = { nome: 'ciclo', parametros: {} };
let fila = Promise.resolve();
let relogioDoAviso;

// PIN: bloqueia ao abrir e ao voltar depois de 5 minutos ou mais fora do app.
const TEMPO_FORA_PARA_BLOQUEAR = 5 * 60 * 1000;
let registroPin = null;
let bloqueado = false;
let saiuEm = null;

function avisar(mensagem) {
  caixaDeAviso.textContent = mensagem;
  caixaDeAviso.hidden = false;
  clearTimeout(relogioDoAviso);
  relogioDoAviso = setTimeout(() => { caixaDeAviso.hidden = true; }, 5000);
}

const gravar = criarGravador(salvar, (falha) => {
  console.error(falha);
  avisar('Não foi possível salvar. Nada foi alterado. Tente de novo.');
});

// Uma gravação por vez. O estado novo só vale depois de gravado.
function aplicar(operacao) {
  const resultado = fila.then(async () => {
    const novo = operacao(estado);
    if (novo === estado) return true;
    if (!(await gravar(novo))) return false;
    estado = novo;
    return true;
  });
  fila = resultado.catch(() => {});
  return resultado;
}

function menuDoRodape() {
  return el('nav', { class: 'rodape', 'aria-label': 'Seções' },
    Object.entries(SECOES).map(([nome, { rotulo, icone: desenho }]) => el('button', {
      type: 'button',
      class: nome === tela.nome ? 'ativo' : '',
      'aria-current': nome === tela.nome ? 'page' : null,
      onclick: () => { if (nome !== tela.nome) ir(nome); },
    }, icone(desenho), el('span', {}, rotulo))));
}

async function desbloquear(pin) {
  if (!(await conferirPin(registroPin, pin))) return false;
  bloqueado = false;
  redesenhar();
  return true;
}

async function esqueciOPin() {
  const pergunta = 'Para tirar o PIN, todos os dados deste aparelho (cartão e dinheiro) serão apagados. '
    + 'Depois você pode restaurar um backup em Ajustes. Apagar tudo?';
  if (!confirm(pergunta)) return;
  try {
    const vazio = estadoInicial();
    await salvar(vazio);
    await salvarPin(null);
    estado = vazio;
    registroPin = null;
    bloqueado = false;
    mostrar('ciclo', {});
    avisar('Dados apagados. Restaure um backup em Ajustes.');
  } catch (falha) {
    console.error(falha);
    avisar('Não foi possível apagar. Nada foi alterado. Tente de novo.');
  }
}

const pin = {
  ativo: () => registroPin !== null,
  async ativar(novo) {
    if (!formatoValido(novo)) throw new Error('O PIN precisa ter 4 números.');
    const registro = await criarRegistro(novo);
    await salvarPin(registro);
    registroPin = registro;
  },
  async desativar(atual) {
    if (!(await conferirPin(registroPin, atual))) throw new Error('PIN atual incorreto.');
    await salvarPin(null);
    registroPin = null;
  },
};

function redesenhar() {
  raiz.replaceChildren();
  document.body.classList.toggle('bloqueado', bloqueado);
  if (bloqueado) {
    bloqueio(raiz, { conferir: desbloquear, esqueci: esqueciOPin });
    return;
  }
  telas[tela.nome](raiz, contexto, tela.parametros);
  if (SECOES[tela.nome]) raiz.append(menuDoRodape());
}

function mostrar(nome, parametros) {
  tela = { nome, parametros };
  redesenhar();
  // Reordenar nos Ajustes redesenha a mesma tela: mantém a rolagem onde estava.
  if (!parametros.manterRolagem) window.scrollTo(0, 0);
}

function ir(nome, parametros = {}) {
  // Se o dia virou com o app aberto, atualiza antes de montar a próxima tela.
  if (relogio.atualizar()) gerarDoDia().then(() => mostrar(nome, parametros));
  else mostrar(nome, parametros);
}

const contexto = { estado: () => estado, hoje: relogio.hoje, aplicar, ir, avisar, pin };

const gerarDoDia = () => aplicar((e) => gerarRecorrencias(e, relogio.hoje()));

async function atualizarDia(forcarDesenho = false) {
  relogio.atualizar();
  await gerarDoDia();
  // No formulário não redesenha, para não apagar o que está sendo digitado.
  if (forcarDesenho || bloqueado || (tela.nome !== 'formulario' && tela.nome !== 'movimento')) redesenhar();
}

async function iniciar() {
  try {
    estado = await carregar();
    registroPin = await carregarPin();
  } catch (falha) {
    console.error(falha);
    raiz.replaceChildren(el('p', { class: 'erro' },
      'Não foi possível abrir seus dados. Nada foi alterado. Feche o app e abra de novo.'));
    return;
  }
  bloqueado = registroPin !== null;
  await atualizarDia(true);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      saiuEm = Date.now();
      return;
    }
    const tempoFora = saiuEm === null ? 0 : Date.now() - saiuEm;
    saiuEm = null;
    if (registroPin !== null && !bloqueado && tempoFora >= TEMPO_FORA_PARA_BLOQUEAR) {
      bloqueado = true;
      atualizarDia(true);
      return;
    }
    atualizarDia();
  });
  // Cobre a virada do dia com o app parado na tela.
  setInterval(() => { if (relogio.atualizar()) atualizarDia(); }, 30000);
}

iniciar();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((falha) => console.error(falha));
}
// Pede ao aparelho para não apagar os dados quando faltar espaço.
navigator.storage?.persist?.().catch(() => {});
