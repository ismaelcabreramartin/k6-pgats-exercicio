# Teste de Performance com k6 na API de eCommerce

Projeto da avaliação de **Testes de Performance com k6** (pós-graduação PGATS).
O teste é feito na API de eCommerce do professor: <https://github.com/tiagotaq/ecommerce_performance_lab_api>

## Para quem é este README

Foi escrito para que **qualquer pessoa da equipe entenda**, mesmo sem experiência em teste de performance:
QA novo, BA (analista de negócio) ou DEV. Tudo é explicado em linguagem simples, com exemplos do dia a dia.
Onde aparece um termo técnico, ele vem explicado na hora, e há um **glossário** no final.

## Uso de Inteligência Artificial

Esta documentação foi criada **com ajuda de IA** (Claude, da Anthropic), com o objetivo de **melhorar as explicações do projeto e do código** e deixá-las simples para todos os perfis da equipe.
O teste foi executado na prática contra a API, e os resultados e as evidências deste README vêm dessas execuções reais.

---

## 1. O que é este projeto, em um minuto

Teste de performance responde uma pergunta simples: **"o sistema continua rápido e sem erros quando muita gente usa ao mesmo tempo?"**

Aqui, o **k6** (uma ferramenta de teste de carga) simula vários clientes de uma loja online fazendo compras ao mesmo tempo:
cadastro, login, busca de produtos, carrinho e pedido. No final ele mostra se a API aguentou.

| Pergunta | Resposta |
| --- | --- |
| O que é testado? | A API de eCommerce, rodando na sua máquina |
| Com qual ferramenta? | k6 |
| O que o teste simula? | Um cliente novo que se cadastra, entra, busca produtos, coloca no carrinho e faz um pedido |
| O que é considerado "bom"? | Resposta em até **400 ms** (para 95% das requisições) e no máximo **1% de erros** |
| O teste passa? | **Não, de propósito.** A API tem endpoints com problemas, e o teste os encontra (veja a seção 8) |

---

## 2. Como rodar

### O que precisa estar instalado

- **Node.js 18 ou mais novo** (para rodar a API)
- **k6** (para rodar o teste)

### Passo 1: subir a API

Em um terminal, fora desta pasta:

```
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git
cd ecommerce_performance_lab_api
npm install
npm start
```

Deixe esse terminal aberto. Para conferir que a API está no ar:

```
curl http://localhost:3000/status
```

> A API guarda tudo **em memória** (usuários, estoque, pedidos). Por isso, **reinicie a API (Ctrl+C e `npm start`) antes de cada execução completa**, para começar do zero.

### Passo 2: rodar o teste

Em outro terminal, na pasta deste projeto:

```
k6 run tests/testEcommerce.js
```

O teste completo dura cerca de **2 minutos**.

### Passo 3: gerar o relatório em HTML (web dashboard)

No Git Bash (Windows) ou Linux/Mac:

```
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=html-report.html k6 run tests/testEcommerce.js
```

No PowerShell:

```
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="html-report.html"; k6 run tests/testEcommerce.js
```

O arquivo `html-report.html` é criado ao final do teste. Abra no navegador para ver os gráficos.
O relatório só é gerado se o teste for longo o bastante. Com a duração atual (cerca de 2 minutos) funciona.

### Apontar para outra API (variável de ambiente)

Por padrão o teste usa `http://localhost:3000`. Para usar outro endereço sem mexer no código:

```
k6 run -e BASE_URL=http://meu-servidor:3000 tests/testEcommerce.js
```

### O teste terminou com erro, é normal?

Sim. Ao final o k6 mostra `thresholds ... have been crossed` e termina com o **código de saída 99**.
Isso significa "algum critério de aceitação foi violado", e é exatamente o que queremos mostrar, porque a API tem problemas de propósito.

---

## 3. A jornada que o teste simula

Cada "cliente virtual" repete este caminho:

```
1. Cadastra-se na loja            POST /auth/register       (com e-mail que nunca se repete)
2. Entra na conta                 POST /auth/login          (devolve o token de acesso)
3. Vê produtos de uma categoria   GET  /products
4. Busca um produto               GET  /search/products
5. Coloca um produto no carrinho  POST /cart/items
6. Finaliza o pedido              POST /orders
7. Consulta seus pedidos          GET  /orders
```

Antes de tudo, uma preparação (`setup`) confere se a API está no ar e busca a lista de categorias.

---

## 4. Estrutura das pastas

```
k6-pgats-exercicio/
├── README.md                      Este arquivo
├── fixtures/
│   └── perfis.json                Massa de dados: 25 perfis (nome, senha e termo de busca)
├── helpers/                       Pedaços reutilizáveis do teste
│   ├── config.js                  Endereço da API (variável de ambiente)
│   ├── options.js                 Cenários, rampas e critérios de aceitação (thresholds)
│   ├── metrics.js                 Métricas customizadas
│   ├── thinkTime.js               Pausa que simula o tempo de um usuário real
│   ├── data/
│   │   └── perfis.js              Leitura da massa de dados e geração de e-mail único
│   └── requests/                  Uma função por chamada da API
│       ├── setup.js               Preparação antes da carga
│       ├── auth.js                Cadastro e login
│       ├── produtos.js            Listar e buscar produtos
│       ├── carrinho.js            Adicionar ao carrinho
│       └── pedidos.js             Criar e listar pedidos
├── tests/
│   └── testEcommerce.js           O teste principal (a jornada e os dois modelos de carga)
└── evidencias/                    Relatório HTML e saída do terminal de uma execução real
```

---

## 5. Onde cada conceito foi aplicado

A avaliação pede 13 conceitos. Para cada um: **o que é**, **onde está no código** e um **exemplo**.

### 5.1 Rampup e Rampdown (stages)

**O que é:** em vez de colocar toda a carga de uma vez, o teste **sobe aos poucos** (rampup), **mantém** e **desce aos poucos** (rampdown).
É como abrir as portas de uma loja: entram alguns clientes, depois mais, depois o horário de pico, e no fim a loja esvazia.
Isso evita "derrubar" o sistema de repente e mostra em que ponto ele começa a sofrer.

**Onde está:** `helpers/options.js`, no campo `stages` de cada cenário.

```javascript
stages: [
  { duration: '10s', target: 10 },  // rampup: de 0 a 10 usuários
  { duration: '20s', target: 10 },  // carga estável: 10 usuários
  { duration: '10s', target: 0 },   // rampdown: de 10 a 0 usuários
],
```

No modelo aberto também há rampup (1 a 15 iterações por segundo), pico e rampdown.

### 5.2 Think Time (sleep)

**O que é:** o "tempo de pensar" do usuário. Uma pessoa real não clica 7 vezes em 1 segundo: ela lê a tela, escolhe, digita.
Sem essa pausa, o teste exageraria na carga e deixaria de ser realista.

**Onde está:** `helpers/thinkTime.js` (a função `pensar`, que usa o `sleep` do k6) e `tests/testEcommerce.js`, onde `espera()` é chamada entre os passos da jornada.

```javascript
export function pensar(min = 0.5, max = 1.5) {
  sleep(min + Math.random() * (max - min));  // pausa aleatória de 0,5 a 1,5 segundo
}
```

A pausa é **aleatória** (e não fixa) porque pessoas reais não esperam sempre o mesmo tempo.
O think time só é usado no **modelo fechado**. No modelo aberto ele fica de fora de propósito (veja 5.11 e 5.12).

### 5.3 Checks

**O que é:** uma **verificação da resposta**, como o QA conferindo "deu 200?". Se falhar, o k6 conta como falha, mas **não interrompe o teste**.

**Onde está:** dentro de cada função de `helpers/requests/` (`auth.js`, `produtos.js`, `carrinho.js`, `pedidos.js`, `setup.js`).

```javascript
check(res, { 'POST /orders - status 201': (r) => r.status === 201 });
```

No relatório, cada check aparece com ✓ (passou) ou ✗ (falhou), com a porcentagem de acertos.

### 5.4 Thresholds

**O que é:** o **critério de aceitação do teste inteiro**. Enquanto o check olha uma resposta, o threshold olha o conjunto: "95% das respostas em até 400 ms?", "menos de 1% de erros?".
Se algum for violado, o teste é considerado **reprovado** (código de saída 99), o que serve para barrar uma entrega em um pipeline de CI.

**Onde está:** `helpers/options.js`, no bloco `thresholds`.

```javascript
thresholds: {
  'http_req_duration{scenario:modelo_fechado}': ['p(95)<400'],  // latência: até 400 ms
  'http_req_failed{scenario:modelo_fechado}': ['rate<0.01'],    // erros: menos de 1%
  get_products_duration: ['p(95)<400'],
  post_orders_failed: ['rate<0.01'],
  checks: ['rate>0.99'],
}
```

O **SLO** (a meta de qualidade) do enunciado é "latência de até 400 ms". Acrescentamos o limite de 1% de erros.

### 5.5 Geração dinâmica de dados sem repetição

**O que é:** a API **não aceita dois cadastros com o mesmo e-mail**. Se todos os usuários virtuais usassem o mesmo e-mail, só o primeiro funcionaria. Então o teste **inventa um e-mail novo a cada vez**.

**Onde está:** `helpers/data/perfis.js`, função `emailUnico`.

```javascript
export function emailUnico() {
  return `cliente_${exec.vu.idInTest}_${exec.vu.iterationInInstance}_${Date.now()}@teste.com`;
}
```

O e-mail junta três informações que, combinadas, nunca se repetem: o número do usuário virtual, o número da repetição dele e o horário em milissegundos.
Exemplo: `cliente_3_12_1795997768740@teste.com`.

### 5.6 Reaproveitamento de dados de outra request

**O que é:** usar na etapa seguinte algo que a etapa anterior devolveu, como o QA copiando o token do login para as chamadas seguintes.

**Onde está:** `tests/testEcommerce.js`, função `jornada`. Há três reaproveitamentos:

| O que é reaproveitado | De onde vem | Onde é usado |
| --- | --- | --- |
| E-mail e senha | Gerados no cadastro | No login |
| **Token de autenticação** | Resposta do login | No carrinho e nos pedidos |
| Produto escolhido | Resposta da lista de produtos | Ao adicionar ao carrinho |

```javascript
const token = resLogin.json('token');            // guarda o token do login
...
adicionarAoCarrinho(token, produto.id, 1);       // usa o token e o produto que veio da lista
```

O **token** é como um crachá: depois do login, a API entrega um crachá, e você o mostra a cada pedido seguinte para provar quem é.

### 5.7 Variáveis de ambiente

**O que é:** valores que mudam **de fora do código**, sem editar arquivo. Útil para rodar o mesmo teste em outro ambiente (desenvolvimento, homologação).

**Onde está:** `helpers/config.js`.

```javascript
export const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';
```

Leia assim: "use a variável `BASE_URL` se ela existir; se não, use `http://localhost:3000`".
Para trocar: `k6 run -e BASE_URL=http://outro-endereco:3000 tests/testEcommerce.js`.

### 5.8 Massa de dados externa com SharedArray (Data Driven Test)

**O que é:** em vez de deixar os dados escritos dentro do código, eles ficam em um **arquivo separado** (aqui, um JSON), e o teste os lê. Isso se chama *Data Driven Test* (teste guiado por dados).
O **SharedArray** é a forma do k6 de ler esse arquivo **uma única vez** e compartilhar entre todos os usuários virtuais, em vez de cada um carregar a sua cópia, o que pouparia memória.

**Onde está:** o arquivo `fixtures/perfis.json` e a leitura em `helpers/data/perfis.js`.

```json
{ "nome": "Ana Souza", "senha": "senha123", "busca": "Notebook" }
```

```javascript
const perfis = new SharedArray('perfis', () =>
  JSON.parse(open('../../fixtures/perfis.json'))
);
```

Cada usuário virtual sorteia um perfil: usa o `nome` e a `senha` no cadastro e o termo `busca` na pesquisa de produtos.

### 5.9 Função setup

**O que é:** uma preparação que roda **uma única vez, antes** de a carga começar. Não é repetida por usuário.
Aqui ela faz duas coisas: confere se a API está no ar (se não estiver, o teste **para na hora** com uma mensagem clara) e busca a lista de categorias de produtos, que depois todos os usuários usam.

**Onde está:** `tests/testEcommerce.js` (função `setup`) e `helpers/requests/setup.js` (função `prepararTeste`).

```javascript
export function setup() {
  return prepararTeste();          // o que for devolvido chega a cada usuário como "dados"
}
```

### 5.10 Métricas customizadas

**O que é:** o k6 já mede várias coisas sozinho (tempo, erros...). **Métricas customizadas** são medidas **que nós criamos** para acompanhar o que é importante para o negócio.
Existem 4 tipos, e usamos os quatro para cada um dos 4 endpoints mais problemáticos:

| Tipo | O que guarda | Nossa métrica (exemplo) |
| --- | --- | --- |
| **Trend** | Uma série de valores, com média, mínimo, máximo e percentis | `post_orders_duration` (tempo de cada pedido) |
| **Counter** | Um contador que só cresce | `post_orders_reqs` (quantos pedidos foram tentados) |
| **Rate** | Um percentual | `post_orders_failed` (percentual de pedidos que falharam) |
| **Gauge** | O último valor observado | `post_orders_last_body_length` (tamanho da última resposta) |

**Onde está:** criadas em `helpers/metrics.js` e alimentadas em `helpers/requests/produtos.js` e `pedidos.js`.

```javascript
export const metricasCriarPedido = criarMetricas('post_orders', 201);
...
metricasCriarPedido.registrar(res);   // chamado depois de cada requisição
```

Os endpoints acompanhados são `GET /products`, `GET /search/products`, `POST /orders` e `GET /orders`, que são justamente os que a API degrada sob carga.
Essas métricas também alimentam os thresholds da seção 5.4.

### 5.11 Carga com modelo fechado (baseada em usuários virtuais)

**O que é:** você define **quantos usuários** ficam ativos ao mesmo tempo. Cada um só começa uma nova jornada quando termina a anterior.
**Analogia:** um restaurante com um número fixo de mesas. Quem está sentado só libera a mesa quando termina. Se a cozinha demora, as mesas ficam ocupadas mais tempo, e menos clientes são atendidos por minuto.
Serve para responder: "como o sistema se comporta com 10 usuários ao mesmo tempo?".

**Onde está:** `helpers/options.js`, cenário `modelo_fechado`, com o executor **`ramping-vus`**. A função executada é `fluxoFechado`, em `tests/testEcommerce.js` (com think time).

```javascript
modelo_fechado: {
  executor: 'ramping-vus',      // <- modelo FECHADO: sobe e desce a quantidade de usuários
  exec: 'fluxoFechado',
  stages: [ ...10 usuários... ],
}
```

### 5.12 Carga com modelo aberto (baseada em throughput)

**O que é:** você define **quantas jornadas começam por segundo** (a taxa de chegada, o *throughput*), independentemente de o sistema estar rápido ou lento.
**Analogia:** uma fila de clientes chegando na porta de uma loja, 15 por minuto, e não importa se o caixa está lento: eles continuam chegando.
Serve para responder: "e se chegarem 15 novos clientes por segundo?". É o modelo que mais se parece com o mundo real de um site público, e é o que **expõe os problemas** da API.

**Onde está:** `helpers/options.js`, cenário `modelo_aberto`, com o executor **`ramping-arrival-rate`**. A função executada é `fluxoAberto`, em `tests/testEcommerce.js` (**sem** think time, porque a taxa de chegada já define o ritmo e uma pausa só seguraria o usuário).

```javascript
modelo_aberto: {
  executor: 'ramping-arrival-rate',  // <- modelo ABERTO: sobe e desce a taxa de chegada
  exec: 'fluxoAberto',
  startTime: '50s',                  // começa depois do modelo fechado terminar
  preAllocatedVUs: 40,               // usuários virtuais já prontos
  maxVUs: 150,                       // teto, se a API ficar lenta e faltarem usuários
  stages: [ ...até 15 iterações por segundo... ],
}
```

**Diferença em uma linha:** no fechado você controla **quantas pessoas**; no aberto você controla **quantas chegam por segundo**.

| | Modelo fechado | Modelo aberto |
| --- | --- | --- |
| Executor | `ramping-vus` | `ramping-arrival-rate` |
| Controla | Quantidade de usuários (0 a 10) | Taxa de chegada (1 a 15 iterações/s) |
| Think time | Sim | Não |
| Se a API ficar lenta | Chegam menos jornadas por segundo | A chegada continua, e podem sobrar iterações sem atender |

### 5.13 Modularização de testes

**O que é:** em vez de um arquivo gigante com tudo, o código é **dividido em pedaços pequenos e reutilizáveis**, cada um com uma responsabilidade. Quem lê encontra o que procura, e mudar uma coisa (por exemplo, o endereço da API) exige mexer em um lugar só.

**Onde está:** na estrutura de pastas (seção 4). O teste principal só conta a história da jornada, e os detalhes ficam nos helpers:

- uma função por chamada da API (`helpers/requests/`);
- configuração em um lugar (`config.js`, `options.js`);
- dados e métricas separados (`data/`, `metrics.js`);
- o arquivo `tests/testEcommerce.js` apenas importa e organiza:

```javascript
import { cadastrar, login } from '../helpers/requests/auth.js';
import { criarPedido, listarPedidos } from '../helpers/requests/pedidos.js';
```

---

## 6. Como ler o resultado do teste

Ao final, o k6 imprime um resumo. O que olhar, nesta ordem:

1. **THRESHOLDS:** cada critério com ✓ (passou) ou ✗ (falhou). É a resposta direta: "a API atendeu a meta?".
2. **checks:** quais verificações falharam e em que porcentagem.
3. **http_req_duration:** o tempo de resposta. O mais importante é o **p(95)**: "95 de cada 100 requisições foram mais rápidas que esse tempo". A média pode enganar, e o p(95) mostra a experiência dos casos mais lentos.
4. **http_req_failed:** o percentual de requisições que deram erro.
5. **http_reqs:** quantas requisições foram feitas e quantas por segundo (throughput).
6. **dropped_iterations:** jornadas que o k6 **não conseguiu iniciar** no modelo aberto por falta de usuários virtuais, geralmente porque a API ficou lenta.

---

## 7. Resultados de uma execução

Execução de 29/11/2026, na máquina local. Os números variam um pouco a cada rodada, mas o comportamento se repete.

| Endpoint | Resultado | Meta | Status |
| --- | --- | --- | --- |
| `GET /products` | p(95) = **2,6 s** | até 400 ms | ✗ lento |
| `GET /search/products` | p(95) = **3,4 s** | até 400 ms | ✗ lento |
| `POST /orders` | **83%** de erros | até 1% | ✗ falha |
| `GET /orders` | **24,5%** de erros | até 1% | ✗ falha |
| Todas as requisições do modelo fechado | p(95) = **85 ms** | até 400 ms | ✓ |

---

## 8. Bônus: endpoints com lentidão e erros acima do esperado

O teste encontrou **quatro** endpoints fora do SLO (o enunciado pede pelo menos dois):

**Lentidão (latência acima de 400 ms)**

1. **`GET /products`:** a lentidão cresce conforme o número de requisições por segundo aumenta. Chegou a p(95) de 2,6 s.
2. **`GET /search/products`:** acima de certa carga a resposta salta de poucos milissegundos para cerca de 2 s. Chegou a p(95) de 3,4 s.

**Erros (respostas 503, "falha temporária")**

3. **`POST /orders`:** a partir de poucas requisições por segundo, a maior parte dos pedidos falha (83% na execução).
4. **`GET /orders`:** o percentual de erros cresce com a carga (24,5% na execução).

**Observação importante:** a API mede a **carga total** (todas as rotas somadas) por segundo.
Por isso os problemas só aparecem quando a carga é alta, e é por isso que o **modelo aberto** foi o que os revelou. No modelo fechado, com 10 usuários, a latência ficou boa (p(95) de 85 ms), embora já houvesse erros em `POST /orders`, porque 10 usuários já passam do limite desse endpoint.

**Evidências** (pasta `evidencias/`):

- `html-report.html`: relatório do web dashboard de uma execução completa;
- `saida-terminal.txt`: a saída do k6 com os thresholds violados.

Também apareceu um efeito do modelo aberto em `dropped_iterations` (cerca de 110 jornadas descartadas): como a API ficou lenta, os usuários virtuais ficaram ocupados, chegaram perto do limite de 150, e o k6 não conseguiu atender todas as chegadas.

---

## 9. Glossário rápido

| Termo | Significado simples |
| --- | --- |
| **API** | O "balcão" do sistema: o programa que recebe pedidos de outros programas e responde |
| **Endpoint** | Um endereço específico da API, como `/orders` para pedidos |
| **Requisição** | Uma chamada feita à API (um "pedido de informação" ou uma ação) |
| **Status 200 / 201** | Deu certo (201 = algo foi criado) |
| **Status 503** | O servidor falhou temporariamente |
| **VU (usuário virtual)** | Um cliente simulado pelo k6 |
| **Iteração** | Uma jornada completa de um usuário virtual (do cadastro ao último passo) |
| **Carga** | A quantidade de uso que o teste coloca no sistema |
| **Latência / tempo de resposta** | Quanto tempo a API leva para responder |
| **Throughput** | Quantas requisições ou jornadas por segundo |
| **p(95)** | O tempo abaixo do qual ficam 95% das respostas |
| **SLO** | A meta de qualidade combinada (aqui, até 400 ms) |
| **Threshold** | A regra que o k6 usa para aprovar ou reprovar o teste |
| **Check** | A verificação de uma resposta (ex.: "o status é 201?") |
| **Token** | O "crachá" recebido no login e usado nas chamadas seguintes |
| **Rampup / Rampdown** | Subida e descida gradual da carga |
| **Think time** | A pausa que simula o tempo de um usuário real |
| **Modelo fechado** | Carga definida pelo número de usuários simultâneos |
| **Modelo aberto** | Carga definida pela taxa de chegada por segundo |
| **SharedArray** | Forma do k6 de compartilhar dados de um arquivo entre todos os usuários virtuais |
| **Setup** | Preparação que roda uma única vez antes da carga |
| **Modularização** | Dividir o código em pedaços pequenos e reutilizáveis |

---

## 10. Observações

- A API é didática e guarda os dados **em memória**: a cada reinício ela volta ao estado inicial.
- Os problemas de lentidão e erro são **intencionais** na API do professor, para fins de aprendizado.
- Os valores de tempo variam conforme a máquina e o momento da execução.