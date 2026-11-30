import { criarRelogio } from './dia.js';
import { carregar, salvar, criarGravador } from './armazenamento.js';
import { gerarRecorrencias } from './recorrencia.js';
import { el } from './telas/base.js';
import { desenhar as ciclo } from './telas/ciclo.js';
import { desenhar as lancamentos } from './telas/lancamentos.js';
import { desenhar as historico } from './telas/historico.js';
import { desenhar as formulario } from './telas/formulario.js';
import { desenhar as ajustes } from './telas/ajustes.js';

const telas = { ciclo, lancamentos, historico, formulario, ajustes };
const raiz = document.getElementById('app');
const caixaDeAviso = document.getElementById('aviso');

let estado = null;
const relogio = criarRelogio();
let tela = { nome: 'ciclo', parametros: {} };
let fila = Promise.resolve();
let relogioDoAviso;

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

function redesenhar() {
  raiz.replaceChildren();
  telas[tela.nome](raiz, contexto, tela.parametros);
}

function mostrar(nome, parametros) {
  tela = { nome, parametros };
  redesenhar();
  window.scrollTo(0, 0);
}

function ir(nome, parametros = {}) {
  // Se o dia virou com o app aberto, atualiza antes de montar a próxima tela.
  if (relogio.atualizar()) gerarDoDia().then(() => mostrar(nome, parametros));
  else mostrar(nome, parametros);
}

const contexto = { estado: () => estado, hoje: relogio.hoje, aplicar, ir, avisar };

const gerarDoDia = () => aplicar((e) => gerarRecorrencias(e, relogio.hoje()));

async function atualizarDia() {
  relogio.atualizar();
  await gerarDoDia();
  // No formulário não redesenha, para não apagar o que está sendo digitado.
  if (tela.nome !== 'formulario') redesenhar();
}

async function iniciar() {
  try {
    estado = await carregar();
  } catch (falha) {
    console.error(falha);
    raiz.replaceChildren(el('p', { class: 'erro' },
      'Não foi possível abrir seus dados. Nada foi alterado. Feche o app e abra de novo.'));
    return;
  }
  await atualizarDia();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') atualizarDia();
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
