# Casa Aurora

## Desenvolvimento

O projeto usa Node.js 24. Instale o cliente com `npm ci --prefix client`.

1. Para experimentar o catálogo com dados de exemplo, execute `npm run seed --prefix server`. A carga usa um SQLite local vazio e preserva um catálogo já preenchido.
2. Inicie a API com `npm start --prefix server`.
3. Em outro terminal, execute `npm run dev --prefix client` e abra o endereço indicado pelo Vite. O Vite encaminha `/api` para a API local na porta 3001.

O arquivo SQLite padrão fica em `server/data/catalog.sqlite`. Para usar um banco separado, forneça o mesmo `CATALOG_DB_PATH` aos comandos de carga e inicialização.

## Verificação

`npm test --prefix server`, `npm test --prefix client`, `npm run lint --prefix client` e `npm run build --prefix client`.

## Backup e restauração

Execute um backup diário para armazenamento privado separado do volume do catálogo e mantenha sete cópias diárias. Uma vez por mês, restaure uma cópia em um arquivo novo e inicie uma instância de teste apontando para ele. Confira a listagem pública e a sessão administrativa. Registre a data da verificação e o resultado.

Os comandos exigem um destino novo, livre de arquivos auxiliares SQLite (`-wal`, `-shm` e `-journal`). O backup usa a API de snapshot do SQLite. A restauração aplica as migrações e invalida as sessões somente na cópia restaurada.

```bash
CATALOG_DB_PATH=/var/lib/casa-aurora/catalog.sqlite \
  npm run --silent backup --prefix server -- /backups/casa-aurora/catalog-2026-11-27.sqlite
npm run --silent restore --prefix server -- /backups/casa-aurora/catalog-2026-11-27.sqlite \
  /var/lib/casa-aurora-teste/recuperado.sqlite
```

Após sucesso, a saída do comando informa o total de produtos verificados, incluindo rascunhos e arquivados. Nunca use o arquivo ativo como destino de restauração.

## Modo de produção

Use uma instância Node com armazenamento persistente privado, fora do repositório. Gere o build com `npm ci --prefix client` e `npm run build --prefix client`. O processo entrega a landing page, o painel e a API na mesma origem HTTPS.

```bash
NODE_ENV=production \
APP_ORIGIN=https://loja.example:8443 HOST=0.0.0.0 PORT=8443 \
CATALOG_DB_PATH=/var/lib/casa-aurora/catalog.sqlite \
TLS_CERT_PATH=/caminho/privado/certificado.pem TLS_KEY_PATH=/caminho/privado/chave.pem \
npm start --prefix server
```

A origem deve corresponder ao domínio e à porta públicos. Use o certificado da hospedagem e restrinja o acesso ao volume, aos backups e à chave do certificado ao operador e ao processo que os utilizam. Em produção, o cookie da sessão exige HTTPS. Passe o mesmo `CATALOG_DB_PATH` ao comando `account` para provisionar o painel dessa instância.

Antes de disponibilizar, teste a restauração em outro arquivo e aponte a instância de verificação para ele. Confira a landing page e `GET /api/v1/products`, o login no painel e os resultados 401 sem sessão e 403 para uma conta `viewer`. Os registros de falha saem em JSON no stderr, com horário UTC, categoria, status e código.
