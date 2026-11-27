# PB-06 a PB-08, PB-12 e PB-13 — Painel e preparação de produtos

**Approved**: 2026-11-27 - user: "seguiremos suas sugestões sempre, inicie o plano, use suas recomendações a possíveis perguntas e faça a implementação, se quiser crie um AGENTS.md para deixar claro essas instruções e quando acabar de implementar um pode iniciar o planejamento e implementação do próximo agrupamento"
**Approval basis**: autorização antecipada com decisões delegadas.
**Settled mid-build:** none
**Review:** sent at 96a0ec4
**Fix pass:** done - cobertura automatizada adicionada para os estados de carregamento e lista vazia apontados na revisão. A revisão aprovou a implementação.

## Problem

A loja só consegue preencher o catálogo pelo comando de demonstração. A pessoa responsável não tem como consultar ou preparar produtos pela interface. O PRD não informa número de responsáveis.

Uma pessoa autorizada poderá entrar no painel, consultar produtos de qualquer status e criar ou editar os registros que prepara para a publicação.

## Shape

O painel reutiliza o servidor, o catálogo, a paginação e o formato de erros públicos. Sessões, autorização, validações e persistência são testadas nos manipuladores HTTP usando SQLite real.

1. `AdminPanel` (new) consulta e inicia a sessão pela API `server` (exists).
2. `server` (exists) autentica e verifica a permissão em todas as operações administrativas usando contas e sessões em SQLite (door 1).
3. `server` (exists) consulta ou atualiza o catálogo SQLite usando as regras de produto e a interface administrativa (door 2).
4. `AdminPanel` (new) apresenta listagem, detalhes, formulário ou orientação para corrigir a falha.

```mermaid
sequenceDiagram
    participant Panel as AdminPanel - new
    participant API as server - exists
    participant DB as SQLite - door 1
    Panel->>API: 1. Consulta ou inicia sessão
    API->>DB: 2. Verifica sessão e permissão
    API->>DB: 3. Consulta ou grava produto autorizado
    API-->>Panel: 4. Envia resultado ou erro
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | Conta possui permissão `admin` ou `viewer`. A edição preserva o status existente. |
| stored data | Migração cria contas, sessões, limites de login e chaves de criação sem regravar os produtos já persistidos, conforme AD-003. |
| readers | O painel lê todos os status. Alterações a produtos que já estejam publicados aparecem na próxima leitura pública de AD-002. |

```mermaid
erDiagram
    ACCOUNT ||--o{ SESSION : "inicia"
    ACCOUNT ||--o{ PRODUCT_CREATION : "registra operação"
    PRODUCT
    LOGIN_LIMIT
```

New: contas com e-mail único, sessões com expiração e hash do identificador, limites de login e chaves de criação únicas por conta.

```mermaid
stateDiagram-v2
    [*] --> Consultando
    Consultando --> Login : 401
    Consultando --> Painel : conta admin
    Consultando --> AcessoNegado : conta viewer
    Consultando --> Falha : falha de rede
    Falha --> Consultando : tentar novamente
    Login --> Painel : autenticação admin
    Login --> AcessoNegado : autenticação viewer
    Painel --> Login : sair ou sessão expirar
    AcessoNegado --> Login : sair
    Painel --> Formulario : cadastrar ou editar
    Formulario --> Painel : salvar ou voltar
```

## Surface

| Route | In | Out | Status | Who |
| --- | --- | --- | --- | --- |
| `GET /admin` | Nenhum | Interface de sessão e gestão | 200 | anyone |
| `POST /api/v1/auth/login` | JSON `email`, `password` e Origin permitido | `{id,email,role}` e cookie | 200, 400, 401, 403, 429, 500 | anyone |
| `GET /api/v1/auth/session` | Cookie | `{id,email,role}` | 200, 401, 500 | Sessão válida |
| `POST /api/v1/auth/logout` | Cookie e Origin permitido | Invalida sessão e limpa cookie | 204, 401, 403, 500 | Sessão válida |
| `GET /api/v1/admin/products` | Cookie, `page`, `pageSize` | Produtos de todos os status, campos administrativos e paginação | 200, 400, 401, 403, 500 | Administrador |
| `GET /api/v1/admin/products/:id` | Cookie, ID inteiro positivo | Produto com status e datas UTC | 200, 400, 401, 403, 404, 500 | Administrador |
| `POST /api/v1/admin/products` | Nome, descrição, preço e imagem opcionais. Chave de idempotência opcional. | Produto criado como `draft` | 201, 400, 401, 403, 409, 500 | Administrador |
| `PATCH /api/v1/admin/products/:id` | Pelo menos um campo permitido, com os opcionais aceitando `null` | Produto com alteração persistida | 200, 400, 401, 403, 404, 500 | Administrador |

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Conta local | E-mail único, senha com scrypt e salt individual, sessão opaca de 8 h com hash no SQLite, cookie HttpOnly e SameSite=Strict com Secure em produção, Origem exata em operações de escrita | Provedor externo exigiria conta e integração que a loja ainda não precisa para o painel inicial. |
| 2. Criação e edição | Campos conforme o §11 do PRD, resposta administrativa com status e datas, chave de criação por conta com resposta reproduzível durante 24 horas | Repetir POST após falha de conexão pode duplicar o rascunho. |

## Criteria

### S1: Entrar e consultar a lista (P1)

Uma pessoa administradora entra, consulta a lista paginada e encerra a sessão.

**Acceptance Criteria**

1. WHEN uma pessoa envia credenciais válidas a partir da origem configurada THEN a API SHALL criar uma sessão com duração de oito horas, armazenar apenas o hash do token e usar cookie HttpOnly, SameSite=Strict e Secure em produção.
2. IF a pessoa não tiver uma sessão válida, a sessão estiver expirada ou tiver sido encerrada THEN a próxima consulta protegida SHALL responder 401. IF a conta válida tiver a permissão `viewer` THEN operações administrativas SHALL responder 403.
3. IF a pessoa exceder cinco tentativas por combinação IP/e-mail ou vinte por IP em 15 min THEN a API SHALL responder 429 com `Retry-After`. IF a origem do login ou logout não for a configurada THEN a API SHALL responder 403.
4. WHEN a pessoa administradora consulta o painel THEN a lista SHALL mostrar nome e status de todos os produtos, mais recentes primeiro, com até 20 por página, controles de página, carregamento, vazio e opção de retentativa.
5. WHEN a pessoa usa `Entrar` ou `Sair` THEN o painel SHALL enviar a operação e apresentar o estado da sessão. IF a sessão falhar, expirar ou não tiver a permissão THEN o painel SHALL apresentar recuperação ou acesso negado conforme o retorno.
6. WHEN o operador local provisiona ou redefine uma conta pelo comando THEN a nova senha SHALL ser válida e sessões anteriores da conta SHALL ser invalidadas sem afetar outras contas.

### S2: Cadastrar um rascunho e consultar seus dados (P1)

Uma pessoa autorizada cria um produto no painel e consulta seus dados.

**Acceptance Criteria**

7. WHEN uma pessoa autorizada aciona `Novo produto`, preenche dados válidos e salva THEN a API SHALL criar como `draft` e o painel SHALL confirmar a criação e mostrar o resultado.
8. IF o cadastro contiver campos desconhecidos, nome ou descrição em branco, preço negativo, opção de imagem inválida, JSON malformado ou origem diferente THEN a API SHALL rejeitar sem gravar.
   - Preço ausente, zero e centavos inteiros são válidos. Nome com espaços nas pontas é aparado. Imagens HTTPS e as imagens locais de demonstração são aceitas.
9. WHEN a pessoa consulta um produto existente pelo ID THEN a API SHALL devolver dados, status e datas persistidos, e o painel SHALL mostrá-los. IF o ID for inválido ou o produto não existir THEN a API SHALL responder 400 ou 404, respectivamente.
10. IF uma criação tiver falha de comunicação THEN o painel SHALL oferecer retentativa. WHEN a mesma chave e dados forem reenviados THEN a API SHALL devolver o resultado anterior sem duplicar o registro. IF a chave for reaproveitada com outros dados THEN a API SHALL retornar 409.

### S3: Editar dados existentes (P1)

Uma pessoa autorizada edita um produto sem perder dados em caso de erro.

**Acceptance Criteria**

11. WHEN a pessoa abre `Editar`, altera um produto e salva THEN o painel SHALL apresentar os valores gravados e confirmar o resultado. A API SHALL preservar os campos omitidos e limpar opcionais enviados como `null`.
12. IF a edição tiver campos ou valores inválidos, zero campos permitidos ou deixar um produto publicado inválido THEN a API SHALL rejeitar a alteração e preservar o registro completo.
   - Nome e descrição continuam obrigatórios e não vazios. Preço e imagem são opcionais nos dois estados. Uma alteração inválida de nome com preço válido não altera nenhum dos dois.
13. IF uma gravação falhar THEN o painel SHALL comunicar validação ou falha de comunicação e mostrar a retentativa apropriada. WHILE a tela estiver em 320, 768 ou 1440 px, lista e formulário SHALL ser utilizáveis por teclado sem rolagem horizontal.

## Out of scope

| Excluded | Why |
| --- | --- |
| Publicar, despublicar, remover ou restaurar por API ou painel | Pertencem aos agrupamentos seguintes. |
| Cadastro público, recuperação por e-mail e upload de imagens | O operador provisiona e redefine localmente. As imagens são referências. |

## Assumptions

| Question | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Quem resolve as escolhas? | O agente decide com base nas recomendações e no PRD. | user delegated | y |
| Quem pode operar? | Contas locais provisionadas pelo operador, com papéis admin e viewer. | Uma única loja pode manter suas contas sem cadastro público. | n |
| O que é obrigatório para produtos publicados? | Nome e descrição. Imagem e preço em BRL continuam opcionais. | A interface pública já suporta ausência desses campos. | n |
| Como evitar duplicação no cadastro? | Uma chave reutilizada na retentativa após falha de comunicação. | Uma resposta perdida não causa outro rascunho. | n |

**Open questions:** none - resolvidas por delegação para esta entrega.

## Sources

- [Pedido do usuário](request.md)
- [Backlog](../../../PRODUCT_BACKLOG.md) - PB-06, PB-07, PB-08, PB-12 e PB-13.
- [PRD](../../../PRD.md) - contratos e requisitos administrativos.
