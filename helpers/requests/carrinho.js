import http from 'k6/http';
import { check } from 'k6';
import { baseUrl } from '../config.js';

export function adicionarAoCarrinho(token, productId, quantity) {
  const res = http.post(
    `${baseUrl}/cart/items`,
    JSON.stringify({ productId, quantity }),
    {
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      tags: { name: 'POST /cart/items' },
    }
  );
  check(res, { 'POST /cart/items - status 201': (r) => r.status === 201 });
  return res;
}
