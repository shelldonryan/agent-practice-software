# Review — PB-09 e PB-14

## Verdict

Aprovado. O commit `4e95237` permite publicar e voltar a rascunho pelo painel, e a consulta pública seguinte reflete a mudança. A revisão não identificou correções na implementação.

## Request coverage

O pedido está reproduzido em `request.md`. O plano registra a autorização antecipada e as decisões delegadas sobre campos opcionais, validação e visibilidade. O escopo segue a ordem do backlog. O catálogo público e a preparação dos produtos já passaram por revisão, e o fluxo de remoção ficou para o agrupamento seguinte.

## Criteria and evidence

| Critério | Verificação |
| --- | --- |
| 1 e 2 | O teste do painel exige os dois rótulos de estado e as duas confirmações. O teste do servidor falha se o estado ou o filtro da consulta pública não mudar. No Chromium, usei as ações com Tab e Enter e conferi o produto na landing page entre as duas transições. |
| 3 | Os testes recusam estado desconhecido, nome em branco, imagem inválida e preço negativo. Também verificam a rejeição da publicação enquanto o registro legado permanece rascunho, a publicação bem-sucedida com a imagem corrigida na mesma operação, a aceitação dos opcionais ausentes e a retirada de um legado inválido pelo status. A transação preserva os dados em caso de falha. A asserção da rejeição verifica o status e a consulta pública. Comparar o registro inteiro antes e depois cobriria também alterações parciais que só afetassem outro campo. No Chromium, a publicação de um produto com imagem legada HTTP apresentou o erro sem exibi-lo na landing. |
| 4 | O teste do servidor exige 401 para requisição sem sessão e 403 para conta sem permissão ou origem incorreta. A consulta pública após as tentativas deve continuar vazia. |
| 5 | O teste do servidor compara a resposta completa do segundo pedido idêntico com a primeira, incluindo a data de alteração. Confere a presença do publicado em uma segunda conexão do SQLite e o estado de rascunho depois de fechar e reabrir o banco. |
| 6 | O Vitest simula perda da primeira resposta, exige a mensagem e verifica que a retentativa pede o mesmo estado. No Chromium em 320 px, interceptei e interrompi o primeiro PATCH no navegador e usei a retentativa por teclado. |
| 7 | Usei o painel em 320, 768 e 1440 px e confirmei os estados e a ausência de rolagem horizontal. O plano não inclui capturas de referência. |

## Verification

Passaram os 16 testes do servidor e os 14 do cliente, assim como build, lint e validador do plano. A verificação no Chromium usou Vite e API reais em localhost, conta temporária e uma base SQLite descartável. Também confirmou que as mudanças de visibilidade aparecem ao reabrir a landing page.
