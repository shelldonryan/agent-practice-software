# PB-05 e PB-11 — Catálogo público integrado

**Approved**: 2026-11-27 - user: "seguiremos suas sugestões sempre, inicie o plano, use suas recomendações a possíveis perguntas e faça a implementação, se quiser crie um AGENTS.md para deixar claro essas instruções e quando acabar de implementar um pode iniciar o planejamento e implementação do próximo agrupamento"
**Approval basis**: autorização antecipada para planejar e implementar o agrupamento com decisões delegadas.
**Settled mid-build:** none
**Review:** sent at f5a1d69
**Fix pass:** done - quebra de textos longos dos cartões verificada no Chromium em 320, 768 e 1440 px e comparação integral da listagem antes e depois de reabrir o SQLite.

## Problem

Quem visita a Casa Aurora vê exemplos embutidos no cliente. A página não reflete a oferta mantida pela loja, e ainda não há catálogo central para preservar os produtos. O PRD não informa volume de produtos ou acessos.

O visitante poderá consultar a oferta publicada na landing page, percorrer mais resultados e recuperar uma consulta que falhou.

## Shape

A página reutiliza a seção e o cartão de produtos de AD-001. Paginação, filtragem e contagem são testadas na API com SQLite, e os estados da interface no cliente React.

1. `ProductSection` (exists) solicita a página ao `catalogClient` (new).
2. `catalogClient` (new) consulta `server` (door 1) na mesma origem.
3. `server` (door 1) consulta o SQLite (door 2) para obter produtos publicados em ordem decrescente de ID e o total publicado.
4. `ProductSection` (exists) apresenta resultados, status ou retentativa.

```mermaid
sequenceDiagram
    participant Screen as ProductSection - exists
    participant Client as catalogClient - new
    participant API as server - door 1
    participant DB as SQLite - door 2
    Screen->>Client: 1. Solicita a página
    Client->>API: 2. Consulta GET /api/v1/products
    API->>DB: 3. Filtra, ordena e pagina publicados
    Client-->>Screen: 4. Entrega resultados ou erro
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | Produto persistido distingue `draft` de `published`, conforme AD-002. |
| stored data | A primeira migração cria o catálogo. A reaplicação preserva dados já migrados. |
| readers | O catálogo público e a seção Produtos passam a ler a oferta publicada do servidor. |

```mermaid
erDiagram
    PRODUCT
```

New: produto com ID inteiro gerado pelo banco, status inicial `draft`, preço opcional não negativo em centavos e imagem opcional, conforme a porta 2.

```mermaid
stateDiagram-v2
    [*] --> Carregando
    Carregando --> Resultados : página com itens
    Carregando --> Vazio : primeira página vazia
    Carregando --> Falha : consulta falha
    Resultados --> Carregando : mostrar mais
    Falha --> Carregando : tentar novamente
```

## Surface

| Route | In | Out | Status | Who |
| --- | --- | --- | --- | --- |
| `GET /api/v1/products` | `page` opcional, padrão 1, e `pageSize` opcional, padrão 20 e máximo 100 | `{items, page, pageSize, total}` com `{id, name, description, priceCents, imageUrl}` por produto, ou `{error:{code,message}}` | 200, 400, 500 | anyone |

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Servidor e contrato público | `server/` em Node 24, HTTP nativo, API `/api/v1`, cliente na mesma origem usando proxy no Vite | Dependência adicional de framework para uma API pequena, com o custo de manutenção de pacotes. |
| 2. Catálogo persistente | SQLite no servidor via `node:sqlite`, migrações por versão, ID inteiro crescente e estados `draft` e `published` | Amostras no cliente, que ficam acopladas ao build e não persistem mudanças. |

## Criteria

### S1: Ver produtos publicados na primeira página (P1)

O visitante abre a landing page e vê a oferta publicada armazenada no SQLite.

**Acceptance Criteria**

1. WHEN qualquer chamador consulta o catálogo THEN a API SHALL responder 200 com os campos públicos, somente para produtos publicados, em ordem decrescente de ID e com total de publicados.
   - IDs 1 publicado, 2 rascunho e 3 publicado resultam em 3 e 1, total 2.
2. WHEN a consulta usa paginação válida THEN a API SHALL aplicar página e tamanho e retornar a página e o total corretos, inclusive em consultas vazias.
   - Parâmetros omitidos usam 1 e 20. Com dois publicados, `page=2&pageSize=1` retorna o segundo. Uma página além do fim retorna `items: []`.
3. IF a página ou tamanho forem inválidos THEN a API SHALL responder 400 no formato `{error:{code,message}}`.
   - `page=0`, `page=1.5`, dois valores de `page`, deslocamento fora do intervalo seguro e `pageSize=101` são inválidos.
4. WHEN o servidor reabre o SQLite existente THEN a migração SHALL preservar os produtos já persistidos e a próxima consulta SHALL retornar os mesmos dados.
5. WHEN a landing page consulta a primeira página THEN a seção Produtos SHALL mostrar a lista publicada com nome, descrição e preço em BRL quando presente e com substituição visível quando faltar imagem.
6. WHILE a primeira consulta estiver em andamento, a seção SHALL comunicar carregamento. WHEN concluir vazia THEN a seção SHALL informar que ainda não há produtos publicados.

### S2: Percorrer a oferta e recuperar falhas (P2)

O visitante pode carregar mais produtos e repetir uma consulta que falhou.

**Acceptance Criteria**

7. WHEN a API indicar mais resultados e o visitante usar `Mostrar mais produtos` THEN a seção SHALL acrescentar os itens da página seguinte e tirar a ação quando chegar ao fim.
8. IF uma consulta falhar THEN a seção SHALL anunciar a falha, preservar os produtos que já carregou e oferecer `Tentar novamente` para a página que falhou.
9. IF a API não puder consultar o banco THEN a API SHALL responder 500 com erro genérico, sem detalhes internos.
10. WHILE o visitante usar a página em 320, 768 ou 1440 px, cartões, mensagens e ações SHALL ficar legíveis e utilizáveis por teclado sem rolagem horizontal.

## Out of scope

| Excluded | Why |
| --- | --- |
| Painel, login e alterações no catálogo via API | São entregas posteriores. Um comando de demonstração pode fornecer produtos para validação local. |
| Hospedagem e deploy | A etapa de operação vem depois, com autorização própria para publicação. |

## Assumptions

| Question | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Como decidir detalhes em aberto? | Usar as recomendações do agente e registrá-las. | user delegated | y |
| Quais regras do catálogo usar? | Contrato e ordenação do PRD, com filtro no banco. | Mantém a proposta de API e protege rascunhos. | n |
| Como exibir preço e imagem? | BRL, preço ausente omitido, imagem ausente substituída por indicação visual. | O catálogo continua legível com dados parciais. | n |
| Como cadastrar exemplos antes do painel? | Executar a carga demonstrativa sob demanda em banco local vazio. | Preserva o catálogo vazio e permite testar o fluxo completo. | n |
| Como consultar próximas páginas? | Acrescentar os resultados com `Mostrar mais produtos`. | Mantém os cartões já exibidos e evita trocar de página. | n |

**Open questions:** none - resolvidas por delegação para esta entrega.

## Sources

- [Pedido do usuário](request.md)
- [Backlog](../../../PRODUCT_BACKLOG.md) - PB-05 e PB-11.
- [PRD](../../../PRD.md) - §§ 9 a 12.
