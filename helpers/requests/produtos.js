import http from 'k6/http';
import { check } from 'k6';
import { baseUrl } from '../config.js';
import { metricasProdutos, metricasBusca } from '../metrics.js';

export function listarProdutos(categoria, pagina) {
  const res = http.get(
    `${baseUrl}/products?category=${encodeURIComponent(categoria)}&page=${pagina}&limit=10`,
    { tags: { name: 'GET /products' } }
  );
  check(res, { 'GET /products - status 200': (r) => r.status === 200 });
  metricasProdutos.registrar(res);
  return res;
}

export function buscarProdutos(termo) {
  const res = http.get(`${baseUrl}/search/products?q=${encodeURIComponent(termo)}`, {
    tags: { name: 'GET /search/products' },
  });
  check(res, { 'GET /search/products - status 200': (r) => r.status === 200 });
  metricasBusca.registrar(res);
  return res;
}
