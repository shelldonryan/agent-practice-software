# Review

## Verdict

Alterações necessárias. O fluxo normal de backup, restauração e operação HTTPS passou. A restauração pode ler dados incorretos se o destino tiver um diário SQLite órfão. O mínimo de Node declarado também permite uma versão em que os comandos terminam sem executar, e nem todo HTTP 500 passa pelo registro de falhas.

## Findings

1. **Alta — arquivos auxiliares órfãos invalidam a garantia de restauração.** Em `server/src/backupCommand.mjs`, a cópia é verificada em um diretório temporário, e `linkSync` só detecta colisão com o arquivo principal do destino. Num SQLite descartável, restaurei um snapshot WAL com o produto `Do snapshot` para um destino sem o arquivo principal e com `restored.sqlite-wal` de uma base anterior. A restauração retornou `{products: 1}`, mas abrir o destino devolveu `Do WAL anterior`. Recusar arquivos auxiliares existentes, inclusive links, preserva o snapshot e os dados já presentes, como exigem os critérios 1 a 3.
2. **Média — os comandos podem retornar sucesso sem executar em versões aceitas.** `server/package.json` aceita Node `>=24`, e o README indica Node 24. A condição `if (import.meta.main)` só funciona a partir da versão 24.2.0 nessa série. Nas versões 24.0 e 24.1, a condição não entra no bloco, portanto não há cópia nem linha JSON e o processo pode terminar com status 0. O teste de CLI detecta esse resultado se executado nessas versões. [Documentação do Node.js](https://nodejs.org/download/release/latest-v24.x/docs/api/esm.html#importmetamain)
3. **Média — erros do adaptador HTTP emitem 500 sem registro.** O `catch` de `requestListener`, em `server/src/http.mjs`, finaliza com 500 quando ocorre uma exceção antes de enviar os cabeçalhos, mas não chama o logger. Confirmei isoladamente que a construção de `Request` para `TRACE /api/v1/products` retorna 500 sem alcançar `createApp`. A resposta a método incompatível pode ser tratada como 405, mantendo o registro sanitizado para falhas inesperadas do adaptador. Os testes atuais verificam o logger apenas dentro de `createApp`.

## Request coverage

O pedido original está integralmente em `request.md`. O plano cita a autorização antecipada literalmente, identifica a delegação das decisões e distingue a validação local da publicação. O histórico após `8a7bf12` registra as fatias S1 e S2 separadamente, na ordem do backlog. O `AGENTS.md` já registra a continuidade autorizada e as condições para deploy.

## Criteria and evidence

| Critério | Verificação |
| --- | --- |
| 1 e 2 | Os testes criam arquivos em WAL com a origem ainda aberta, verificam que o snapshot antecede mudanças posteriores, preservam os três estados e confirmam migração v1, leitura de catálogo e remoção de sessões apenas do restaurado. Falham se dados WAL se perderem, o catálogo restaurado mudar ou sessões permanecerem. A validação anterior ao `linkSync` não detecta o diário órfão junto ao destino. |
| 3 | Os testes falham se a origem ausente ou inválida gerar um destino, se um arquivo principal existente for sobrescrito, ou se o comando deixar de emitir status e JSON conforme esperado. Arquivo auxiliar preexistente e execução em Node 24.0/24.1 são os casos dos achados 1 e 2. |
| 4 | O README define frequência diária, sete cópias e teste mensal de restauração em arquivo separado. Conferi a política por leitura. |
| 5 | Os testes recusam HTTP, falta de parâmetro TLS, caminho relativo ou interno, destino interno por link e ausência de build. A instância HTTPS com os arquivos TLS temporários verificou a configuração real. |
| 6 e 7 | Os testes exercitam HTML, assets, API, Host divergente e ausência de sessão. No servidor executável, confirmei 421 para Host divergente, 401 sem sessão e com a sessão antiga, 403 para viewer e 200 para admin. A lista pública mostrou somente o produto publicado e ativo da cópia restaurada. O Chromium recebeu o cookie `Secure`, `HttpOnly` e `SameSite=Strict`. |
| 8 | Os testes de aplicação verificam as chaves dos eventos 429 e 500, sem carregar o pedido. No processo HTTPS, confirmei a data UTC e a ausência de dados sensíveis de teste nos dois eventos. A falha no adaptador não está coberta por esses testes. |
| 9 | No Chromium, em 320, 768 e 1440 px, usei Tab e Enter para acessar o catálogo e preencher e enviar o login. A lista administrativa ficou disponível, e a largura do documento se manteve dentro da janela. O plano não fornece capturas de referência. |

## Verification

Passaram 25 testes do servidor, 15 do cliente, build, lint e validador do plano no Node 24.16.0. O Chromium usou o build servido pelo processo de produção em localhost, certificado descartável e SQLite restaurado de um snapshot independente. Os testes dos registros de falha usaram exclusivamente a base descartável para configurar limite de login e indisponibilidade da tabela do catálogo.
