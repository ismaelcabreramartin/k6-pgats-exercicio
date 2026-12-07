import { cadastrar, login } from '../helpers/requests/auth.js';
import { listarProdutos, buscarProdutos } from '../helpers/requests/produtos.js';
import { adicionarAoCarrinho } from '../helpers/requests/carrinho.js';
import { criarPedido, listarPedidos } from '../helpers/requests/pedidos.js';
import { perfilAleatorio, emailUnico } from '../helpers/data/perfis.js';
import { pensar } from '../helpers/thinkTime.js';
import { prepararTeste } from '../helpers/requests/setup.js';

export { options } from '../helpers/options.js';

// Jornada de compra de um cliente novo.
// comThinkTime = false no modelo aberto, em que a taxa de chegada já define o ritmo.
function jornada(dados, comThinkTime) {
  const espera = () => { if (comThinkTime) pensar(); };

  // 1) Cadastro com e-mail único
  const perfil = perfilAleatorio();
  const email = emailUnico();
  cadastrar(perfil.nome, email, perfil.senha);
  espera();

  // 2) Login com os dados do cadastro e reaproveitamento do token
  const resLogin = login(email, perfil.senha);
  if (resLogin.status !== 200) return;
  const token = resLogin.json('token');
  espera();

  // 3) Listagem de produtos de uma categoria (lista vinda do setup) e escolha de um produto da resposta
  const categoria = dados.categorias[Math.floor(Math.random() * dados.categorias.length)];
  const pagina = Math.floor(Math.random() * 10) + 1;
  const resProdutos = listarProdutos(categoria, pagina);
  espera();

  // 4) Busca usando o termo da massa de dados
  buscarProdutos(perfil.busca);
  espera();

  // 5) Carrinho com o produto escolhido, depois pedido e consulta dos pedidos
  if (resProdutos.status === 200) {
    const itens = resProdutos.json('items');
    const produto = itens[Math.floor(Math.random() * itens.length)];
    adicionarAoCarrinho(token, produto.id, 1);
    espera();
    criarPedido(token);
    espera();
  }
  listarPedidos(token);
  espera();
}

// setup(): roda uma vez antes da carga. O retorno chega a cada VU como parâmetro "dados".
export function setup() {
  return prepararTeste();
}

// Cada cenário de helpers/options.js chama uma destas funções (campo "exec").

// MODELO FECHADO (executor 'ramping-vus'): COM think time, simulando o ritmo de um usuário real.
export function fluxoFechado(dados) {
  jornada(dados, true);
}

// MODELO ABERTO (executor 'ramping-arrival-rate'): SEM think time, pois a taxa de chegada
// já define o ritmo e uma pausa só seguraria o VU.
export function fluxoAberto(dados) {
  jornada(dados, false);
}
