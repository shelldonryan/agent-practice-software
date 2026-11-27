# State

## Decisions

### AD-001 — Cliente da landing page

- Status: active
- Decisão: o cliente da landing page fica em `client/`, usa React com TypeScript e Vite, com dados de demonstração locais e imagens locais; testes usam Vitest e Testing Library.
- Justificativa: base aprovada para a primeira entrega, reutilizável pelas próximas seções e pela integração futura.

### AD-002 — Catálogo público e persistência

- Status: active
- Decisão: `server/` usa Node 24 e SQLite via `node:sqlite`, com migrações versionadas. Produtos usam ID inteiro crescente, status inicial `draft`, preço opcional em centavos e imagem opcional. A API pública usa `/api/v1/products`, lista apenas `published` em ordem decrescente de ID e usa mesma origem no navegador. A loja de demonstração usa BRL.
- Justificativa: preserva o contrato proposto no PRD e permite desenvolver API e interface juntas sem compartilhar acesso ao arquivo SQLite.
