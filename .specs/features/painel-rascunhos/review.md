# Review — PB-06 a PB-08, PB-12 e PB-13

## Verdict

Aprovado. As três fatias em `96a0ec4` cumprem os critérios de sessão local, consulta protegida, cadastro e edição. A revisão não identificou correções necessárias.

## Request coverage

O pedido está reproduzido no arquivo `request.md`. O plano registra a autorização antecipada e descreve as decisões delegadas sobre contas, recuperação por operador, campos e retentativa. O `AGENTS.md` criado no agrupamento anterior rege a continuidade, e os três commits do painel antecedem esta revisão.

## Criteria and evidence

| Critério | Verificação |
| --- | --- |
| 1 | `auth.test.mjs` exige identificação e papel corretos, cookie de oito horas com `HttpOnly`, `SameSite=Strict` e `Secure` em produção, e hash do token no SQLite. Detecta mudança desses atributos ou persistência do token bruto. |
| 2 e 3 | Os testes distinguem 401 e 403, verificam sessão encerrada ou já expirada e exercitam os limites por e-mail/IP e por IP, o cabeçalho `Retry-After`, a liberação ao fim da janela e origens rejeitadas. As asserções falhariam com quebra de cada uma dessas regras. |
| 4 e 5 | O teste de servidor detecta ordem ou status incorretos. O Vitest detecta quebra da paginação, da entrada e saída, da retomada após falha de consulta, da retomada de sessão expirada e da recusa de `viewer`. O Chromium verificou duas páginas com 20 itens na primeira e o uso do painel após login. O texto dos estados de lista vazia e de carregamento foi conferido no JSX e não tem uma asserção própria. |
| 6 | O teste usa a mesma função do comando de provisionamento e exige nova senha válida, senha anterior inválida, revogação da sessão anterior e preservação da sessão de outra conta. Confirmei em separado a entrada da senha por stdin no comando com SQLite descartável. |
| 7 a 9 | Os testes de API detectam criação com status incorreto, falta de validação, gravação em caso de erro, quebra de autorização, regressões 400/404 e divergência nos dados retornados pela leitura por ID. Vitest e Chromium confirmaram o formulário e a visualização do rascunho gravado. No navegador, conferi preço, descrição, status e as duas datas. |
| 10 | O teste do servidor exige mesma resposta para chave e dados repetidos, 409 ao mudar os dados e um único registro criado. O teste do cliente exige reuso da chave na retentativa. No Chromium, interrompi a primeira resposta após confirmação da gravação real e repeti a operação pelo painel. O banco descartável continha um único rascunho para aquela operação. |
| 11 e 12 | Os testes de API detectam perda de campo omitido, conversão incorreta de opcionais nulos, falha de persistência, alteração parcial após erro e aceitação de produto publicado inválido. O teste do painel detecta quebra da retentativa e do envio restrito aos campos modificados. |
| 13 | No Chromium em 320, 768 e 1440 px, usei os controles por teclado para entrar, paginar, cadastrar, consultar, editar e sair. Nessas telas, incluindo uma lista com nome de produto de 168 caracteres contínuos, não houve rolagem horizontal. O Vitest verifica a opção de retentativa após falha de gravação. |

## Verification

Passaram 14 testes do servidor, 12 testes do cliente, build, lint e validador do plano. O plano não fornece capturas de referência. A verificação no Chromium usou Vite e API reais em localhost com contas e banco descartáveis. A falha de resposta da criação foi simulada dentro da página; os demais pedidos foram feitos à API real.
