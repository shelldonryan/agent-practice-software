# Casa Aurora

## Desenvolvimento

O projeto usa Node.js 24. Instale o cliente com `npm ci --prefix client`.

1. Para experimentar o catálogo com dados de exemplo, execute `npm run seed --prefix server`. A carga usa um SQLite local vazio e preserva um catálogo já preenchido.
2. Inicie a API com `npm start --prefix server`.
3. Em outro terminal, execute `npm run dev --prefix client` e abra o endereço indicado pelo Vite. O Vite encaminha `/api` para a API local na porta 3001.

O arquivo SQLite padrão fica em `server/data/catalog.sqlite`. Para usar um banco separado, forneça o mesmo `CATALOG_DB_PATH` aos comandos de carga e inicialização.

## Verificação

`npm test --prefix server`, `npm test --prefix client`, `npm run lint --prefix client` e `npm run build --prefix client`.
