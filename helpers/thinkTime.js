import { sleep } from 'k6';

// Think time: pausa aleatória entre min e max segundos, simulando o tempo de um usuário real.
export function pensar(min = 0.5, max = 1.5) {
  sleep(min + Math.random() * (max - min));
}
