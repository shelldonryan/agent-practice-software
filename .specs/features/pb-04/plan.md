# PB-04 — Fechamento da landing page visual

**Approved**: 2026-11-27 - user: "Aprovo o plano em .specs/features/pb-04/plan.md. Implemente o PB-04 com $tlc-spec-lean."
**Settled mid-build:** none
**Review:** sent at 6711a66
**Fix pass:** done - no changes needed

## Problem

Quem chega à página da Casa Aurora encontra a apresentação da loja, mas a seção inicial não indica diretamente como conhecer a oferta. O cabeçalho e o encerramento já apontam para os produtos. O PRD identifica a necessidade de orientar o próximo passo e não apresenta dados de conversão ou cliques. A revisão de PB-01 a PB-03 registrou que ainda falta usar a página em navegador nos tamanhos previstos e por teclado.

O visitante poderá ir da apresentação inicial aos produtos de exemplo pelo link **Ver produtos**. A página estará pronta para validação visual com os fluxos de navegação completos.

## Shape

A entrega reutiliza o cliente React com TypeScript de AD-001, a seção de produtos e o destino já usado pela chamada final. O comportamento dos dois CTAs fica no cliente coberto pelo Vitest e pela Testing Library. O uso real dos links, o foco e o layout são verificáveis no navegador.

1. O visitante carrega `/` → `App` (exists) apresenta a seção inicial e o encerramento.
2. `App` (exists) → `CallToAction` (new) apresenta um link em cada seção, com rótulo apropriado e o mesmo destino.
3. O visitante ativa qualquer um dos dois links → `ProductSection` (exists) apresenta a oferta no destino `#produtos`, na mesma página.

```mermaid
sequenceDiagram
    actor Visitante
    participant App as App - exists
    participant CTA as CallToAction - new
    participant Produtos as ProductSection - exists
    Visitante->>App: 1. Acessa /
    App->>CTA: 2. Apresenta os dois links
    Visitante->>Produtos: 3. Ativa um CTA e navega até #produtos
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | A oferta de demonstração continua sendo apresentada na seção de produtos. |
| stored data | Nenhum dado persistido. |
| readers | A página inicial passa a oferecer o CTA no hero e reutiliza o mesmo componente no encerramento. |

Data: none - o destino é uma âncora da página e os exemplos já são locais.

## Surface

None - o CTA usa o destino `/#produtos` existente.

## Landing

None - o link usa uma âncora interna existente e a base de cliente de AD-001.

## Criteria

### S1: Ir da apresentação inicial aos produtos (P1)

O visitante encontra a oferta a partir de qualquer chamada da página.

**Acceptance Criteria**

1. WHEN o visitante abre `/` THEN o sistema SHALL exibir na seção inicial um link com o nome acessível `Ver produtos`. [PB-04, RF-04]
2. WHEN o visitante ativa `Ver produtos` na seção inicial com clique ou Enter THEN o sistema SHALL navegar na mesma página até a seção existente `#produtos`. [PB-04, RF-04, RNF-02]
3. WHEN o visitante ativa `Conhecer os produtos` no encerramento com clique ou Enter THEN o sistema SHALL navegar na mesma página até `#produtos`. [PB-03, PB-04, RNF-02]
4. The página SHALL usar um componente reutilizável para as duas chamadas, com semântica de link. [PB-04, RNF-02, PRD §7]
5. WHEN o visitante navega por teclado THEN o sistema SHALL permitir alcançar cada CTA e link de navegação e indicar visualmente o foco. [RNF-02, RNF-03]
6. WHEN o visitante passa o ponteiro sobre um CTA THEN o sistema SHALL mostrar um estado de interação distinto do estado normal. [RNF-03]
7. WHILE a página é usada a 320, 768 ou 1440 px, the página SHALL manter legíveis e utilizáveis o cabeçalho, as seções, os CTAs e o rodapé, sem rolagem horizontal indesejada. [PB-01 a PB-04, RNF-01]
8. WHEN o visitante ativa `Produtos`, `Sobre` ou `Contato` no cabeçalho ou o link da marca no cabeçalho ou rodapé THEN o sistema SHALL levá-lo, respectivamente, a `#produtos`, `#sobre`, `#contato` ou `#inicio`. [PB-01, PB-03, RF-03]

## Out of scope

| Excluded | Why |
| --- | --- |
| Destino comercial definitivo, compra e contato real | A primeira entrega valida a apresentação com conteúdo provisório. |
| PB-05 a PB-17 | As etapas futuras serão planejadas após a validação visual, conforme o backlog. |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Quem responde às perguntas deste plano? | O agente registra as respostas propostas com base no backlog, no PRD e nas decisões da entrega anterior. | user delegated — “responda as perguntas feitas”. | y |
| Qual ação o CTA inicial deve oferecer e com qual rótulo? | `Ver produtos` leva à seção `#produtos` na mesma página. | O PRD sugere esse rótulo e a seção já existe. | n |
| Qual chamada deve aparecer na seção final? | `Conhecer os produtos` leva ao mesmo destino. | É a chamada já aprovada e implementada em PB-03. | y |
| Em quais larguras e com quais gestos a jornada deve funcionar? | 320, 768 e 1440 px, com clique e teclado. | O backlog e o PRD estabelecem as larguras e os requisitos compartilhados de navegação e acessibilidade. | n |
| Que estados de espera ou erro o CTA exige? | A navegação usa uma âncora local, sem estados próprios de carregamento ou erro. | O conteúdo de exemplo e a âncora estão na mesma página estática. | n |

**Open questions:** none - as respostas propostas acima foram aprovadas com o plano.

## Sources

- [PRODUCT_BACKLOG.md](../../../PRODUCT_BACKLOG.md) - PB-04 e critérios comuns à landing page.
- [PRD.md](../../../PRD.md) - §§ 4, 6, 7 e 12.
- [Plano de PB-01 a PB-03](../pb-01/plan.md) - conteúdo e navegação aprovados.
- [Revisão de PB-01 a PB-03](../pb-01/review.md) - verificação visual e por teclado pendente.
- [request.md](request.md) - pedido de agrupamento e início do planejamento.
