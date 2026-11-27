# Review

**Verdict:** alterações necessárias; a revisão visual e o uso por teclado permanecem não verificados porque o host do navegador não está disponível.

## Findings

1. **Critério 17 — links da marca não têm estado de interação.** Os dois links `.brand` em `client/src/App.tsx` são links de retorno ao início. Em `client/src/styles.css`, os estados `:hover` são definidos apenas para `nav a` e `.closing-link`, sem regra equivalente para `.brand`. Os links da marca portanto não mudam visualmente ao passar o ponteiro, apesar do requisito de estados visíveis para links.
2. **Critério 6 — teste rejeita uma implementação válida.** `client/src/App.test.tsx` exige `toHaveLength(3)`, embora o plano exija pelo menos três produtos. Quatro produtos corretos fariam o teste falhar. A asserção deve representar o limite mínimo aprovado.
3. **Critérios 4, 9, 15, 16 e 18 — verificação da interface pendente.** A tentativa de abrir `http://127.0.0.1:5173/` retornou `The browser access host is unavailable`. Não pude usar o teclado nem verificar legibilidade, navegação e ausência de rolagem horizontal em 320, 768 e 1440 px. Não há capturas vinculadas no plano. Os testes atuais usam jsdom e não fazem verificação visual ou de layout.

## Cobertura dos critérios

- **1–3:** o primeiro teste detecta remoção do nome parcial, título principal, descrição, imagem com nome acessível ou `main`; não prova toda a hierarquia de títulos, que foi inspecionada no JSX. A ilustração é local.
- **4:** nenhum teste verifica layout; pendente conforme finding 3.
- **5:** o teste verifica `href` e ID da seção, mas não aciona o link em navegador.
- **6:** detecta ausência de nome, descrição, texto alternativo ou presença de preço em padrão testado; a cardinalidade tem a falha do finding 2. Não verifica se os arquivos das imagens carregam.
- **7:** separação dos dados e componente reutilizável foram confirmados na leitura de `products.ts` e `ProductSection.tsx`; não há teste específico para a estrutura, que não altera o resultado observável.
- **8:** o teste detecta ausência de `alt`; as imagens SVG locais existem. Autorização decorre da criação local, não é exercitada pelo teste.
- **9:** nenhum teste verifica layout; pendente conforme finding 3.
- **10–12:** teste verifica os `href` e os IDs, e um diferencial; não exercita a ativação real ou rolagem no navegador.
- **13:** teste verifica o rodapé e conteúdo provisório.
- **14:** fontes de texto e imagens locais foram inspecionadas; não dependem de API ou banco.
- **15–18:** não há testes de layout, teclado ou estados visuais; finding 1 identifica um estado faltante e finding 3 registra a validação visual pendente.

O pedido original de planejar PB-01 foi ampliado pelo usuário para incluir PB-02 e PB-03 e aprovado; a aplicação apresenta as seções e exemplos definidos no plano. Não foram alterados dados da aplicação.
