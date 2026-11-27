# PB-10 e PB-15 — Remoção por arquivamento

**Approved**: 2026-11-27 - user: "seguiremos suas sugestões sempre, inicie o plano, use suas recomendações a possíveis perguntas e faça a implementação, se quiser crie um AGENTS.md para deixar claro essas instruções e quando acabar de implementar um pode iniciar o planejamento e implementação do próximo agrupamento"
**Approval basis**: autorização antecipada com decisões delegadas.
**Settled mid-build:** none
**Review:** sent at f428ba4
**Fix pass:** done - no changes needed

## Problem

A pessoa responsável pode retirar a publicação de um produto, mas ainda o vê junto aos registros que mantém. Os produtos descontinuados ocupam espaço na gestão cotidiana. O PRD delega a escolha da política de remoção.

A pessoa administradora poderá confirmar o arquivamento, que retira o item da oferta e da gestão ativa preservando o registro no SQLite.

## Shape

A entrega reutiliza a sessão, os filtros e a tela de detalhes. A marcação e os filtros de todas as leituras são exercitados nos testes em SQLite.

1. `ProductDetail` (exists) pede confirmação antes de enviar DELETE (door 1).
2. `server` (exists) valida sessão, papel e origem e arquiva o produto no SQLite (door 2).
3. `ProductAdmin` (exists) confirma a ação e recarrega a lista ativa. `ProductSection` (exists) recebe só publicados ativos na consulta seguinte.

```mermaid
sequenceDiagram
    participant Detail as ProductDetail - exists
    participant API as server - exists
    participant DB as SQLite - door 2
    participant List as ProductAdmin - exists
    participant Page as ProductSection - exists
    Detail->>API: 1. Solicita arquivamento confirmado
    API->>DB: 2. Marca produto como arquivado
    List->>API: 3. Atualiza lista ativa
    Page->>API: 3. Consulta publicados ativos
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | O arquivamento é independente de status e preserva os dados, conforme AD-005. |
| stored data | Migração adiciona `archived_at` opcional em UTC. Registros existentes começam ativos. |
| readers | As listagens pública e administrativa, a consulta por ID e a edição omitem registros arquivados. |

```mermaid
erDiagram
    PRODUCT
```

New: nothing - data de arquivamento opcional na entidade existente, pela porta 2.

```mermaid
stateDiagram-v2
    [*] --> Ativo
    Ativo --> Arquivado : confirmar arquivamento
```

## Surface

| Route | In | Out | Status | Who |
| --- | --- | --- | --- | --- |
| `DELETE /api/v1/admin/products/:id` | Cookie, origem permitida e ID positivo | Sem corpo quando o ID foi arquivado ou já estava arquivado | 204, 400, 401, 403, 404, 500 | Administrador |

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Interface de remoção | DELETE devolve 204 também quando repete para ID já arquivado; ID inexistente retorna 404 | Retentativa com erro após gravação impediria o painel de confirmar uma resposta perdida. |
| 2. Remoção por arquivamento | `products.archived_at` em UTC, opcional e indexado pelas consultas ativas | Exclusão permanente descartaria dados históricos na primeira remoção. |

## Criteria

### S1: Arquivar um produto com confirmação (P1)

Um administrador confirma a remoção e vê o produto sair das listas ativas.

**Acceptance Criteria**

1. WHEN a pessoa usa `Arquivar produto` no detalhe THEN o painel SHALL apresentar a confirmação com o nome do produto e a opção `Cancelar`. WHEN cancelar THEN nenhuma requisição de remoção deverá ser feita.
2. WHEN um administrador confirma `Confirmar arquivamento` THEN a API SHALL retornar 204 e gravar a data sem apagar os dados do produto. O painel voltará à lista, confirmará o arquivamento e o registro ficará fora das duas listagens seguintes e dos respectivos totais.
   - Um publicado arquivado some do catálogo público. Arquivar um rascunho reduz apenas o total administrativo.
3. IF a API receber DELETE sem sessão válida, sem permissão, de outra origem ou com ID inválido ou inexistente THEN SHALL retornar 401, 403, 400 ou 404 conforme a causa, preservando o catálogo.
4. WHEN a pessoa tenta abrir ou editar um produto arquivado por ID THEN a API SHALL devolver 404. Repetir DELETE para o mesmo ID SHALL devolver 204 e preservar a data de arquivamento. O estado persiste ao reabrir o SQLite.
5. IF a resposta da remoção falhar THEN o painel SHALL manter o contexto da confirmação, mostrar a falha e oferecer retentativa da mesma remoção.
6. WHILE o painel estiver em 320, 768 ou 1440 px, a confirmação e o cancelamento SHALL ser utilizáveis por teclado sem rolagem horizontal.

## Out of scope

| Excluded | Why |
| --- | --- |
| Restauração pela interface e exclusão física | A primeira política de remoção registra o arquivamento e preserva o histórico. |

## Assumptions

| Question | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Quem resolve as escolhas? | O agente registra recomendações conforme autorização. | user delegated | y |
| Arquivar ou apagar? | Arquivar sob confirmação e ocultar das consultas ativas. | Permite preservar os dados de um produto descontinuado. | n |
| Onde continuar após o arquivamento? | Primeira página da lista, com confirmação. | Garante uma página válida se o último item da página anterior saiu. | n |

**Open questions:** none - resolvidas por delegação.

## Sources

- [Pedido do usuário](request.md)
- [Backlog](../../../PRODUCT_BACKLOG.md) - PB-10 e PB-15.
- [PRD](../../../PRD.md) - API-02, ADM-02 e política de exclusão.
