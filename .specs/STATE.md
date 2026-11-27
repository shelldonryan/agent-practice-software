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

### AD-003 — Administração do catálogo

- Status: active
- Decisão: o painel `/admin` usa contas locais de operador com papéis `admin` e `viewer`, sessão de oito horas e origem exata para escritas. Nome e descrição são obrigatórios em ambos os status. Valores opcionais em BRL e referências HTTPS ou imagens locais de demonstração são aceitos. O cadastro administrativo aceita uma chave de idempotência por conta.
- Justificativa: para uma loja, o provisionamento por operador reduz o escopo de acesso. O formulário e a API compartilham o contrato do catálogo e permitem retentativa segura.

### AD-004 — Visibilidade do catálogo

- Status: active
- Decisão: `PATCH /api/v1/admin/products/:id` aceita `status` igual a `draft` ou `published`. Qualquer resultado publicado valida o registro inteiro. Retirar da publicação pode ocultar registro legado antes da correção dos dados.
- Justificativa: há uma única regra de atualização e a loja pode retirar imediatamente um produto com dados inválidos.

### AD-005 — Remoção por arquivamento

- Status: active
- Decisão: DELETE administrativo registra `products.archived_at` em UTC. Leituras e edições usuais só acessam produtos ativos. Repetir DELETE em um produto já arquivado responde 204 e preserva a data. O painel exige confirmação.
- Justificativa: a loja pode retirar um produto da gestão e da oferta sem descartar seu histórico.

### AD-006 — Operação e recuperação

- Status: active
- Decisão: produção executa um processo Node com TLS e origem única. O SQLite reside em volume privado externo ao repositório. O procedimento usa backup diário com sete cópias e teste mensal de restauração em arquivo separado. Restaurar invalida sessões da cópia.
- Justificativa: a topologia mantém o isolamento do SQLite e permite testar a recuperação do catálogo antes da liberação.
