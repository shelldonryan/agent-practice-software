# PB-09 e PB-14 — Publicação pelo painel

**Approved**: 2026-11-27 - user: "seguiremos suas sugestões sempre, inicie o plano, use suas recomendações a possíveis perguntas e faça a implementação, se quiser crie um AGENTS.md para deixar claro essas instruções e quando acabar de implementar um pode iniciar o planejamento e implementação do próximo agrupamento"
**Approval basis**: autorização antecipada com decisões delegadas.
**Settled mid-build:** none
**Review:** sent at 4e95237
**Fix pass:** done - o teste compara o registro integral antes e depois de publicação inválida. A revisão aprovou a implementação.

## Problem

A pessoa responsável consegue preparar produtos no painel, mas não consegue decidir quando aparecem na landing page. O catálogo público já filtra por status, conforme AD-002.

A pessoa administradora poderá publicar ou voltar a rascunho pelo painel. A consulta pública seguinte refletirá o novo status.

## Shape

A entrega reutiliza a ação de editar, a proteção administrativa e a validação de campos do produto. A validação de publicação roda na mesma transação testada que grava o estado.

1. `ProductDetail` (exists) solicita uma mudança explícita para `draft` ou `published`.
2. `server` (exists) verifica sessão, papel e origem, valida o resultado da mudança e grava o status no SQLite (exists).
3. `ProductDetail` (exists) apresenta o status atualizado ou a falha. A próxima consulta da `ProductSection` (exists) recebe o catálogo atualizado.

```mermaid
sequenceDiagram
    participant Panel as ProductDetail - exists
    participant API as server - exists
    participant DB as SQLite - exists
    participant Catalog as ProductSection - exists
    Panel->>API: 1. Solicita novo status
    API->>DB: 2. Valida e grava na mesma transação
    API-->>Panel: 3. Devolve resultado
    Catalog->>API: 3. Consulta a oferta publicada
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | A ação de publicar valida o produto completo, conforme AD-003 e AD-004. |
| stored data | A transição atualiza o status e a data de modificação. A estrutura existente suporta os dois status. |
| readers | O detalhe administrativo mostra a mudança. A próxima leitura pública inclui o novo publicado ou exclui o rascunho. |

```mermaid
erDiagram
    PRODUCT
```

New: nothing - a transição atualiza o produto existente.

```mermaid
stateDiagram-v2
    [*] --> Rascunho
    Rascunho --> Publicado : publicar após validação
    Publicado --> Rascunho : voltar a rascunho
```

## Surface

| Route | In | Out | Status | Who |
| --- | --- | --- | --- | --- |
| `PATCH /api/v1/admin/products/:id` | Os campos existentes e `status` opcional igual a `draft` ou `published` | Produto administrativo atualizado ou envelope de erro | 200, 400, 401, 403, 404, 500 | Administrador |

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| Contrato de visibilidade | Acrescentar `status` à operação PATCH existente, validando o resultado completo antes de publicar | Endpoints adicionais duplicariam autorização e validação da edição. |

## Criteria

### S1: Controlar a presença de um produto no catálogo (P1)

Uma pessoa administradora muda o status no painel e confere a próxima consulta pública.

**Acceptance Criteria**

1. WHEN a pessoa administradora aciona `Publicar produto` no detalhe THEN o painel SHALL mostrar `Publicado` e confirmar a operação. A próxima consulta pública deverá incluir o produto.
2. WHEN a pessoa administradora aciona `Voltar a rascunho` THEN o painel SHALL mostrar `Rascunho` e confirmar a operação. A próxima consulta pública deverá omitir o produto.
3. IF o status solicitado for desconhecido ou o resultado publicado não tiver nome e descrição válidos ou contiver opcionais inválidos THEN a API SHALL retornar 400 sem alteração parcial.
   - Preço e imagem ausentes são permitidos. Publicar com preço negativo ou com imagem inválida é rejeitado. Os campos podem ser corrigidos na mesma operação. Voltar a rascunho apenas pelo status pode retirar um registro legado com dados inválidos da oferta.
4. IF alguém alterar o status sem sessão, sem permissão ou de outra origem THEN a API SHALL retornar 401 ou 403, preservando o produto.
5. WHEN a mesma mudança de status for repetida após falha de resposta THEN a API SHALL devolver o resultado persistido sem alterar novamente a data. A visibilidade SHALL persistir depois de reiniciar a API.
6. IF a mudança falhar THEN o painel SHALL apresentar a mensagem. Para falha de comunicação, oferecerá `Tentar novamente` com o mesmo status solicitado.
7. WHILE o painel estiver em 320, 768 ou 1440 px, a pessoa SHALL poder usar as ações por teclado e ler o resultado sem rolagem horizontal.

## Out of scope

| Excluded | Why |
| --- | --- |
| Exclusão, arquivamento e restauração | Fluxo de remoção no agrupamento seguinte. |

## Assumptions

| Question | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Quem resolve as escolhas? | O agente registra recomendações conforme a autorização. | user delegated | y |
| Quais dados são obrigatórios antes de publicar? | Nome e descrição válidos, com imagem e preço opcionais. | A página já trata os opcionais ausentes, conforme AD-003. | n |
| O que a próxima consulta mostra? | A visibilidade atual, sem depender de expiração de cache. | A consulta pública reflete o status gravado. | n |

**Open questions:** none - resolvidas por delegação.

## Sources

- [Pedido do usuário](request.md)
- [Backlog](../../../PRODUCT_BACKLOG.md) - PB-09 e PB-14.
- [PRD](../../../PRD.md) - requisitos API-02, API-03, ADM-01 e ADM-02.
