// Guarda o dia em uso e percebe quando ele muda com o app aberto.
import { hojeISO } from './ciclo.js';

export function criarRelogio(agora = () => new Date()) {
  let dia = hojeISO(agora());
  return {
    hoje: () => dia,
    // Devolve true, e chama aoMudar, quando virou o dia.
    atualizar(aoMudar) {
      const novo = hojeISO(agora());
      if (novo === dia) return false;
      dia = novo;
      aoMudar?.();
      return true;
    },
  };
}
