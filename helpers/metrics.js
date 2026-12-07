import { Trend, Counter, Rate, Gauge } from 'k6/metrics';

// Fábrica de métricas customizadas: cria um conjunto completo (os 4 tipos) para um endpoint.
function criarMetricas(prefixo, statusEsperado) {
  const duracao = new Trend(`${prefixo}_duration`);          // Trend: série de tempos (avg, p95...)
  const total = new Counter(`${prefixo}_reqs`);              // Counter: soma acumulada
  const falhas = new Rate(`${prefixo}_failed`);              // Rate: percentual de falhas
  const tamanho = new Gauge(`${prefixo}_last_body_length`);  // Gauge: último valor observado

  return {
    registrar(res) {
      duracao.add(res.timings.duration);
      total.add(1);
      falhas.add(res.status !== statusEsperado);
      tamanho.add(res.body ? res.body.length : 0);
    },
  };
}

// Os quatro endpoints que a API degrada sob carga (candidatos ao bônus).
export const metricasProdutos = criarMetricas('get_products', 200);
export const metricasBusca = criarMetricas('get_search_products', 200);
export const metricasCriarPedido = criarMetricas('post_orders', 201);
export const metricasListarPedidos = criarMetricas('get_orders', 200);
