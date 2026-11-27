# PB-16 e PB-17 — Preparação para produção

**Approved**: 2026-11-27 - user: "seguiremos suas sugestões sempre, inicie o plano, use suas recomendações a possíveis perguntas e faça a implementação, se quiser crie um AGENTS.md para deixar claro essas instruções e quando acabar de implementar um pode iniciar o planejamento e implementação do próximo agrupamento"
**Approval basis**: autorização antecipada para trabalho local com decisões delegadas.
**Settled mid-build:** none
**Review:** sent at 9915b67
**Fix pass:** done - destino com arquivo auxiliar do SQLite é recusado, o executável dos comandos foi separado das funções de cópia e o adaptador registra falhas inesperadas com campos fixos. Métodos incompatíveis recebem 405. Os testes cobrem o WAL órfão e o comportamento do adaptador.

## Problem

A aplicação funciona localmente, mas a loja ainda precisa comprovar que recupera os produtos após perda do arquivo e que consegue operar a interface e a API sob HTTPS. A configuração atual usa a API e o Vite em desenvolvimento.

O operador poderá produzir uma cópia consistente, restaurá-la separadamente e iniciar a aplicação com a API e a interface na mesma origem HTTPS, com falhas relevantes identificáveis.

## Shape

A entrega reutiliza o SQLite, a rotina de migração e a API existente. A integridade, o catálogo restaurado, a configuração e as respostas do servidor são verificáveis em testes.

1. `backupCommand` (door 1) lê o SQLite (exists) e grava um snapshot inspecionado.
2. `backupCommand` (door 1) restaura o snapshot em outro arquivo e verifica migração, integridade e leitura do catálogo.
3. `server` (exists) abre o SQLite (exists) externo e entrega o build React e a API na origem HTTPS configurada (door 2).
4. `server` (exists) registra falhas relevantes usando somente campos fixos de operação.

```mermaid
sequenceDiagram
    participant Command as backupCommand - door 1
    participant Database as SQLite - exists
    participant API as server - exists
    Command->>Database: 1. Copia banco consistente
    Command->>Database: 2. Restaura em arquivo separado e verifica leitura
    API->>Database: 3. Abre o banco configurado
    API->>API: 4. Registra falhas com campos fixos
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | Sessões de uma cópia restaurada são invalidadas e as contas permanecem provisionadas. |
| stored data | O caminho de produção fica fora do repositório. O snapshot e o arquivo restaurado são criados separadamente, conforme AD-006. |
| readers | Interface pública, painel e API usam uma origem HTTPS. O operador consulta registros de falha com horário, categoria e código. |

```mermaid
erDiagram
    PRODUCT
    ACCOUNT ||--o{ SESSION : "mantém"
```

New: nothing - preservação do catálogo existente e invalidação das sessões na cópia restaurada.

## Surface

| Route | In | Out | Status | Who |
| --- | --- | --- | --- | --- |
| `GET /` | Host da origem configurada | Landing page de produção | 200, 421, 500 | anyone |
| `GET /admin` | Host da origem configurada | Entrada do painel de produção | 200, 421, 500 | anyone |

Os comandos `backup <destino>` e `restore <cópia> <destino>` retornam status 0 e uma linha JSON com a quantidade de produtos verificados em caso de sucesso. Em erro, imprimem uma mensagem no stderr e retornam 1. O caminho de origem do backup vem de `CATALOG_DB_PATH`. Ambos exigem um destino novo.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 1. Cópia SQLite | Comandos manuais automatizáveis usam o mecanismo de backup do SQLite, validam a cópia e publicam em destino exclusivo | Copiar o arquivo diretamente pode deixar de capturar gravações que ainda estejam no diário do SQLite. |
| 2. Modo de produção | Um processo Node com TLS, build React e API na mesma origem, volume externo e `APP_ORIGIN`, `CATALOG_DB_PATH`, `TLS_CERT_PATH` e `TLS_KEY_PATH` configurados | Servir em origens distintas exigiria CORS e ampliaria a configuração de cookies e de exposição. |

## Criteria

### S1: Restaurar e ler um catálogo de verificação (P1)

O operador cria uma cópia e restaura o catálogo em outro arquivo.

**Acceptance Criteria**

1. WHEN o operador faz backup THEN o comando SHALL copiar a base consistente via SQLite e verificar integridade e leitura do catálogo.
   - Deve preservar publicados, rascunhos e arquivados, inclusive com o banco de origem aberto com diário WAL.
2. WHEN o operador restaura uma cópia válida em destino separado THEN o comando SHALL criar um banco novo, aplicar migrações pendentes, verificar a leitura e invalidar as sessões da cópia restaurada.
   - Um esquema v1 migra para a versão corrente preservando dados e visibilidade. A próxima consulta pública da cópia apresenta apenas produtos publicados ativos.
3. IF origem ou cópia estiver ausente ou inválida, ou destino já existir THEN o comando SHALL falhar sem sobrescrever arquivos.
4. The procedimento operacional SHALL definir backup diário, retenção de sete cópias e teste de restauração mensal em ambiente separado.

### S2: Usar a aplicação em uma origem HTTPS (P1)

O operador inicia o build da aplicação e confere acesso público e autorizado.

**Acceptance Criteria**

5. IF o modo de produção estiver ativo THEN o servidor SHALL exigir origem HTTPS, certificado e chave, build e caminho absoluto de SQLite fora do repositório, inclusive depois de resolver links simbólicos.
6. WHEN o operador abre a origem HTTPS configurada THEN o servidor SHALL entregar landing, painel e API nessa origem, e emitir cookie de sessão com `Secure`. IF o Host divergir da origem configurada THEN SHALL responder 421.
7. WHEN a verificação local usa dados restaurados THEN as rotas públicas SHALL mostrar o catálogo e a rota administrativa SHALL distinguir sessão ausente, conta sem permissão e administradora.
8. IF uma falha inesperada ou bloqueio por limite de login ocorrer THEN o servidor SHALL registrar horário, categoria e código seguro, sem URL, corpo, credenciais, cookies, consultas ou pilha de execução.
9. WHILE a landing page e o painel carregam pelo build em 320, 768 ou 1440 px, o operador SHALL poder acessar o catálogo e iniciar sessão por teclado sem rolagem horizontal.

## Out of scope

| Excluded | Why |
| --- | --- |
| Publicação em máquina externa, domínio e operação com dados reais | A autorização cobre verificação local. Certificado e origem reais pertencem à operação de lançamento. |
| Execução recorrente de backup | Os comandos e a política são entregues para ligação ao agendador da hospedagem no lançamento. |

## Assumptions

| Question | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Quem resolve as escolhas? | O agente registra recomendações conforme autorização. | user delegated | y |
| Qual topologia usar? | Uma instância Node, HTTPS direto e volume persistente privado. | A concorrência esperada de uma loja cabe no modelo de SQLite proposto. | n |
| Qual política adotar? | Cópia diária e sete cópias com uma restauração testada mensalmente. | Oferece uma janela semanal e verificação periódica de recuperação. | n |
| Como validar o modo de produção? | Certificado temporário, loopback e SQLite restaurado. | Exercita o modo de produção sem tocar infraestrutura ou dados reais. | n |

**Open questions:** none para a implementação local. Origem, certificado e hospedagem reais bloqueiam o lançamento.

## Sources

- [Pedido do usuário](request.md)
- [Backlog](../../../PRODUCT_BACKLOG.md) - PB-16 e PB-17.
- [PRD](../../../PRD.md) - API-06 e requisitos de operação.
