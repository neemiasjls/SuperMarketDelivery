# Supermercado Vila Aurora — delivery de mercado

[![CI](https://github.com/neemiasjls/SuperMarketDelivery/actions/workflows/ci.yml/badge.svg)](https://github.com/neemiasjls/SuperMarketDelivery/actions/workflows/ci.yml)

Loja online de supermercado com entrega agendada: o cliente navega pelo catálogo, monta o
carrinho, escolhe a janela de entrega, paga por Pix ou na entrega e acompanha o pedido. A loja
tem um painel para tocar a operação: pedidos, produtos, preços e estoque.

> Projeto de portfólio. A loja, os contatos e os produtos são fictícios, e o Pix é uma
> simulação que não movimenta dinheiro.

## O que tem

**Para o cliente**
- Catálogo por departamento e categoria, busca, ofertas e mais vendidos, servido pela API
- Carrinho que confere preço e estoque no servidor antes de fechar o pedido
- Checkout em etapas: endereço, janela de entrega (com lotação por horário), pagamento e revisão
- Pix com 5% de desconto (QR de demonstração, expira em 30 minutos) ou pagamento na entrega
  com cartão, dinheiro (com troco) ou vale-alimentação
- Frete de R$ 9,90, grátis a partir de R$ 100
- Acompanhamento do pedido com linha do tempo e cancelamento enquanto não entrou em separação
- Conta: dados, senha, endereços, download dos próprios dados e exclusão da conta (LGPD)

**Para a loja (`/admin`)**
- Resumo do dia e da semana, pedidos por status e alerta de estoque baixo
- Pedidos: busca, filtros e avanço de status pelo caminho permitido
- Produtos: cadastro, edição rápida de preço e estoque, ofertas e retirada da loja

## Tecnologias

| Camada | Stack |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Zustand |
| Backend | Node.js, Express 5, TypeScript, Zod, Prisma 6 |
| Banco | PostgreSQL 16 |
| Testes | Vitest + Supertest (regras de negócio e API contra um Postgres real) |
| Infra | Docker Compose, GitHub Actions, Dependabot |

## Estrutura

```
backend/                API (porta 5002)
  prisma/               schema, migrations, seed e catálogo inicial
  src/config            leitura e validação do ambiente
  src/domain            regras: preço e frete, janelas de entrega, status, endereço
  src/middleware        sessão, CSRF, erros
  src/routes            auth, products, store, orders, addresses, admin
  src/services          operações de pedido (status, estoque, expiração do Pix)
  tests/                testes de domínio e de API
supermarket-app/        site (porta 5175)
  app/                  páginas (loja, checkout, conta, pedidos, admin, institucionais)
  components/           interface
  lib/                  cliente da API, leitura do catálogo no servidor, regras de exibição
  store/                carrinho e sessão (Zustand)
  proxy.ts              Content Security Policy por requisição
docker-compose.yml      Postgres para desenvolvimento
docker-compose.prod.yml banco + API + site para produção
```

## Como rodar

Pré-requisitos: [Node.js](https://nodejs.org) 20+ e [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
git clone https://github.com/neemiasjls/SuperMarketDelivery.git
cd SuperMarketDelivery

# 1. Variáveis de ambiente (use a mesma senha do Postgres nos dois arquivos)
cp .env.example .env
cp backend/.env.example backend/.env

# 2. Banco, tabelas e catálogo
docker compose up -d postgres
npm install --prefix backend
npm run prisma:deploy --prefix backend
npm run seed --prefix backend

# 3. Site e API
npm install
npm install --prefix supermarket-app
npm run dev
```

Abra http://localhost:5175.

Para criar o administrador, preencha `ADMIN_EMAIL` e `ADMIN_PASSWORD` em `backend/.env` e rode
`npm run seed --prefix backend` de novo. Depois entre no site com esse e-mail e abra `/admin`.

No Windows, depois da primeira configuração: `.\start.ps1` sobe tudo em segundo plano e
`.\stop.ps1` encerra.

## Testes

```bash
npm test --prefix backend
```

Os testes de API usam o mesmo Postgres do desenvolvimento em um schema separado (`vitest`),
então não tocam nos dados da loja. Cobrem sessão, CSRF, isolamento entre clientes, cálculo do
pedido, estoque sob concorrência, Pix e permissões do painel.

## Produção

```bash
cp production.env.example .env.production   # preencha os valores
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

O site fica em `127.0.0.1:5175`; coloque um proxy com HTTPS na frente. O banco e a API não são
expostos. Em produção o cookie de sessão exige HTTPS e o Pix de demonstração fica desligado.

## API

| Método | Rota | Descrição | Acesso |
|---|---|---|---|
| GET | `/api/health` | Situação da API e do banco | público |
| GET | `/api/store` | Regras de frete, desconto e pagamento | público |
| GET | `/api/products` | Catálogo (`q`, `department`, `category`, `offer`, `bestseller`, `featured`, `ids`, `sort`, `page`, `limit`) | público |
| GET | `/api/products/:slug` | Produto e relacionados | público |
| GET | `/api/delivery/slots` | Dias e janelas de entrega disponíveis | público |
| POST | `/api/auth/register`, `/login`, `/logout` | Cadastro e sessão | público |
| GET | `/api/auth/session` | Quem está logado (ou `user: null`) | público |
| PATCH / DELETE | `/api/auth/me` | Alterar dados / excluir a conta | cliente |
| POST | `/api/auth/password` | Trocar a senha | cliente |
| GET | `/api/auth/export` | Baixar os próprios dados | cliente |
| GET / POST / PATCH / DELETE | `/api/addresses` | Endereços | cliente |
| GET / POST | `/api/orders` | Listar e criar pedidos | cliente |
| GET | `/api/orders/:id` | Pedido com linha do tempo | cliente |
| PATCH | `/api/orders/:id/cancel` | Cancelar | cliente |
| POST | `/api/orders/:id/pix/simulate` | Confirmar o Pix de demonstração | cliente |
| GET | `/api/admin/stats` | Resumo da operação | admin |
| GET / PATCH | `/api/admin/orders` | Pedidos e mudança de status | admin |
| GET / POST / PATCH / DELETE | `/api/admin/products` | Produtos | admin |

## Segurança

Sessão em cookie `httpOnly`, proteção contra CSRF, validação de toda entrada, Content Security
Policy com nonce, limites de requisição, trilha de auditoria e valores sempre calculados no
servidor. O detalhe de cada proteção, e o que ainda não está coberto, está em
[SECURITY.md](SECURITY.md).

## Autor

Desenvolvido por **Neemias**.
