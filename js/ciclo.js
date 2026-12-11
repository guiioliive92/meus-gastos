// cicloId é 'AAAA-MM' do mês em que o ciclo fecha (dia 10).

const doisDigitos = (n) => String(n).padStart(2, '0');

function montarId(ano, mes) {
  // mes de 1 a 12, mas aceita valores fora disso e ajusta o ano
  const indice = ano * 12 + (mes - 1);
  return `${Math.floor(indice / 12)}-${doisDigitos((indice % 12) + 1)}`;
}

const partes = (texto) => texto.split('-').map(Number);

// Dias contados em UTC só para fazer contas, sem efeito de fuso ou horário de verão.
const numeroDoDia = (iso) => {
  const [a, m, d] = partes(iso);
  return Date.UTC(a, m - 1, d) / 86400000;
};

export function hojeISO(agora = new Date()) {
  return `${agora.getFullYear()}-${doisDigitos(agora.getMonth() + 1)}-${doisDigitos(agora.getDate())}`;
}

export function somarCiclos(id, n) {
  const [ano, mes] = partes(id);
  return montarId(ano, mes + n);
}

export function cicloDaData(iso) {
  const [ano, mes, dia] = partes(iso);
  return montarId(ano, dia >= 11 ? mes + 1 : mes);
}

export function cicloAtual(hoje) {
  const [ano, mes, dia] = partes(hoje);
  // A partir do dia 11 (logo após o fechamento) o app já abre no ciclo novo.
  return montarId(ano, dia >= 11 ? mes + 1 : mes);
}

export function periodo(id) {
  return { inicio: `${somarCiclos(id, -1)}-11`, fim: `${id}-10` };
}

export function formatarData(iso) {
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

export function situacao(id, hoje) {
  const { fim } = periodo(id);
  const dias = numeroDoDia(fim) - numeroDoDia(hoje);
  if (dias < 0) return `Fechado em ${formatarData(fim).slice(0, 5)}`;
  if (dias === 0) return 'Fecha hoje';
  return dias === 1 ? 'Fecha em 1 dia' : `Fecha em ${dias} dias`;
}

export function dataNoCiclo(id, dia) {
  const mesDaData = dia >= 11 ? somarCiclos(id, -1) : id;
  const [ano, mes] = partes(mesDaData);
  const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return `${mesDaData}-${doisDigitos(Math.min(dia, ultimoDia))}`;
}
