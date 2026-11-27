# PRD — Landing page comercial e gestão de produtos

**Status:** proposta inicial  
**Etapa atual:** interface visual da landing page  
**Data:** 26/11/2026

## 1. Contexto e problema

Uma loja precisa apresentar seus produtos a clientes por meio de uma aplicação web comercial. Em uma etapa futura, a equipe da loja também precisará de um painel administrativo para cadastrar e gerenciar esses produtos. A primeira entrega concentra-se exclusivamente na interface visual da landing page, permitindo avaliar sua apresentação e navegação antes de integrar dados ou desenvolver o painel.

O projeto está em planejamento. Este PRD reúne o escopo da primeira entrega e o desenho da aplicação client-server, com API em Node.js e banco de dados SQLite.

## 2. Objetivos

- Apresentar a loja e seus produtos de maneira clara e visualmente atraente.
- Ajudar visitantes a conhecer a oferta e identificar um próximo passo de interesse.
- Entregar uma interface adaptável a celulares, tablets e computadores.
- Organizar a interface em componentes reutilizáveis, facilitando a evolução posterior.
- Permitir que a loja mantenha seu catálogo e publique produtos para os visitantes por meio de uma API em Node.js com persistência em SQLite.

### Indicadores de sucesso

Nesta fase, o sucesso será avaliado pela conclusão dos critérios de aceitação deste documento e pela revisão visual da página nos tamanhos de tela definidos pela equipe. Métricas comerciais, como conversão e cliques, dependem da definição do objetivo comercial, de instrumentação e de uma linha de base; ainda não há metas estabelecidas.

## 3. Público e necessidades

- **Visitante / potencial cliente:** quer entender rapidamente o que a loja oferece, visualizar produtos e saber como demonstrar interesse.
- **Responsável pela loja:** quer apresentar produtos de forma consistente e atualizá-los pelo painel quando a gestão do catálogo estiver disponível.

## 4. Escopo da primeira entrega

Construir uma landing page com dados de exemplo locais e conteúdo claramente substituível, cobrindo:

1. Cabeçalho com identidade provisória e navegação entre seções.
2. Seção principal com proposta de valor, imagem ilustrativa e chamada para ação (CTA).
3. Apresentação de produtos em cartões, com imagem, nome, descrição curta e preço de exemplo quando aplicável.
4. Seção institucional ou de diferenciais da loja, com conteúdo provisório.
5. Seção final de contato ou chamada para ação e rodapé com informações provisórias.
6. Estados visuais responsivos, de foco e de interação para os elementos da página.

A ação comercial e seu destino ainda precisam ser definidos. Até lá, o CTA pode levar a uma seção existente da própria página, com um rótulo como **Ver produtos**. Imagens e textos são ilustrativos até que a loja forneça os materiais definitivos.

### Fora do escopo inicial

- Painel administrativo, login, permissões e cadastro ou edição de produtos.
- Banco de dados, API, integração com serviços externos e sincronização de catálogo.
- Carrinho, checkout, pagamento, pedidos e controle de estoque.
- Busca, filtros e páginas individuais de produtos.
- Implantação, monitoramento e coleta de métricas, salvo decisão posterior.

A API, o banco e o painel integram a visão planejada do produto, mas sua implementação e priorização ocorrem após a primeira entrega. Carrinho, checkout, pagamentos, pedidos, estoque, busca, filtros e páginas individuais permanecem fora do escopo planejado por enquanto.

### Etapas posteriores de catálogo e administração

A landing page consultará produtos publicados e o painel permitirá que pessoas autorizadas gerenciem o catálogo. Ambos acessarão a API HTTP em Node.js. O servidor será o único componente com acesso ao SQLite.

O produto terá as seguintes capacidades, a serem implementadas e priorizadas após a primeira entrega visual:

- Consultar produtos publicados na landing page, com estados de carregamento, catálogo vazio e falha de comunicação.
- Criar produtos como rascunho, consultar e editar seus dados, publicar ou retornar a rascunho e excluir produtos pelo painel futuro.
- Restringir o acesso às operações administrativas a pessoas autenticadas e autorizadas.
- Persistir os dados em SQLite e prever migrações e backups recuperáveis.

Cada produto deverá ter identificador, nome, descrição, status, datas de criação e atualização e, quando informados, preço em centavos e referência para imagem. Moeda, obrigatoriedade de preço e imagem para publicação e política de exclusão ainda dependem de decisão. A proposta técnica inicial considera exclusão permanente e imagens por referência, sem upload; essas escolhas devem ser confirmadas antes da implementação.

## 5. Jornada principal

1. O visitante acessa a landing page e entende a proposta da loja na seção inicial.
2. Navega pela página ou usa os links do cabeçalho para chegar aos produtos.
3. Examina os cartões e conhece os diferenciais da loja.
4. Aciona o CTA disponível e chega à seção indicada na própria página, enquanto o destino comercial definitivo não estiver definido.

### Jornada futura de administração

1. A pessoa responsável acessa o painel e se autentica.
2. Cadastra um produto como rascunho ou edita um produto existente.
3. Publica o produto quando estiver pronto; a API passa a incluí-lo no catálogo público.
4. Quando necessário, retorna o produto a rascunho ou o exclui, conforme a política de exclusão a ser confirmada.

## 6. Requisitos e critérios de aceitação

| ID | Requisito | Critério de aceitação |
| --- | --- | --- |
| RF-01 | Apresentar a loja | A página exibe identidade provisória, título e descrição da proposta em sua seção inicial. |
| RF-02 | Exibir produtos | A seção de produtos apresenta ao menos três exemplos, cada um com imagem, nome e descrição. Preços, se exibidos, são identificáveis como exemplos. |
| RF-03 | Permitir navegação | Os links de navegação levam às seções correspondentes e continuam utilizáveis nos tamanhos de tela testados. |
| RF-04 | Orientar próximo passo | O CTA possui texto claro e leva a um destino existente e compatível com a ação indicada. |
| RF-05 | Apresentar informações da loja | A página inclui uma seção institucional ou de diferenciais e um rodapé com conteúdo provisório. |
| RNF-01 | Adaptar a interface | Em larguras de 320 px, 768 px e 1440 px, o conteúdo permanece legível e utilizável, sem rolagem horizontal indesejada. |
| RNF-02 | Apoiar acessibilidade básica | A página usa estrutura semântica e títulos hierárquicos. Controles são acessíveis por teclado, têm foco visível e nomes descritivos. Imagens relevantes têm texto alternativo. |
| RNF-03 | Comunicar estados | Links e botões apresentam estados visíveis de interação e foco. O menu móvel, se implementado, indica se está aberto ou fechado. |
| RNF-04 | Facilitar manutenção | Os produtos de exemplo ficam separados da apresentação e os elementos repetidos usam componentes reutilizáveis. |

### Critérios para as etapas posteriores

| ID | Requisito | Critério de aceitação |
| --- | --- | --- |
| API-01 | Consultar catálogo público | A API retorna uma lista paginada que inclui somente produtos publicados. Quando não houver produtos publicados, retorna uma lista vazia com sucesso. |
| API-02 | Gerenciar produtos | Uma pessoa autorizada consegue criar rascunhos, listar, consultar, editar, publicar, retornar a rascunho e excluir produtos por meio da API. Os dados persistem após reiniciar o servidor. |
| API-03 | Validar entradas | A API rejeita produtos sem nome ou descrição válidos, preços negativos e status não reconhecidos, retornando um erro claro sem gravar dados inválidos. Regras adicionais de publicação dependem de confirmação. |
| API-04 | Proteger administração | A API responde com `401` quando não há sessão válida e `403` quando a pessoa autenticada não tem permissão. A recusa não altera o catálogo. |
| API-05 | Integrar catálogo | Após a integração, a landing page apresenta dados publicados da API, permite consultar mais produtos quando houver outras páginas e comunica carregamento, catálogo vazio e falha. |
| API-06 | Preservar dados | O banco utiliza armazenamento persistente, migrações versionadas e backup cuja restauração seja testada antes da disponibilização em produção. |
| ADM-01 | Operar o catálogo pelo painel | Uma pessoa autenticada consegue consultar, cadastrar, editar e publicar um produto sem sair do painel. O formulário apresenta erros de validação e confirma operações concluídas. |
| ADM-02 | Controlar a visibilidade | Depois de publicar ou voltar a rascunho pelo painel, a próxima consulta pública reflete a mudança. A exclusão pede confirmação e segue a política definida para a loja. |

Os critérios `API` e `ADM` serão usados para aceitar as etapas posteriores correspondentes. A política de exclusão ainda precisa ser definida.

## 7. Componentes necessários

- **Layout da página:** reúne as seções e define a estrutura e os espaçamentos gerais.
- **Cabeçalho / navegação:** apresenta a marca provisória e links para as seções. Pode incluir menu móvel quando necessário.
- **Hero:** comunica a proposta de valor e apresenta o CTA principal.
- **Botão ou link de CTA:** elemento reutilizável para conduzir à seção de interesse, com estados de interação e foco.
- **Lista de produtos e cartão de produto:** exibem os dados de exemplo de forma consistente, incluindo imagem, nome, descrição e eventual preço.
- **Seção institucional ou de diferenciais:** explica a loja ou suas vantagens com conteúdo provisório.
- **Seção final e rodapé:** encerram a narrativa e apresentam o destino disponível para o CTA e informações da loja.

### Componentes futuros do sistema

- **Cliente HTTP:** conecta a interface à API e trata respostas e falhas.
- **API de produtos:** expõe consultas públicas e operações administrativas, valida entradas e aplica as regras de publicação.
- **Autenticação e autorização:** identificam pessoas administradoras e restringem operações de gestão no servidor.
- **Camada de persistência:** acessa o SQLite, mantém os produtos e aplica migrações.
- **Painel administrativo:** tela de login, listagem paginada com status de cada produto, formulário de cadastro e edição, ações de publicação e retorno a rascunho e confirmação de exclusão. A interface apresenta os resultados da API e oferece opção de tentar novamente quando houver falha de comunicação.

## 8. Estrutura de arquivos sugerida

A estrutura mantém cliente e servidor no mesmo repositório. Na primeira entrega, basta criar `client/`. O diretório `server/` entra na etapa da API. React e TypeScript são sugestões para o cliente. A proposta para o servidor é Node.js com TypeScript e Express, com a versão do Node.js e a biblioteca de acesso ao SQLite definidas no início da implementação.

```text
product-manage/
├── PRD.md
├── client/
│   ├── public/images/          # imagens locais
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.tsx
│   │   │   ├── Hero.tsx
│   │   │   ├── ProductCard.tsx
│   │   │   ├── ProductList.tsx
│   │   │   ├── AboutSection.tsx
│   │   │   ├── CallToAction.tsx
│   │   │   └── Footer.tsx
│   │   ├── data/products.ts    # exemplos da primeira entrega
│   │   ├── styles/global.css
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
└── server/                     # etapa da API
    ├── src/
    │   ├── app.ts              # configuração HTTP
    │   ├── server.ts           # inicialização do servidor
    │   ├── routes/             # endpoints e validação das requisições
    │   ├── services/           # regras de catálogo e sessão
    │   ├── repositories/       # consultas parametrizadas
    │   ├── middleware/         # autorização e tratamento de erros
    │   └── database/           # conexão e migrações versionadas
    ├── tests/                  # testes de integração com SQLite isolado
    ├── .env.example            # nomes de variáveis, sem segredos
    └── package.json
```

Na integração, o cliente ganha um módulo HTTP em `src/services/`. As telas administrativas podem ser organizadas em `src/admin/` quando o painel for desenvolvido.

## 9. Arquitetura client-server

```mermaid
flowchart LR
    L[Landing page] -->|Consulta pública| A[API HTTP em Node.js]
    P[Painel administrativo] -->|Gestão autenticada| A
    A -->|Leitura e gravação| D[(SQLite)]
```

O servidor recebe requisições JSON, valida os dados e as permissões e aplica as regras de catálogo antes de consultar ou gravar no banco. A listagem pública deve aplicar o filtro de publicação na consulta e retornar somente os campos usados pelo catálogo. Na configuração de produção proposta, a interface e a API compartilham a mesma origem, com requisições da interface para `/api/v1`. Em desenvolvimento, um proxy local pode encaminhar as requisições ao servidor.

## 10. Modelo de dados e persistência

A tabela `products` guarda o catálogo. Os nomes das colunas são sugestões para as migrações.

| Coluna | Tipo no SQLite | Regra proposta |
| --- | --- | --- |
| `id` | `INTEGER` | Chave primária gerada pelo banco. |
| `name` | `TEXT` | Obrigatório e não vazio após remover espaços nas extremidades. |
| `description` | `TEXT` | Obrigatória e não vazia após remover espaços nas extremidades. |
| `price_cents` | `INTEGER` | Inteiro não negativo ou `NULL`. A moeda será definida para a loja. |
| `image_url` | `TEXT` | Referência para uma imagem da loja ou `NULL`. A proposta inicial usa uma URL HTTPS. |
| `status` | `TEXT` | `draft` ou `published`, com `draft` como valor inicial. |
| `created_at` | `TEXT` | Data de criação em UTC, gerada pelo servidor. |
| `updated_at` | `TEXT` | Data da última alteração em UTC, atualizada pelo servidor. |

Cadastro e edição aplicam as mesmas validações de campo. Qualquer operação que deixe o produto publicado valida o registro completo após aplicar as alterações, incluindo os campos que a loja definir como obrigatórios. Se a validação falhar, o registro anterior é preservado. Nome, descrição, status e preço têm restrições também no banco. Um índice por `status` e `id` atende à listagem pública ordenada. As datas trafegam na API em formato ISO 8601.

As migrações devem ser versionadas e testadas num banco novo e num banco com dados existentes. O servidor usa um caminho configurável para o arquivo SQLite. Em produção, o arquivo fica em armazenamento persistente sob controle do servidor e fora do repositório. O plano inicial considera uma instância da API. Se houver necessidade de múltiplas instâncias com escrita ou maior concorrência, reavaliar a topologia e o banco com base no volume esperado.

## 11. Contrato proposto da API

As rotas usam o prefixo `/api/v1`. As operações de administração exigem sessão válida e permissão de administrador. As três rotas de sessão abaixo compõem a proposta de autenticação e podem ser ajustadas se a loja optar por um provedor de identidade.

| Método e rota | Acesso | Resultado esperado |
| --- | --- | --- |
| `GET /api/v1/products` | Público | `200` com a lista paginada de produtos publicados. |
| `POST /api/v1/auth/login` | Público | Recebe `email` e `password`. Em caso de sucesso, cria a sessão e devolve `200` com a identificação da conta. |
| `GET /api/v1/auth/session` | Autenticado | `200` com a identificação da conta e sua permissão. |
| `POST /api/v1/auth/logout` | Autenticado | Invalida a sessão e remove o cookie. Retorna `204`. |
| `GET /api/v1/admin/products` | Administrador | `200` com a lista paginada de produtos de qualquer status. |
| `GET /api/v1/admin/products/:id` | Administrador | `200` com os dados de um produto. |
| `POST /api/v1/admin/products` | Administrador | `201` com o produto criado como rascunho. |
| `PATCH /api/v1/admin/products/:id` | Administrador | `200` com o produto atualizado. Aceita edição de campos e mudança de status. |
| `DELETE /api/v1/admin/products/:id` | Administrador | `204` após exclusão, conforme a política aprovada. |

- **Listagem.** `page` e `pageSize` são inteiros positivos. A primeira página é o padrão e o `pageSize` padrão proposto é `20`, com máximo de `100`. A resposta inclui `items`, `page`, `pageSize` e `total`. A ordem é por `id` decrescente. Na listagem pública, `total` conta somente produtos publicados. Uma página sem resultados devolve `items: []`.
- **Campos.** A resposta pública inclui `id`, `name`, `description`, `priceCents` e `imageUrl`. A resposta administrativa inclui também `status`, `createdAt` e `updatedAt`. A interface deve prever um cartão sem preço ou imagem quando esses campos forem `null`.
- **Gravação.** `POST` recebe `name`, `description` e, opcionalmente, `priceCents` e `imageUrl`. `PATCH` exige pelo menos um campo permitido e pode incluir `status`. Campos omitidos mantêm seu valor e `null` limpa os campos opcionais. Campos desconhecidos, IDs inválidos e entradas malformadas são recusados.
- **Erros.** Usar `400` para entrada inválida, `401` para falha de autenticação, `403` para falta de permissão, `404` para produto inexistente e `500` para falhas inesperadas. O formato proposto é `{"error":{"code":"VALIDATION_ERROR","message":"Dados inválidos"}}`, com detalhes de campos quando necessários. Respostas de erro genéricas não expõem consultas, credenciais ou rastros de execução.

### Autenticação e operação

A proposta para uma loja é provisionar a conta administrativa fora da interface pública e usar uma sessão mantida no servidor. Se a loja adotar contas locais, o SQLite terá tabelas auxiliares para contas e sessões. A conta armazena o hash da senha. A sessão armazena o hash do seu identificador, a conta associada e a data de expiração. O navegador recebe um cookie de sessão `HttpOnly`, `Secure` em produção e com `SameSite` adequado. Requisições que alteram dados devem ter proteção contra CSRF. O servidor deve limitar tentativas de login e verificar a permissão a cada operação administrativa.

Antes de publicar, configurar HTTPS, armazenamento persistente e backups consistentes por um mecanismo de backup do SQLite. Restaurar uma cópia em ambiente separado e verificar que o catálogo pode ser lido da cópia restaurada. Registrar falhas relevantes da API sem incluir senhas, cookies ou outros segredos.

## 12. Planejamento de execução e validação

| Etapa | Entrega | Verificação |
| --- | --- | --- |
| 1. Landing page visual | Definir conteúdo provisório e identidade, criar o cliente e implementar as seções com produtos locais. | Revisar a página em 320 px, 768 px e 1440 px. Verificar navegação por teclado, imagens, foco, links e critérios `RF` e `RNF`. |
| 2. API e banco | Confirmar regras do produto, preparar o servidor, as migrações e a listagem pública. Usar dados de teste em banco isolado. | Verificar paginação, catálogo vazio, presença de publicados e ausência de rascunhos. Reiniciar o servidor de teste e verificar a persistência. |
| 3. Administração via API | Implementar autenticação e autorização, depois cadastro, edição, publicação, retorno a rascunho e exclusão conforme a política escolhida. | Testar `401`, `403`, encerramento e expiração de sessão, entradas inválidas e transições de status. Consultar o catálogo público após cada mudança de visibilidade. |
| 4. Integração e painel | Conectar a landing page à API e construir as telas de login, listagem e formulário do painel. | No navegador, validar carregamento, catálogo vazio, erro e retentativa. Cadastrar e publicar pelo painel e conferir o produto na landing page. |
| 5. Preparação para produção | Configurar origem, HTTPS, armazenamento persistente, migrações e backup. | Aplicar a migração com dados existentes em ambiente de teste, restaurar o backup e verificar as rotas públicas e protegidas antes da publicação. |

## 13. Premissas, dependências e riscos

- A primeira versão pode usar material ilustrativo com permissão de uso enquanto a loja prepara a identidade, as imagens e o catálogo.
- Os dados locais da primeira entrega servem à demonstração visual. A etapa integrada usa os produtos publicados no SQLite como fonte do catálogo.
- A ausência de uma ação comercial definida limita a validação da conversão e o desenho definitivo do CTA.
- O cadastro definitivo e a publicação dependem da definição dos campos comerciais. O painel depende das rotas administrativas protegidas.

## 14. Decisões em aberto

1. Qual é o nome da loja, seu segmento e o público prioritário?
2. Existe identidade visual, texto institucional, catálogo e imagens autorizadas para uso?
3. Qual deve ser a ação principal do visitante: contato, compra em outro canal ou outra opção? Qual será o destino?
4. Quais informações reais devem aparecer em cada produto, incluindo preço?
5. Há preferência por tecnologia, referência visual ou requisitos adicionais de acessibilidade?
6. Qual será a prioridade e o escopo do painel administrativo após a validação da landing page?
7. Quem terá acesso administrativo e como ocorrerão autenticação e recuperação de acesso?
8. Qual será a moeda e quais campos serão obrigatórios para publicar um produto?
9. A exclusão será permanente ou os produtos deverão ser arquivados? Como serão hospedadas as imagens?
10. Onde serão hospedadas a API e o banco SQLite, e qual será a política de backup e restauração?
