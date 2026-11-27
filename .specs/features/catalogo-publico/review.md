# Review — PB-05 e PB-11

## Verdict

Alteração necessária. O catálogo responde aos fluxos principais. Um nome válido pode causar rolagem horizontal em 320 px e impedir a leitura do cartão dentro da largura da página.

## Findings

1. **Critério 10 — nome de produto causa rolagem horizontal.** Inserir um produto publicado cujo nome contém 100 caracteres sem espaços mantém o registro válido e visível pela API. No Chromium em 320 px, o cartão atingiu 1163 px e o documento atingiu 1181 px de largura. O cartão em `client/src/components/ProductSection.tsx:21` usa o nome sem limite de quebra, e a grade móvel de `client/src/styles.css:2` adota a largura mínima do conteúdo na coluna de `1fr`. Permitir a quebra de palavras nos textos de produtos resolve o caso sem truncar o nome ou a descrição.

## Request coverage

- O plano e `request.md` preservam a autorização literal do usuário, distinguem autorização antecipada de avaliação individual do plano e registram as escolhas delegadas. Os commits `5a7ec23` e `f5a1d69` implementam as duas fatias do primeiro agrupamento pendente do backlog.
- A sugestão de criar `AGENTS.md` foi adotada. As instruções registram a continuidade em ordem de backlog após o fechamento de cada entrega, inclusive a revisão independente. O agrupamento seguinte começa após a correção desta revisão.

## Criteria and evidence

| Critério | Verificação |
| --- | --- |
| 1 | O teste de catálogo compara a resposta exata com um rascunho entre dois publicados. Detecta vazamento de campos internos ou de rascunhos, ordem incorreta e total incorreto. |
| 2 | O teste valida os padrões, a segunda página quando há dois resultados, uma página além do fim, um catálogo vazio e a aceitação do tamanho máximo. Detecta desvios de página, limite e deslocamento. |
| 3 | O teste exige 400 e código de validação em valores zero, fracionários, duplicados, vazios e fora dos limites. |
| 4 | O teste usa banco de arquivo recém-migrado e o reabre com dados. Detecta alteração da versão, perda de registros e perda do status público. Ele compara os IDs públicos após reabrir. Uma alteração apenas nos campos descritivos escaparia dessa asserção. |
| 5 | O teste React exige nome, descrição, imagem, indicação substituta e preço em BRL quando presente. Detecta a exibição de preço para um valor ausente. |
| 6 | O teste React observa o estado ao abrir a seção e aguarda o aviso de catálogo vazio. Detecta remoção de qualquer um dos avisos. |
| 7 e 8 | O teste React simula o erro na segunda página, exige preservação do primeiro cartão e exige a mesma página na retentativa, a adição de resultado e o fim da ação. No navegador, Enter acionou a consulta, Tab encontrou a retentativa e Enter concluiu a recuperação. |
| 9 | O teste fecha o banco antes de solicitar a listagem e compara o envelope 500 completo. Detecta vazamento de detalhes e resposta incorreta. |
| 10 | Chromium confirmou ausência de rolagem horizontal no fluxo comum em 320, 768 e 1440 px, inclusive durante recuperação pelo teclado. O texto longo sem espaços falhou conforme descrito acima. Vitest não mede layout. |

## Verification

Passaram os cinco testes de servidor, os sete testes do cliente, build, lint e validador do plano. O Chromium consultou o servidor via Vite e um SQLite descartável. O teste interceptou somente a primeira tentativa da segunda página para forçar erro 500. O banco descartável forneceu o nome longo para testar o layout. O plano não inclui capturas de referência e a comparação usou as três larguras especificadas.
