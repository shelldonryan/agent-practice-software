# Review — PB-10 e PB-15

## Verdict

Aprovado. O commit `f428ba4` permite confirmar ou cancelar o arquivamento no painel, mantém os dados históricos e retira o produto das consultas ativas. A revisão não identificou correções necessárias.

## Request coverage

O texto do usuário está registrado em `request.md`. O plano registra a autorização antecipada e explica as decisões delegadas sobre arquivamento, confirmação e retorno à primeira página da gestão. A entrega atende PB-10 e PB-15 na ordem registrada em `PRODUCT_BACKLOG.md`, após a revisão da publicação. O `AGENTS.md` criado anteriormente registra a continuidade para o agrupamento seguinte.

## Criteria and evidence

| Critério | Verificação |
| --- | --- |
| 1 | O Vitest encontra o nome do produto na confirmação, cancela e verifica que nenhum DELETE foi enviado. Também exige que a confirmação desapareça ao cancelar. O Chromium verificou ainda o foco inicial no título da confirmação e o retorno ao botão de arquivamento ao cancelar. |
| 2 | O teste de API exige 204 com corpo vazio, data UTC, preservação do conteúdo e do status e os totais e itens filtrados nas duas listagens. Arquivar um rascunho diminui somente o total administrativo. O Vitest e o Chromium exigem a confirmação no painel ao voltar à lista. |
| 3 | O teste de API exige 401 sem sessão, 403 sem permissão ou com origem não autorizada, 400 para ID inválido e 404 para ID inexistente. Também verifica que o produto usado nas tentativas continua ativo. |
| 4 | O teste exige 404 ao consultar ou editar o arquivado. Repete o DELETE, exige 204 e compara a linha inteira, incluindo a data, antes e depois da repetição e após reabrir o SQLite. Também consultei produtos ativos após migrar um arquivo v3 criado com o código de `ae4e2ce`. A v4 manteve os campos anteriores e acrescentou a data nula aos dois registros. |
| 5 | O Vitest simula uma falha, mantém a confirmação e exige que a solicitação repetida use o mesmo ID. No Chromium a 320 px, interrompi a resposta 204 no navegador depois da gravação real. A retentativa voltou à lista, manteve a data original e preservou o conteúdo. |
| 6 | No Chromium em 320, 768 e 1440 px, usei Tab e Enter para abrir a confirmação, cancelar e confirmar. A largura do documento permaneceu igual à da janela com a confirmação aberta. O plano não fornece capturas de referência. |

## Verification

Passaram 18 testes do servidor, 15 do cliente, build, lint e validador do plano. O teste de navegação usou Vite e API locais e um SQLite descartável. Somente a primeira resposta DELETE no cenário de retentativa foi interrompida no navegador.
