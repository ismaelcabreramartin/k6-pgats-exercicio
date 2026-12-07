import http from 'k6/http';
import { check } from 'k6';
import { baseUrl } from '../config.js';

const headers = { 'Content-Type': 'application/json' };

export function cadastrar(nome, email, senha) {
  const res = http.post(
    `${baseUrl}/auth/register`,
    JSON.stringify({ name: nome, email, password: senha }),
    { headers, tags: { name: 'POST /auth/register' } }
  );
  check(res, { 'POST /auth/register - status 201': (r) => r.status === 201 });
  return res;
}

export function login(email, senha) {
  const res = http.post(
    `${baseUrl}/auth/login`,
    JSON.stringify({ email, password: senha }),
    { headers, tags: { name: 'POST /auth/login' } }
  );
  check(res, { 'POST /auth/login - status 200': (r) => r.status === 200 });
  return res;
}
