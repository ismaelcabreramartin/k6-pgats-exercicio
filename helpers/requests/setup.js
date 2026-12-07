import http from 'k6/http';
import { check } from 'k6';
import { baseUrl } from '../config.js';

// Dados preparados uma única vez, antes da carga, e compartilhados com todos os VUs.
export function prepararTeste() {
  const status = http.get(`${baseUrl}/status`, { tags: { name: 'GET /status' } });
  const statusOk = check(status, { 'setup - API disponível (status 200)': (r) => r.status === 200 });
  if (!statusOk) {
    throw new Error(`API indisponível em ${baseUrl}. Suba a API antes de rodar o teste.`);
  }

  const resCategorias = http.get(`${baseUrl}/categories`, { tags: { name: 'GET /categories' } });
  const categorias = resCategorias.json('items').map((c) => c.name);

  return { categorias };
}
