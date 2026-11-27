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

## Backup e restauração

Execute um backup diário para armazenamento privado separado do volume do catálogo e mantenha sete cópias diárias. Uma vez por mês, restaure uma cópia em um arquivo novo e inicie uma instância de teste apontando para ele. Confira a listagem pública e a sessão administrativa. Registre a data da verificação e o resultado.

Os comandos criam arquivos novos. O backup usa a API de snapshot do SQLite. A restauração aplica as migrações e invalida as sessões somente na cópia restaurada.

```bash
CATALOG_DB_PATH=/var/lib/casa-aurora/catalog.sqlite \
  npm run --silent backup --prefix server -- /backups/casa-aurora/catalog-2026-11-27.sqlite
npm run --silent restore --prefix server -- /backups/casa-aurora/catalog-2026-11-27.sqlite \
  /var/lib/casa-aurora-teste/recuperado.sqlite
```

Após sucesso, a saída do comando informa o total de produtos verificados, incluindo rascunhos e arquivados. Nunca use o arquivo ativo como destino de restauração.
