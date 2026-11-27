# Product Backlog — Landing page e gestão de produtos

**Fonte:** [PRD.md](PRD.md), proposta inicial de 26/11/2026.  
**Estado:** proposta para revisão; prioridades e dependências não representam aprovação de escopo ou implementação.

A numeração indica a ordem sugerida dentro das etapas do PRD. Os itens da primeira entrega são prioritários; as etapas futuras e sua ordem devem ser reavaliadas após a validação da página visual. Dependências indicam pré-requisitos, não uma obrigação de executar todos os itens anteriores.

## Agrupamento para execução com tlc-spec-lean

Cada linha representa uma entrega com resultado verificável de ponta a ponta. O agrupamento mantém os IDs e critérios de cada item e leva a API e sua interface para o mesmo plano quando elas servem à mesma jornada.

| Ordem proposta | Entrega | Itens | Resultado e condição para iniciar |
| --- | --- | --- | --- |
| 1 | Fechamento da landing page visual | PB-04, sobre PB-01 a PB-03 | O visitante chega aos produtos pelo CTA inicial. PB-01 a PB-03 já estão no código e entram na validação da página completa em 320, 768 e 1440 px e por teclado. [Plano do PB-04](.specs/features/pb-04/plan.md) e [revisão anterior](.specs/features/pb-01/review.md). |
| 2 | Catálogo público integrado | PB-05 e PB-11 | O visitante consulta produtos publicados, inclusive as próximas páginas. O mesmo plano fixa o contrato público e o verifica pelo consumo real na landing page. Pode usar um banco de teste com rascunhos e publicados. Inicia após a validação da página visual e a confirmação do modelo e do contrato público. |
| 3 | Acesso ao painel e manutenção de rascunhos | PB-06, PB-07, PB-08, PB-12 e PB-13 | Uma pessoa autorizada entra no painel, localiza, cadastra e edita produtos. A primeira fatia usa login e consulta protegida e as seguintes ampliam para consulta individual, cadastro e edição. Depende da persistência de PB-05 e da definição de acesso, provisionamento, recuperação, campos comerciais e validação de produtos publicados exigida pelo PB-08. |
| 4 | Publicação pelo painel | PB-09 e PB-14 | Uma pessoa autorizada publica ou volta a rascunho e confere a próxima consulta pública. O plano verifica a mesma regra de publicação nas mudanças de status e nas edições que mantêm o produto publicado. Depende dos grupos 2 e 3 e das regras confirmadas de publicação. |
| 5 | Remoção pelo painel | PB-10 e PB-15 | Uma pessoa autorizada confirma a remoção e recebe o resultado correspondente à política aprovada. A API e a interface aplicam a mesma política. Depende do grupo 3 e da escolha entre exclusão permanente e arquivamento. |
| 6 | Preparação para produção | PB-16 e PB-17 | A aplicação pode ser validada com armazenamento persistente, restauração testada, HTTPS, rotas verificadas e registros sem segredos. Depende da persistência do grupo 2, do acesso protegido do grupo 3 e das decisões de hospedagem, origem e backup. A restauração é verificada antes da liberação. |

Os grupos 2 a 6 são propostas para o planejamento após a validação da landing page visual. A prioridade do painel será confirmada nessa transição. A ordem entre publicação e remoção é uma preferência de entrega, e ambas dependem da preparação de produtos no grupo 3.

## Primeira entrega — página visual

Os critérios a seguir aplicam-se às partes da página criadas ou alteradas por **PB-01 a PB-04**: em 320, 768 e 1440 px o conteúdo é legível e utilizável sem rolagem horizontal indesejada; a estrutura é semântica, com títulos hierárquicos; controles têm nomes descritivos, operação por teclado e foco visível; imagens relevantes têm texto alternativo; links e botões apresentam estados visíveis de interação e foco. Elementos repetidos usam componentes reutilizáveis. O conteúdo é provisório e substituível, com imagens de uso autorizado. A página completa deve ser revisada nesses tamanhos e por teclado. [PRD, RF-01 a RF-05, RNF-01 a RNF-04, §§ 4 e 12]

### PB-01 — Apresentar a loja e orientar a navegação

- **Objetivo:** permitir que visitantes entendam a proposta da loja e encontrem as seções da página.
- **Critérios de aceitação:** o cabeçalho apresenta identidade provisória e links que levam às seções correspondentes e permanecem utilizáveis nos tamanhos testados; a seção inicial mostra título, descrição da proposta e imagem ilustrativa. Se houver menu móvel, ele indica se está aberto ou fechado.
- **Prioridade:** 1 — primeira entrega; estabelece a entrada e a navegação da jornada.
- **Dependências:** os destinos dos links precisam existir ao concluir a página; os respectivos conteúdos são entregues em PB-02 e PB-03. Identidade e materiais definitivos não bloqueiam o uso de conteúdo provisório.
- **Rastreabilidade:** RF-01, RF-03, RNF-01 a RNF-03; §§ 4, 5 e 7.

### PB-02 — Apresentar produtos de exemplo

- **Objetivo:** permitir que visitantes conheçam uma amostra da oferta da loja.
- **Critérios de aceitação:** a seção exibe pelo menos três produtos de exemplo, cada um com imagem, nome e descrição curta; preços, se exibidos, são identificáveis como exemplos. Os dados locais ficam separados da apresentação e cartões repetidos usam componentes reutilizáveis.
- **Prioridade:** 2 — primeira entrega; a oferta é central para a jornada.
- **Dependências:** nenhuma.
- **Rastreabilidade:** RF-02, RNF-01, RNF-02 e RNF-04; §§ 4, 5 e 7.

### PB-03 — Apresentar informações institucionais e encerramento

- **Objetivo:** permitir que visitantes conheçam a loja ou seus diferenciais e encontrem o encerramento da página.
- **Critérios de aceitação:** a página inclui seção institucional ou de diferenciais, seção final de contato ou chamada para ação e rodapé com informações provisórias; o conteúdo é claramente substituível.
- **Prioridade:** 3 — primeira entrega; completa a narrativa da página.
- **Dependências:** nenhuma; conteúdo definitivo depende de materiais da loja, mas pode ser provisório.
- **Rastreabilidade:** RF-05, RNF-01 a RNF-03; §§ 4, 5 e 7.

### PB-04 — Conduzir o visitante a um próximo passo

- **Objetivo:** permitir que visitantes sigam uma ação clara a partir da página.
- **Critérios de aceitação:** a seção inicial inclui CTA com texto claro que leva a destino existente e compatível com a ação indicada; a seção final apresenta contato ou CTA. Enquanto o destino comercial não estiver definido, pode-se usar uma seção existente da página, por exemplo produtos, com rótulo correspondente.
- **Prioridade:** 4 — primeira entrega; completa a jornada sem depender da definição comercial definitiva.
- **Dependências:** uma seção de destino existente, por exemplo PB-02; o destino comercial definitivo depende de decisão da loja.
- **Rastreabilidade:** RF-04, RNF-01 a RNF-03; §§ 4, 5 e 7.

## Etapa futura 2 — catálogo público e persistência

### PB-05 — Consultar produtos publicados pela API

- **Objetivo:** permitir que clientes da API consultem o catálogo público sem expor rascunhos.
- **Critérios de aceitação:** a consulta pública retorna lista paginada com somente produtos publicados e sucesso com lista vazia quando não houver publicados; paginação, total, ordenação e campos seguem o contrato proposto na seção 11 do PRD. Produtos persistidos em SQLite continuam disponíveis após reinício do servidor; somente o servidor acessa o banco. Migrações versionadas funcionam em banco novo e com dados existentes.
- **Prioridade:** 5 — primeira capacidade futura, após a entrega visual; habilita a integração do catálogo.
- **Dependências:** confirmação das regras necessárias ao modelo e à consulta; dados de teste podem ser usados enquanto a administração não estiver disponível.
- **Rastreabilidade:** API-01, parte de API-06; §§ 4, 9 a 12.

## Etapa futura 3 — administração pela API

As operações administrativas de **PB-07 a PB-10** devem verificar sessão e permissão no servidor: sem sessão válida respondem `401`; com pessoa autenticada sem permissão, `403`; recusas não alteram o catálogo. Erros não expõem credenciais, consultas ou rastros. [API-04; §§ 9 e 11]

### PB-06 — Autenticar e autorizar a administração

- **Objetivo:** permitir que pessoas autorizadas iniciem e encerrem acesso administrativo e impedir acesso indevido.
- **Critérios de aceitação:** a API permite iniciar sessão, consultar a identidade e permissão da sessão e encerrá-la; sessões ausentes, encerradas ou expiradas não permitem operações administrativas. As respostas `401` e `403` distinguem ausência de sessão válida e falta de permissão. A solução protege sessões e requisições que alteram dados, limita tentativas de login e verifica permissão a cada operação, conforme a abordagem de autenticação aprovada.
- **Prioridade:** 6 — habilita operações administrativas protegidas.
- **Dependências:** definir responsáveis pelo acesso, autenticação, provisionamento e recuperação; a sessão local descrita no PRD é proposta, sujeita à escolha de provedor.
- **Rastreabilidade:** API-04; §§ 4, 7, 11, 12 e 14.

### PB-07 — Criar e consultar rascunhos pela API

- **Objetivo:** permitir que uma pessoa autorizada registre e consulte produtos antes de publicá-los.
- **Critérios de aceitação:** a API cria produto como rascunho e permite listagem paginada e consulta individual de produtos de qualquer status; os dados persistem após reinício. Nome e descrição inválidos, preços negativos e entradas malformadas são rejeitados com erro claro, sem gravação inválida. Os campos e respostas seguem o contrato proposto no PRD.
- **Prioridade:** 7 — habilita a manutenção do catálogo antes da publicação.
- **Dependências:** PB-05 para persistência e modelo; PB-06 para acesso protegido. Dados comerciais definitivos e moeda precisam ser definidos para uso real.
- **Rastreabilidade:** partes de API-02 e API-03; §§ 4, 10 a 12.

### PB-08 — Editar dados de produtos pela API

- **Objetivo:** permitir que uma pessoa autorizada corrija e atualize informações de produtos existentes.
- **Critérios de aceitação:** a API atualiza campos permitidos, preserva campos omitidos e permite limpar campos opcionais com `null`; exige ao menos um campo permitido e recusa campos desconhecidos, IDs inválidos e entradas malformadas. Aplica as validações de cadastro e preserva o registro anterior se a atualização for inválida; alterações persistem após reinício. Um produto que permaneça publicado é validado integralmente, incluindo os campos exigidos para publicação quando definidos.
- **Prioridade:** 8 — permite manter o catálogo depois do cadastro.
- **Dependências:** PB-07; regras de campos obrigatórios para produtos publicados devem ser confirmadas antes de aceitar alterações em produtos publicados.
- **Rastreabilidade:** partes de API-02 e API-03; §§ 10 a 12 e 14.

### PB-09 — Publicar e retornar produtos a rascunho pela API

- **Objetivo:** permitir que uma pessoa autorizada controle quais produtos aparecem no catálogo público.
- **Critérios de aceitação:** a API permite publicar e retornar a rascunho; rejeita status não reconhecidos e publicação que não cumpra as regras aprovadas, sem alterar o registro anterior. Após cada mudança, a próxima consulta pública inclui o produto publicado ou deixa de incluir o rascunho. Alterações persistem após reinício.
- **Prioridade:** 9 — viabiliza o ciclo de visibilidade do catálogo.
- **Dependências:** PB-05 e PB-08; definir moeda e obrigatoriedade de preço e imagem para publicação antes de finalizar essas regras.
- **Rastreabilidade:** partes de API-02 e API-03; §§ 4, 5, 10 a 12 e 14.

### PB-10 — Excluir produto pela API

- **Objetivo:** permitir que uma pessoa autorizada retire um produto da gestão conforme a política aprovada.
- **Critérios de aceitação:** a API executa a exclusão conforme a política definida para a loja, retorna o resultado correspondente ao contrato aprovado e persiste a alteração; acessos recusados não alteram o catálogo.
- **Prioridade:** 10 — completa a gestão administrativa pela API.
- **Dependências:** PB-07; definir se a exclusão será permanente ou se haverá arquivamento. A exclusão permanente mencionada no PRD é proposta, não decisão tomada.
- **Rastreabilidade:** parte de API-02; §§ 4, 11, 12 e 14.

## Etapa futura 4 — integração e painel

### PB-11 — Exibir catálogo publicado na landing page

- **Objetivo:** permitir que visitantes consultem os produtos publicados em vez dos dados locais de exemplo.
- **Critérios de aceitação:** a página apresenta dados publicados fornecidos pela API e permite consultar mais produtos quando houver outras páginas; comunica carregamento, catálogo vazio e falha, oferecendo nova tentativa em caso de falha. Cartões acomodam preço ou imagem ausentes quando esses campos forem `null`.
- **Prioridade:** 11 — integra a oferta pública após disponibilidade da API.
- **Dependências:** PB-02 e PB-05; produtos publicados podem ser fornecidos por dados de teste enquanto a gestão não estiver pronta.
- **Rastreabilidade:** API-05; §§ 4, 7, 11 e 12.

### PB-12 — Acessar o painel e consultar produtos

- **Objetivo:** permitir que a pessoa responsável entre no painel e encontre produtos de qualquer status.
- **Critérios de aceitação:** a pessoa se autentica e acessa uma listagem paginada que mostra o status dos produtos; o painel permite consultar os dados de um produto. A interface comunica falhas de comunicação e oferece retentativa; acesso sem autorização é recusado.
- **Prioridade:** 12 — habilita a jornada de gestão no painel.
- **Dependências:** PB-06 e PB-07; confirmar prioridade e escopo do painel após validação da página visual.
- **Rastreabilidade:** parte de ADM-01; §§ 4, 5, 7, 12 e 14.

### PB-13 — Cadastrar e editar produtos no painel

- **Objetivo:** permitir que a pessoa autorizada prepare e mantenha produtos sem sair do painel.
- **Critérios de aceitação:** a pessoa cadastra produto como rascunho e edita um existente; o formulário apresenta erros de validação e confirma operações concluídas. Falhas de comunicação são apresentadas com opção de tentar novamente.
- **Prioridade:** 13 — permite preparar o catálogo pelo painel.
- **Dependências:** PB-12 e PB-08; confirmar campos comerciais e a forma de referência às imagens.
- **Rastreabilidade:** parte de ADM-01; §§ 4, 5, 7, 12 e 14.

### PB-14 — Controlar publicação pelo painel

- **Objetivo:** permitir que a pessoa autorizada publique ou retire de publicação os produtos preparados.
- **Critérios de aceitação:** a pessoa publica um produto e retorna um produto publicado a rascunho sem sair do painel; o painel confirma operações concluídas e apresenta erros ou falhas com opção de retentativa. Após cada mudança, a próxima consulta pública reflete a visibilidade atual.
- **Prioridade:** 14 — conclui a jornada de publicação pela interface.
- **Dependências:** PB-09 e PB-13; regras de publicação precisam estar definidas para PB-09.
- **Rastreabilidade:** ADM-01 e parte de ADM-02; §§ 4, 5, 7 e 12.

### PB-15 — Excluir produto pelo painel

- **Objetivo:** permitir que a pessoa autorizada remova um produto conforme a política da loja.
- **Critérios de aceitação:** a exclusão solicita confirmação antes da operação e segue a política definida; o painel confirma a conclusão ou apresenta falha de comunicação com opção de retentativa.
- **Prioridade:** 15 — completa o controle de catálogo no painel.
- **Dependências:** PB-10 e PB-12; política de exclusão definida.
- **Rastreabilidade:** ADM-02; §§ 4, 7, 12 e 14.

## Etapa futura 5 — preparação para produção

### PB-16 — Preparar armazenamento e recuperação do catálogo

- **Objetivo:** permitir que a loja preserve e recupere o catálogo antes da disponibilização em produção.
- **Critérios de aceitação:** o SQLite usa armazenamento persistente sob controle do servidor e fora do repositório; migrações versionadas são verificadas com dados existentes; um backup consistente é restaurado em ambiente separado e o catálogo pode ser lido da cópia restaurada. A política de backup e restauração é definida antes da disponibilização.
- **Prioridade:** 16 — obrigatório antes da disponibilização em produção.
- **Dependências:** PB-05; definir hospedagem e política de backup e restauração.
- **Rastreabilidade:** API-06; §§ 4, 10 a 12 e 14.

### PB-17 — Preparar acesso seguro e operação para produção

- **Objetivo:** permitir que a aplicação seja disponibilizada com acesso seguro e falhas relevantes identificáveis.
- **Critérios de aceitação:** HTTPS e origem da interface e API são configurados conforme a solução aprovada; rotas públicas e protegidas são verificadas antes da publicação; falhas relevantes da API são registradas sem senhas, cookies ou outros segredos. A disponibilização depende também da restauração testada em PB-16.
- **Prioridade:** 17 — preparação final antes da disponibilização em produção.
- **Dependências:** PB-05, PB-06 e PB-16; definir hospedagem e configuração de origem. O PRD propõe mesma origem para interface e API.
- **Rastreabilidade:** §§ 9, 11, 12 e 14.

## Decisões e premissas

- **Primeira entrega:** nome, segmento, público, identidade, textos, imagens e ação comercial definitiva ainda não estão definidos. Conteúdo ilustrativo autorizado e CTA para uma seção existente permitem validar a página; tecnologias de cliente e referências visuais também são escolhas em aberto.
- **Etapas futuras:** confirmar prioridade e escopo do painel após a validação; definir quem terá acesso, autenticação e recuperação; moeda, informações comerciais e campos obrigatórios para publicação; política de exclusão e hospedagem das imagens; hospedagem da API e do banco e política de backup e restauração.
- **Ordenação:** o PRD estabelece as etapas, mas não prioriza individualmente suas funcionalidades. A ordem acima é uma proposta. As seções da página podem ser trabalhadas em outra ordem desde que seus destinos existam na entrega completa. A dependência de destinos em PB-01 e PB-04 é uma condição de conclusão da página, não uma exigência de construir outras seções antes de iniciar esses itens.
- **Contratos técnicos:** o PRD descreve contratos e escolhas técnicas propostas; itens que dependem deles devem confirmá-los durante o planejamento individual, preservando os requisitos expressos e sem tratar propostas como decisões aprovadas.

## Fora de escopo e cobertura

Na primeira entrega ficam de fora API, banco, integração, administração, autenticação, implantação, monitoramento e métricas. API, banco, painel e preparação para produção constam apenas como etapas futuras propostas. Carrinho, checkout, pagamentos, pedidos, estoque, busca, filtros e páginas individuais de produtos permanecem fora do escopo planejado. Métricas comerciais dependem de objetivo, instrumentação e linha de base ainda não definidos.

Os requisitos RF-01 a RF-05 e RNF-01 a RNF-04 estão distribuídos em PB-01 a PB-04 e nos critérios comuns da primeira entrega; API-01 a API-06 e ADM-01 a ADM-02 estão cobertos pelos itens futuros correspondentes. As decisões em aberto impedem fechar critérios definitivos de publicação, exclusão, autenticação e operação; não há requisito considerado aprovado por este backlog.
