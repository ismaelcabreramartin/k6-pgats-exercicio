import http from 'k6/http';
import { check } from 'k6';
import { baseUrl } from '../config.js';
import { metricasCriarPedido, metricasListarPedidos } from '../metrics.js';

export function criarPedido(token) {
  const res = http.post(`${baseUrl}/orders`, null, {
    headers: { Authorization: `Bearer ${token}` },
    tags: { name: 'POST /orders' },
  });
  check(res, { 'POST /orders - status 201': (r) => r.status === 201 });
  metricasCriarPedido.registrar(res);
  return res;
}

export function listarPedidos(token) {
  const res = http.get(`${baseUrl}/orders`, {
    headers: { Authorization: `Bearer ${token}` },
    tags: { name: 'GET /orders' },
  });
  check(res, { 'GET /orders - status 200': (r) => r.status === 200 });
  metricasListarPedidos.registrar(res);
  return res;
}
