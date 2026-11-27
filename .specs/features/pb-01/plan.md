# PB-01, PB-02 e PB-03 — Apresentação da loja

**Approved**: 2026-11-27 - user: "sim"
**Settled mid-build:** none
**Review:** sent at 449e181
**Fix pass:** done - adicionado estado hover aos links da marca e ajustado o teste para aceitar pelo menos três produtos; revisão visual e por teclado pendente por indisponibilidade do navegador.

## Problem

Visitantes ainda não têm uma página em que possam compreender a proposta da loja, conhecer uma amostra da oferta e encontrar informações institucionais. O PRD informa que a loja precisa apresentar seus produtos, mas não fornece dados quantitativos sobre o problema. Os materiais e a identidade definitivos ainda não foram definidos.

Com a entrega, visitantes poderão conhecer a loja fictícia Casa Aurora, consultar três produtos de exemplo e navegar entre as seções da página.

## Shape

A implementação reutiliza o PRD e o backlog como fonte de requisitos; ainda não existe cliente implementado no repositório. As regras de conteúdo e navegação ficarão no cliente, em código acessível aos testes do projeto.

1. O visitante acessa `/` -> `client` (door 1), que inicializa a aplicação e entrega a página.
2. `App` (new) reúne cabeçalho e seções e fornece os destinos de navegação existentes.
3. `ProductSection` (new) lê os exemplos de `products` (new) e os apresenta em cartões reutilizáveis.
4. O visitante aciona um link do cabeçalho ou da seção final -> `App` (new) apresenta a seção correspondente na mesma página.

```mermaid
flowchart LR
    A[Visitante] -->|1. Acessa /| B[client]
    B -->|2. Inicializa| C[App - new]
    C -->|3. Renderiza| D[ProductSection - new]
    E[products - new] -->|3. Fornece exemplos| D
    A -->|4. Aciona link| C
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | Nenhum domínio implementado anteriormente é alterado; a base do cliente segue AD-001. |
| stored data | Nada a migrar; os exemplos são locais e estáticos. |
| readers | A página inicial apresenta os exemplos locais; a integração futura do catálogo está fora do escopo. |

Data: none - não há dados persistidos ou acesso a banco.

## Surface

| Route | In | Out | Status | Who |
| --- | --- | --- | --- | --- |
| `GET /` | Nenhum dado | Página da loja | `200` | anyone |

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| Base do cliente | `client/`, aplicação React com TypeScript e ferramentas de desenvolvimento, teste e build configuradas no próprio cliente | HTML isolado sem React: não segue a base escolhida para componentes reutilizáveis e evolução da página. |

- Nothing else in this change is hard to reverse

## Criteria

### S1: Conhecer a loja (P1)

O visitante encontra a identidade e a apresentação inicial da Casa Aurora.

**Acceptance Criteria**

1. WHEN uma pessoa acessa `/` THEN o sistema SHALL mostrar o nome provisório `Casa Aurora` no cabeçalho.
2. WHEN uma pessoa acessa `/` THEN o sistema SHALL mostrar na seção inicial um título, uma descrição da proposta de uma loja fictícia de artigos para casa e uma imagem ilustrativa com uso autorizado.
3. The página SHALL apresentar estrutura semântica e hierarquia de títulos; a imagem relevante SHALL ter texto alternativo descritivo.
4. WHILE a página é exibida em larguras de 320, 768 e 1440 px, the conteúdo SHALL permanecer legível e utilizável sem rolagem horizontal indesejada.

### S2: Conhecer os produtos de exemplo (P1)

O visitante navega até uma amostra da oferta.

**Acceptance Criteria**

5. WHEN uma pessoa ativa o link `Produtos` do cabeçalho THEN o sistema SHALL levá-la à seção de produtos na mesma página.
6. WHEN a seção de produtos é exibida THEN o sistema SHALL apresentar pelo menos três produtos de exemplo, cada um com imagem, nome e descrição curta, sem exibir preços.
7. The sistema SHALL manter os dados dos produtos de exemplo separados da apresentação e renderizar os cartões por um componente reutilizável.
8. The imagens relevantes dos produtos SHALL ter texto alternativo descritivo e uso autorizado.
9. WHILE a seção de produtos é exibida em 320, 768 e 1440 px, the conteúdo SHALL permanecer legível e utilizável sem rolagem horizontal indesejada.

### S3: Conhecer a loja e navegar pelo encerramento (P1)

O visitante encontra os diferenciais e o encerramento da página.

**Acceptance Criteria**

10. WHEN uma pessoa ativa o link `Sobre` do cabeçalho THEN o sistema SHALL levá-la à seção institucional com diferenciais fictícios da loja.
11. WHEN uma pessoa ativa o link `Contato` do cabeçalho THEN o sistema SHALL levá-la à seção final, sem apresentar dados de contato inventados.
12. WHEN uma pessoa ativa a chamada da seção final para conhecer os produtos THEN o sistema SHALL levá-la à seção de produtos na mesma página.
13. WHEN a página é exibida THEN o sistema SHALL apresentar um rodapé com informações provisórias.
14. The textos, imagens e informações provisórias SHALL ser substituíveis sem depender de API ou banco de dados.
15. WHILE a página é exibida em 320, 768 e 1440 px, the links do cabeçalho SHALL permanecer visíveis e utilizáveis, reorganizando-se quando necessário, sem menu retrátil e sem rolagem horizontal indesejada.
16. WHEN uma pessoa navega pelo teclado THEN o sistema SHALL permitir alcançar e ativar cada link, com nome descritivo e foco visível.
17. WHILE uma pessoa interage com links ou botões THEN o sistema SHALL apresentar estados visíveis de interação e foco.
18. WHILE as seções institucionais, a seção final e o rodapé são exibidos em 320, 768 e 1440 px, the conteúdo SHALL permanecer legível e utilizável sem rolagem horizontal indesejada.

## Out of scope

| Excluded | Why |
| --- | --- |
| CTA na seção inicial (PB-04) | Item separado do backlog; a chamada da seção final pertence a PB-03. |
| Catálogo persistente, API, autenticação e administração | Previsto para etapas futuras. |
| Contato real, compra, carrinho e pagamentos | Destino comercial e dados definitivos não foram definidos; funcionalidades comerciais não integram esta entrega. |
| Implantação e métricas | Fora da primeira entrega. |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Identidade e conteúdo | Casa Aurora, loja fictícia de artigos para casa, com três exemplos sem preços | Usuário aceitou as recomendações. | y |
| Escopo | Planejar PB-01 em conjunto com PB-02 e PB-03 | Usuário: "melhor então planejar junto do pb-02 e pb-03". | y |
| Cliente e navegação móvel | React com TypeScript em `client/`; links visíveis sem menu retrátil | Usuário aceitou a recomendação. | y |
| Seções e navegação | Links `Produtos`, `Sobre` e `Contato`; diferenciais fictícios e chamada final para produtos, sem inventar dados de contato | Usuário: "concordo com susas sugestões". | y |
| Carregamento e erros | Conteúdo estático local, sem requisições de dados nem autenticação; estados de carregamento, falha de dados e acesso negado não se aplicam | Não há integração nesta entrega. | n |

**Open questions:** none - all resolved or logged above.

## Sources

- [PRODUCT_BACKLOG.md](../../../PRODUCT_BACKLOG.md) - requisitos propostos de PB-01 a PB-03 e critérios comuns da primeira entrega.
- [PRD.md](../../../PRD.md) - contexto, requisitos e restrições da primeira entrega.
- [request.md](request.md) - pedido e respostas do usuário.
