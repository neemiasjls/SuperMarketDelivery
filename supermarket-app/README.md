# Supermercado Vila Aurora (front-end)

Loja online fictícia de supermercado com entrega, feita como projeto de portfólio. Este diretório é o
front-end: catálogo, carrinho, checkout, conta e pedidos. Next.js 16 (App Router), React 19, Tailwind v4 e
Zustand.

## Como rodar

O site depende do backend (API em `http://localhost:5002`). Suba o backend e o banco antes, ou use o
`start.ps1` da raiz do repositório, que sobe tudo.

```bash
npm install
npm run dev
```

O site abre em `http://localhost:5175`.

## Variáveis de ambiente

Copie `.env.example` para `.env.local` se precisar mudar os padrões.

| Variável | Para que serve |
|---|---|
| `BACKEND_INTERNAL_URL` | Endereço do backend visto pelo servidor do Next (não vai para o navegador) |
| `NEXT_PUBLIC_SITE_URL` | Endereço público do site, usado em sitemap e metadados |

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento na porta 5175 |
| `npm run build` | Build de produção |
| `npm run start` | Serve o build na porta 5175 |
| `npm run lint` | Verificação com ESLint |

## Estrutura

```
app/          rotas (páginas, layout e estilos globais)
components/   componentes de interface (layout, produto, ui, auth, institutional)
lib/          utilitários, cliente da API e regras comerciais exibidas no site
store/        estado global (Zustand): carrinho e sessão
types/        tipos compartilhados
public/       arquivos estáticos
proxy.ts      cabeçalhos de segurança e CSP
```

Telefones, endereço e nome da loja são fictícios de propósito.
