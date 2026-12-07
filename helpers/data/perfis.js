import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

// Data Driven Test: o arquivo é lido uma única vez e compartilhado entre todos os VUs.
const perfis = new SharedArray('perfis', () =>
  JSON.parse(open('../../fixtures/perfis.json'))
);

export function perfilAleatorio() {
  return perfis[Math.floor(Math.random() * perfis.length)];
}

// Dado dinâmico e único: e-mail diferente a cada execução (VU + iteração + timestamp).
export function emailUnico() {
  return `cliente_${exec.vu.idInTest}_${exec.vu.iterationInInstance}_${Date.now()}@teste.com`;
}
