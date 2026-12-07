export const options = {
  scenarios: {

    // ============================================================
    // MODELO FECHADO  ->  executor: 'ramping-vus'
    // A carga é definida pela QUANTIDADE DE USUÁRIOS VIRTUAIS (VUs).
    // Cada VU só começa uma nova jornada quando termina a anterior,
    // por isso usa think time (ver fluxoFechado em tests/testEcommerce.js).
    // ============================================================
    modelo_fechado: {
      executor: 'ramping-vus',          // <- modelo FECHADO: sobe e desce a quantidade de VUs
      exec: 'fluxoFechado',             // função executada por este cenário (com think time)
      startVUs: 0,
      stages: [                         // stages: rampup, carga estável e rampdown (target = nº de VUs)
        { duration: '10s', target: 10 },  // rampup: de 0 a 10 VUs
        { duration: '20s', target: 10 },  // carga estável: 10 VUs
        { duration: '10s', target: 0 },   // rampdown: de 10 a 0 VUs
      ],
      gracefulRampDown: '10s',
    },

    // ============================================================
    // MODELO ABERTO  ->  executor: 'ramping-arrival-rate'
    // A carga é definida pela TAXA DE CHEGADA (throughput): iterações por segundo.
    // Novas jornadas chegam no ritmo configurado, mesmo que a API fique lenta.
    // Não usa think time (ver fluxoAberto em tests/testEcommerce.js).
    // ============================================================
    modelo_aberto: {
      executor: 'ramping-arrival-rate', // <- modelo ABERTO: sobe e desce a taxa de chegada
      exec: 'fluxoAberto',              // função executada por este cenário (sem think time)
      startTime: '50s',                 // começa depois que o modelo fechado termina
      startRate: 1,                     // taxa inicial: 1 iteração por timeUnit
      timeUnit: '1s',                   // taxa medida por segundo
      preAllocatedVUs: 40,              // VUs criados antes de começar, para manter a taxa
      maxVUs: 150,                      // teto de VUs, se a API ficar lenta e faltarem VUs
      stages: [                         // stages: rampup, pico e rampdown (target = iterações/s)
        { target: 5,  duration: '10s' },  // rampup: sobe para 5 iterações/s
        { target: 10, duration: '10s' },  // sobe para 10 iterações/s
        { target: 15, duration: '15s' },  // sobe para 15 iterações/s
        { target: 15, duration: '15s' },  // pico estável: 15 iterações/s
        { target: 0,  duration: '5s' },   // rampdown: desce até 0
      ],
    },
  },

  thresholds: {
    // SLO: latência de até 400 ms e no máximo 1% de erros, no modelo fechado (carga normal).
    'http_req_duration{scenario:modelo_fechado}': ['p(95)<400'],
    'http_req_failed{scenario:modelo_fechado}': ['rate<0.01'],

    // Critérios por endpoint, usando as métricas customizadas (valem para os dois cenários).
    get_products_duration: ['p(95)<400'],
    get_search_products_duration: ['p(95)<400'],
    post_orders_failed: ['rate<0.01'],
    get_orders_failed: ['rate<0.01'],

    // Checks no geral.
    checks: ['rate>0.99'],
  },
};
