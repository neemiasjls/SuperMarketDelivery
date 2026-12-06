# Segurança

Resumo das proteções do projeto e de onde cada uma está no código. Os testes em
`backend/tests/api.test.ts` exercitam a maior parte delas.

## Sessão e autenticação
- Senhas com bcrypt (custo 12) e política de senha forte validada no servidor.
- Sessão em cookie `httpOnly`, `SameSite=Lax` e, em produção, `Secure` com prefixo `__Host-`
  (`backend/src/middleware/auth.ts`). Nenhum token fica acessível ao JavaScript da página.
- JWT HS256 com algoritmo e emissor fixos; a cada requisição o servidor confere no banco se o
  usuário existe e se a versão do token ainda vale. Sair ou trocar a senha invalida os tokens
  antigos no servidor.
- Login: resposta idêntica para e-mail inexistente, senha errada e conta bloqueada, com tempo
  de resposta equivalente; bloqueio de 15 minutos após 5 erros; limite de tentativas por IP.
- Painel administrativo: papel conferido no banco em toda chamada; quem não é administrador
  recebe 404. Ninguém se cadastra como administrador (o papel vem só do seed).

## Requisições
- CSRF: alterações exigem origem autorizada e o cabeçalho `X-Requested-With`
  (`backend/src/middleware/security.ts`), além do `SameSite` do cookie.
- CORS restrito às origens de `FRONTEND_URL`. O navegador fala só com o próprio site, que
  repassa `/api` ao backend.
- Toda entrada passa por esquemas Zod: tipos, tamanhos e formatos são validados e campos
  desconhecidos são descartados (`backend/src/lib/http.ts`).
- Limite de corpo (100 kB), limite global de requisições e limites específicos para login,
  troca de senha e cadastro.
- Erros nunca devolvem stack, SQL ou mensagem interna; o detalhe fica só no log, que não
  registra corpo de requisição, cookie ou senha.

## Dados e regras de negócio
- Preço, frete, desconto e total são sempre calculados no servidor a partir do banco.
- Dinheiro em centavos (inteiros). Estoque reservado na mesma transação do pedido; a troca de
  status trava a linha do pedido, então cancelamentos simultâneos não devolvem estoque em dobro.
- Toda consulta de pedido, endereço ou conta filtra pelo usuário da sessão.
- Acesso ao banco só via Prisma (consultas parametrizadas).
- Ações sensíveis ficam em trilha de auditoria (`audit_logs`).
- LGPD: a pessoa baixa os próprios dados e exclui a conta em "Minha conta".

## Navegador
- Content Security Policy com nonce por requisição e `strict-dynamic`, sem `unsafe-inline`
  nem `unsafe-eval` para scripts em produção (`supermarket-app/proxy.ts`).
- `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` e, em produção,
  HSTS de dois anos (`supermarket-app/next.config.ts`; Helmet na API).
- O site não coleta dados de cartão. O Pix é uma simulação e fica desligado em produção por padrão.

## Infraestrutura
- Segredos só em `.env` (fora do versionamento); a API não sobe com `JWT_SECRET` curto.
- Em produção o banco não é publicado fora da rede dos containers; API e site rodam sem root,
  sem capacidades extras e com `no-new-privileges` (`docker-compose.prod.yml`).
- CI roda build, testes e `npm audit` das dependências de produção; Dependabot semanal.

## Limites conhecidos
- O isolamento entre clientes é feito na aplicação, não por Row Level Security no Postgres.
- O cadastro responde 409 para e-mail já usado (sem envio de e-mail não há como confirmar a
  posse do endereço); o limite de cadastros por IP reduz a enumeração.
- Não há segundo fator de autenticação nem recuperação de senha por e-mail.
- O bloqueio após 5 senhas erradas vale para a conta: quem conhece o e-mail de alguém consegue
  travar o login dessa pessoa por 15 minutos.
- Pedido com pagamento na entrega reserva estoque sem pagamento (até 5 pedidos abertos por conta).
- O limite de requisições por visitante depende de `FRONT_PROXY_HOPS` bater com o número real
  de proxies na frente do site e de esse proxy sobrescrever o `X-Forwarded-For`. O site descarta
  o IP informado pelo próprio visitante (`supermarket-app/proxy.ts`); sem proxy na frente, todos
  os visitantes dividem o mesmo limite.

## Relatar um problema
Abra uma issue no repositório descrevendo o problema, sem publicar dados sensíveis.
