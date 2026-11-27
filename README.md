# Casa Aurora

## Desenvolvimento

O projeto usa Node.js 24. Instale o cliente com `npm ci --prefix client`.

1. Para experimentar o catálogo com dados de exemplo, execute `npm run seed --prefix server`. A carga usa um SQLite local vazio e preserva um catálogo já preenchido.
2. Inicie a API com `npm start --prefix server`.
3. Em outro terminal, execute `npm run dev --prefix client` e abra o endereço indicado pelo Vite. O Vite encaminha `/api` para a API local na porta 3001.

O arquivo SQLite padrão fica em `server/data/catalog.sqlite`. Para usar um banco separado, forneça o mesmo `CATALOG_DB_PATH` aos comandos de carga e inicialização.

## Verificação

`npm test --prefix server`, `npm test --prefix client`, `npm run lint --prefix client` e `npm run build --prefix client`.

## Acesso ao painel

Acesse `/admin` na mesma origem indicada pelo Vite. Crie ou redefina uma conta passando a senha pela entrada padrão ao comando abaixo. Em Bash, a entrada de senha fica oculta.

```bash
read -rs -p 'Senha do painel: ' senha
printf '\n'
printf '%s' "$senha" | npm run account --prefix server -- gerente@example.com admin
unset senha
```

Use uma senha com pelo menos 12 caracteres. A função `viewer` pode iniciar sessão e recebe acesso negado no painel. Usar novamente o comando com o mesmo e-mail atualiza a senha e encerra as sessões anteriores dessa conta.

Defina `APP_ORIGIN` ao iniciar a API se a origem do Vite mudar. O padrão é `http://127.0.0.1:5173`.
