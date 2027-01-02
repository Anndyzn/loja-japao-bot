# HK Nippon store

API backend para uma loja de produtos do Japao, com cadastro de produtos,
clientes, pedidos, pagamentos, solicitacoes de produtos e dashboard.

O projeto foi criado para aprender Full Stack na pratica. A API usa Express,
TypeScript, PostgreSQL, Docker e Prisma.

## Tecnologias

- Node.js
- TypeScript
- Express
- PostgreSQL
- Docker Compose
- Prisma

## Como Rodar

Instale as dependencias:

```bash
npm install
```

Crie o arquivo `.env` a partir do exemplo:

```bash
copy .env.example .env
```

O `.env.example` e apenas um modelo seguro para subir no Git. Depois de copiar,
preencha o `.env` local com os seus dados reais:

```txt
ADMIN_EMAIL="seu-email-admin"
ADMIN_PASSWORD="sua-senha-forte"
```

O comando `npm run db:seed` cria o admin inicial. Se o e-mail ja existir,
a conta e a senha cadastradas sao preservadas. Em desenvolvimento, o
comando inclui produtos e clientes de demonstracao.

Com `NODE_ENV=production`, o comando cria somente o admin inicial e exige
`ADMIN_EMAIL` e uma `ADMIN_PASSWORD` de pelo menos 10 caracteres, diferente
das senhas de exemplo. A hospedagem pode fornecer as variaveis pelo painel.

As variaveis principais sao:

```txt
NODE_ENV=development
PORT=3000
APP_NOME="HK Nippon store"
LOJA_CONTATO_EMAIL="enviatudojapao@gmail.com"
LOJA_HERO_ETIQUETA="Importados do Japão"
LOJA_HERO_TITULO="Beleza e cuidados para o dia a dia"
LOJA_HERO_DESCRICAO="Explore nossa seleção de skincare, maquiagem e cuidados pessoais."
LOJA_HERO_IMAGEM_URL="/loja/assets/hero-beleza.jpg"
LOJA_COR_PRINCIPAL="#c52233"
LOJA_COR_PRINCIPAL_ESCURO="#8e1724"
LOJA_ATENDIMENTO_TEXTO="Atendimento pelo WhatsApp apos a confirmacao do pedido."
DATABASE_URL="postgresql://..."
UPLOADS_DIR="public/uploads"
TRUST_PROXY=false
LOG_REQUESTS=true
PUBLIC_WRITE_MAX_REQUISICOES=30
PUBLIC_WRITE_JANELA_MINUTOS=10
PUBLIC_TRACKING_MAX_CONSULTAS=60
PUBLIC_TRACKING_JANELA_MINUTOS=10
ADMIN_LOGIN_MAX_TENTATIVAS=5
ADMIN_LOGIN_BLOQUEIO_MINUTOS=15
PIX_CHAVE=""
PIX_RECEBEDOR=""
FRETE_CEP_ORIGEM="00000000"
MELHOR_ENVIO_AMBIENTE="sandbox"
MELHOR_ENVIO_TOKEN="cole-seu-token-sandbox-aqui"
MELHOR_ENVIO_CONTATO="seu-email@example.com"
AUTH_TOKEN_SECRET="gere-um-segredo-com-npm-run-gerar-segredo"
```

`PORT` define onde a API vai rodar. Em desenvolvimento, o padrao e `3000`.
`APP_NOME` define o nome exibido no admin, na loja publica e em mensagens de
WhatsApp geradas pelo sistema. Para adaptar para outro cliente, troque esse
valor no `.env` local ou no ambiente de producao.
`LOJA_CONTATO_EMAIL` e publico: aparece em Privacidade e Atendimento e deve ser
configurado explicitamente em producao. Nao use um e-mail que nao queira divulgar.
`LOJA_HERO_ETIQUETA`, `LOJA_HERO_TITULO`, `LOJA_HERO_DESCRICAO` e
`LOJA_HERO_IMAGEM_URL` controlam o conteudo principal da vitrine publica.
Use uma URL local iniciada com `/` ou uma URL `https://`.
`LOJA_COR_PRINCIPAL` e `LOJA_COR_PRINCIPAL_ESCURO` controlam os botoes e
destaques da loja publica. Use cores hexadecimais com 6 digitos, como
`#c52233`.
`LOJA_ATENDIMENTO_TEXTO` aparece nas telas publicas como orientacao curta de
atendimento ou suporte.
`UPLOADS_DIR` define onde as fotos enviadas pelo admin ficam salvas no disco.
O padrao local e `public/uploads`, e as imagens continuam sendo acessadas pela
URL publica `/uploads/...`.
`TRUST_PROXY` deve ficar `true` somente quando a API estiver atras de um proxy
confiavel. Isso ajuda o Express a identificar corretamente o IP real do cliente.
`LOG_REQUESTS` controla os logs simples de requisicao no terminal.
`PUBLIC_WRITE_MAX_REQUISICOES` e `PUBLIC_WRITE_JANELA_MINUTOS` limitam criacoes
publicas, como cliente, pedido e solicitacao, para reduzir spam.
`PUBLIC_TRACKING_MAX_CONSULTAS` e `PUBLIC_TRACKING_JANELA_MINUTOS` limitam a
consulta publica de acompanhamento de pedidos.
`ADMIN_LOGIN_MAX_TENTATIVAS` e `ADMIN_LOGIN_BLOQUEIO_MINUTOS` controlam a
protecao contra muitas tentativas de login incorretas no admin.
`PIX_CHAVE` e `PIX_RECEBEDOR` aparecem para o cliente no checkout e no
acompanhamento enquanto o pedido esta aguardando pagamento.
`FRETE_CEP_ORIGEM`, `MELHOR_ENVIO_AMBIENTE`, `MELHOR_ENVIO_TOKEN` e
`MELHOR_ENVIO_CONTATO` configuram a cotacao automatica de frete.
`AUTH_TOKEN_SECRET` assina o login do admin. Em desenvolvimento o sistema aceita
um valor local, mas em producao ele deve ser trocado por um texto forte,
com pelo menos 32 caracteres.

Para gerar um segredo forte:

```bash
npm run gerar:segredo
```

A porta do banco pode variar entre computadores. O `.env` e local e nao vai
para o Git: ao atualizar o projeto, preserve esse arquivo em cada maquina.

Por padrao, o Docker Compose usa a porta `5432`. Se ela estiver ocupada,
ajuste **os dois valores** no `.env` local, por exemplo:

```env
POSTGRES_PORT=5433
DATABASE_URL="postgresql://loja_japao:loja_japao@localhost:5433/loja_japao_bot?schema=public"
```

O `POSTGRES_PORT` define a porta no computador; dentro do container, o
PostgreSQL continua usando `5432`. Sem `POSTGRES_PORT`, o padrao e `5432`,
mantendo a compatibilidade com o `.env` antigo. Apos mudar a porta, execute
`npm run db:up` e reinicie a API. Nao e necessario apagar o volume do banco.

Suba o banco PostgreSQL:

```bash
npm run db:up
```

Crie as tabelas no banco:

```bash
npm run db:migrate
```

Gere o Prisma Client:

```bash
npm run db:generate
```

Cadastre produtos e clientes iniciais:

```bash
npm run db:seed
```

Inicie a API:

```bash
npm run dev
```

A API roda em:

```txt
http://localhost:3000
```

A raiz da API retorna um JSON com links rapidos para `info`, `health`, admin,
loja, carrinho e acompanhamento.

O health check da API roda em:

```txt
http://localhost:3000/health
```

Ele retorna `200` quando a API e o banco estao respondendo. Se o banco falhar,
retorna `503`, que e o codigo usado para indicar indisponibilidade temporaria.

As informacoes publicas da API rodam em:

```txt
http://localhost:3000/info
```

Essa rota retorna nome, versao, ambiente, uptime e horario da API sem consultar
o banco e sem expor segredos.

A configuracao publica da loja roda em:

```txt
http://localhost:3000/configuracao-publica
```

Essa rota retorna somente dados publicos de personalizacao, como nome da loja,
texto da vitrine, imagem e cores. Ela nao expoe Pix, tokens ou segredos.

A tela admin roda em:

```txt
http://localhost:3000/admin
```

A loja publica roda em:

```txt
http://localhost:3000/loja
```

O carrinho e checkout rodam em:

```txt
http://localhost:3000/loja/carrinho
```

A tela publica de acompanhamento roda em:

```txt
http://localhost:3000/loja/acompanhamento
```

Se o PowerShell bloquear `npm`, use `npm.cmd`:

```bash
npm.cmd run dev
```

## Ambiente de Producao

Antes de colocar no ar, configure um `.env` proprio no servidor:

```env
NODE_ENV=production
PORT=3000
APP_NOME="Nome da loja"
LOJA_HERO_ETIQUETA="Categoria ou chamada curta"
LOJA_HERO_TITULO="Titulo principal da loja"
LOJA_HERO_DESCRICAO="Descricao curta da proposta da loja"
LOJA_HERO_IMAGEM_URL="/loja/assets/hero-beleza.jpg"
LOJA_COR_PRINCIPAL="#c52233"
LOJA_COR_PRINCIPAL_ESCURO="#8e1724"
LOJA_ATENDIMENTO_TEXTO="Atendimento pelo WhatsApp apos a confirmacao do pedido."
DATABASE_URL="postgresql://usuario:senha@host:5432/banco?schema=public"
UPLOADS_DIR="/caminho/persistente/uploads"
TRUST_PROXY=true
LOG_REQUESTS=true
PUBLIC_WRITE_MAX_REQUISICOES=30
PUBLIC_WRITE_JANELA_MINUTOS=10
PUBLIC_TRACKING_MAX_CONSULTAS=60
PUBLIC_TRACKING_JANELA_MINUTOS=10
ADMIN_LOGIN_MAX_TENTATIVAS=5
ADMIN_LOGIN_BLOQUEIO_MINUTOS=15
PIX_CHAVE="sua-chave-pix"
PIX_RECEBEDOR="Nome que recebe o Pix"
FRETE_CEP_ORIGEM="cep-de-postagem-com-8-digitos"
MELHOR_ENVIO_AMBIENTE="production"
MELHOR_ENVIO_TOKEN="token-privado-do-melhor-envio"
MELHOR_ENVIO_CONTATO="email-de-contato"
AUTH_TOKEN_SECRET="gere-um-segredo-forte-com-mais-de-32-caracteres"
```

Voce pode gerar o valor do `AUTH_TOKEN_SECRET` com:

```bash
npm.cmd run gerar:segredo
```

Em `NODE_ENV=production`, o servidor nao inicia se `AUTH_TOKEN_SECRET` estiver
vazio, curto demais ou com o valor de exemplo. Isso evita publicar o admin com
tokens faceis de falsificar.

Antes de publicar, rode uma verificacao basica do ambiente:

```bash
npm.cmd run verificar:deploy
```

Esse comando confere variaveis obrigatorias, segredo do admin, dados Pix,
configuracao de frete, URL publica, e-mail de recuperacao, valores booleanos e
se `UPLOADS_DIR` pode ser criado/escrito. Ele nao imprime valores sensiveis.
Em producao, a recuperacao precisa estar configurada com uma origem HTTPS.
Uma configuracao parcial de e-mail e erro tambem em desenvolvimento, pois
impediria a API de iniciar. Com todos os campos vazios, o ambiente local
continua funcionando e a verificacao mostra um aviso.

Essa checagem nao conecta ao SMTP nem comprova entrega de e-mail, conexao ao
banco ou persistencia das fotos. Teste a recuperacao real, /health e a
restauracao de um backup em banco separado antes de abrir a loja.
ADMIN_PASSWORD configura o admin inicial no seed; mudar esse valor nao altera
a senha de um admin que ja existe. Use a tela Seguranca para trocar essa senha.

No servidor, use Node.js 24 e instale as dependencias do lockfile. O TypeScript
e o Prisma CLI precisam estar disponiveis durante o build e as migrations.
Execute na raiz do projeto:

```bash
npm ci --include=dev
npm run build:deploy
npm run db:deploy
```

Na primeira instalacao, rode `npm run db:seed` com as credenciais do admin
inicial. No servico de hospedagem, use `npm start` para iniciar a API e
`/health` para verificar a conexao com o banco.

Para uma publicacao real, tambem garanta HTTPS, backup do banco e persistencia
para a pasta configurada em `UPLOADS_DIR`, porque as fotos dos produtos ficam
nessa pasta.

O projeto tambem possui `.dockerignore` para evitar que `.env`, `node_modules`,
`dist`, `generated`, caches e uploads locais sejam enviados em builds Docker.

Ao receber `Ctrl+C`, `SIGINT` ou `SIGTERM`, a API tenta encerrar com seguranca:
fecha o servidor HTTP e desconecta do banco antes de finalizar o processo.

O login admin possui uma protecao simples contra varias senhas erradas. Por
padrao, 5 falhas para o mesmo IP e email bloqueiam novas tentativas por 15
minutos. Em uma estrutura com varios servidores, essa contagem deve evoluir
para banco ou cache compartilhado.

Rotas publicas que criam dados possuem limite simples por IP. Por padrao, sao
30 envios a cada 10 minutos para cliente, pedido e solicitacao. Se a
chamada tiver token admin valido, esse limite publico nao e aplicado.
O acompanhamento publico de pedido tambem tem limite por IP. Por padrao, sao 60
consultas a cada 10 minutos.

A API tambem envia headers basicos de seguranca nas respostas, como bloqueio de
iframe, protecao contra MIME sniffing, politica simples de permissao de
recursos do navegador e `Content-Security-Policy`. A CSP permite recursos do
proprio sistema e conexao com `https://viacep.com.br`, usada na busca de CEP do
checkout.

Toda resposta tambem recebe `X-Request-Id`. Esse identificador ajuda a ligar um
erro visto no navegador ou cliente HTTP com o log correspondente no servidor.
Quando `LOG_REQUESTS=true`, cada requisicao registra metodo, caminho sem
parametros da URL, status, tempo de resposta e `requestId` no terminal.

## Checklist Antes de Publicar

Use este checklist para saber se o projeto ja esta pronto para uma primeira
versao online:

### Prévia da loja no Render

O [Blueprint](render.yaml) configura um Web Service, um PostgreSQL 16 e
1 GB de disco para as fotos. Os recursos ficam na mesma região, Virgínia.
O banco usa a rede interna e os deploys do serviço são iniciados manualmente.

No workspace Hobby, crie o Blueprint usando este repositório e a branch com
`render.yaml`. Revise a estimativa de custo no painel antes de aplicar. Preencha
os campos pedidos no formulário com os dados do admin, contato, Gmail, Pix e
Melhor Envio de produção. Use a senha de app do Gmail já usada no SMTP.
O Render preenche a conexão do banco e gera os segredos iniciais. A origem
HTTPS da prévia vem da URL do serviço.

Após criar os recursos, desative o Auto Sync nas configurações do Blueprint
para revisar também as mudanças de infraestrutura antes de aplicá-las.

Abra a raiz da URL do Render para receber o pedido de autenticação do
navegador. Use o usuário `previa` e a senha `LOJA_PREVIA_SENHA` da aba
Environment. Depois, entre em `/admin` com `ADMIN_EMAIL` e `ADMIN_PASSWORD`
do serviço ou teste a loja em `/loja`. A rota `/health` continua disponível
para a checagem do Render. Use contas e pedidos de teste nesta etapa.

### Backup da prévia no Render

1. **Banco.** No painel, abra `hk-nippon-store-db` → **Recovery** → **Create export**. Quando o arquivo `.dir.tar.gz` ficar disponível, baixe-o. O Render mantém essa exportação por sete dias. A recuperação para um horário específico no plano Hobby cobre os últimos três dias e cria outro banco. [Documentação de backup do PostgreSQL no Render](https://render.com/docs/postgresql-backups#logical-backups)
2. **Fotos.** Em `hk-nippon-store-privada` → **Disk**, confira a data do último snapshot. O Render cria um por dia e mantém cada um por sete dias. A restauração do snapshot substitui o disco inteiro e perde as alterações posteriores à data escolhida. [Documentação de snapshots do Render](https://render.com/docs/disks#disk-snapshots)
3. **Cópia fora do Render.** Guarde a exportação do banco e uma cópia de `/var/data/uploads` na mesma pasta datada e privada. Faça as duas cópias no mesmo período, de preferência sem cadastrar produtos ou trocar fotos. Use essa rotina antes de mudanças importantes e também durante a operação da loja. [Transferência de arquivos do disco](https://render.com/docs/disks#scp)

#### Cópia pelo terminal

Depois de baixar a exportação do banco, execute na raiz do projeto com o mesmo usuário do computador que cadastrou a chave SSH.

```powershell
npm run backup:render
```

O comando usa o arquivo `.dir.tar.gz` modificado mais recentemente em Downloads. Confira o nome exibido, principalmente se houver exportações antigas. Ele valida o gzip e a estrutura do banco `hk_nippon_store_db`, compara a cópia com o original e baixa `/var/data/uploads` usando o OpenSSH. Se solicitado, digite a frase secreta da chave no terminal. Nunca grave essa senha no projeto.

Configure `RENDER_SSH` no `.env` local com o trecho `usuario@servidor` de **Connect → SSH** ou informe quando o comando pedir. Para outra pasta de downloads, defina `RENDER_DOWNLOADS`. São necessários Node, tar e scp com suporte a SFTP. O backup local via Docker continua disponível em `npm run backup`.

Cada execução cria uma pasta nova em `backups/` com data UTC. Só guarde como concluída a pasta sem o sufixo `.incompleto`. Ela contém `banco.dir.tar.gz`, `uploads/` e `manifesto.json`. Se a cópia falhar ou não vier nenhuma foto, corrija o problema e rode novamente. Para conferir a integridade depois, substitua o caminho pelo exibido ao final.

```powershell
npm run backup:verificar -- "backups/render-NOME-DA-PASTA"
```

A verificação compara os arquivos com os hashes registrados. Para confirmar a recuperação, faça também o ensaio de restauração descrito abaixo.

#### Alternativa manual

Para baixar as fotos, [cadastre sua chave SSH pública no Render](https://render.com/docs/ssh#ssh-setup). Em **Connect** → **SSH** do serviço, copie o trecho `usuario@servidor` do comando exibido. No PowerShell, a partir da sua pasta privada de backups, rode:

```powershell
$destino = New-Item -ItemType Directory -Path ("render-" + (Get-Date -Format "yyyy-MM-dd-HHmmss"))
$renderSsh = "usuario@servidor"
scp.exe -s -r "${renderSsh}:/var/data/uploads" $destino.FullName
```

Substitua `usuario@servidor` pelo endereço copiado. Ao terminar, confira se as fotos abrem na pasta `uploads` criada localmente e guarde o arquivo do banco na pasta datada. Essa pasta contém dados de clientes e deve ficar fora do Git.

Para ensaiar a recuperação, extraia o arquivo do banco e restaure a pasta que contém `toc.dat` com `pg_restore` do PostgreSQL 16 em um banco local vazio. Em uma instância local de teste, aponte `DATABASE_URL` para esse banco e `UPLOADS_DIR` para a cópia das fotos. Confira se consegue entrar no admin, se um pedido e seu pagamento aparecem, e se a foto do produto abre. Use a configuração local de teste para evitar envios ou cobranças reais. [Restauração de uma exportação do Render](https://render.com/docs/postgresql-backups#restoring-from-a-logical-backup)

### Privacidade e informacoes ao consumidor

- As paginas `/loja/privacidade` e `/loja/atendimento` mostram uso dos dados,
  contato, compra e devolucoes. O cadastro e o checkout apontam para elas.
  Confira o texto e o canal com os dados reais antes da publicacao.
- No cadastro, o cliente marca que leu as informacoes de privacidade e
  atendimento antes de criar a conta. Isso e ciencia da informacao exibida,
  nao autorizacao para marketing nem consentimento geral para usar os dados.
- Antes de abrir a loja, configure `LOJA_VENDEDOR_NOME_PUBLICO`,
  `LOJA_VENDEDOR_DOCUMENTO_PUBLICO` (CPF ou CNPJ) e
  `LOJA_VENDEDOR_ENDERECO_PUBLICO` na aba **Environment** do serviço no Render.
  Com os três campos preenchidos, o rodapé da loja mostra esses dados e o e-mail
  de `LOJA_CONTATO_EMAIL`. Use somente os dados aprovados para divulgação.
  Confira a identificação na prévia antes de abrir as vendas.
  [Decreto do comércio eletrônico](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm)
- Definir como receber e responder pedidos de acesso, correcao e eliminacao de
  dados, respeitando a guarda necessaria de pedidos e obrigacoes legais.
- Limitar acesso ao banco e aos backups, definir retencao e testar restauracao.
  O log da API registra o caminho sem parametros de consulta da URL.
- O cookie de sessao serve para manter o cliente autenticado. Se forem
  adicionados analiticos ou publicidade, revisar o uso de cookies e a base legal.

### Obrigatorio para colocar no ar

- Configurar `.env` de producao com `NODE_ENV=production`.
- Gerar um `AUTH_TOKEN_SECRET` forte com `npm run gerar:segredo`.
- Usar senha admin forte, diferente de `admin123`.
- Configurar `ADMIN_EMAIL` e `ADMIN_PASSWORD` fortes antes de usar `db:seed`.
- Configurar `DATABASE_URL` apontando para o PostgreSQL de producao.
- Configurar `APP_URL_PUBLICA` com HTTPS e o SMTP de recuperacao de senha.
- Testar receber o e-mail de recuperacao e entrar com a nova senha.
- Para entrega local, conferir o CEP de origem, o WhatsApp e as taxas por raio. Para transportadora, usar o ambiente e token de produção do Melhor Envio.
- Garantir que `UPLOADS_DIR` seja uma pasta persistente para fotos dos produtos.
- Configurar `PIX_CHAVE` e `PIX_RECEBEDOR` para o checkout Pix.
- Rodar `npm run verificar:deploy`.
- Rodar `npm run check` e `npm run build:deploy`.
- Aplicar migrations com `npm run db:deploy`.
- Na primeira instalacao, rodar `npm run db:seed` para criar o admin.
- Confirmar `/health` retornando banco `ok`.
- Testar login admin.
- Fazer um pedido completo pela loja publica.
- Conferir pedido no admin, pagamento e acompanhamento. Para retirada e entrega local, testar as duas etapas sem rastreio. Para transportadoras, conferir o código de rastreio.
- Testar uma solicitacao publica de produto.
- Publicar com HTTPS.
- Ter rotina de backup do banco e testar restauracao em um banco separado.

### Pode melhorar depois da primeira versao

- Integracao real de pagamento.
- Integracao automatica com WhatsApp.
- Rastreio automatico por transportadora.
- Storage externo para imagens, como S3 ou similar.
- Relatorios financeiros mais completos.
- Permissoes diferentes para mais de um usuario admin.
- Testes automatizados de ponta a ponta.
- Melhorias visuais finas no admin e na loja publica.

### Decisao pratica

Se todos os itens obrigatorios passarem, o sistema ja pode ir para uma primeira
versao controlada. Os itens da segunda lista melhoram o produto, mas nao precisam
bloquear o primeiro deploy.

## Scripts

```txt
npm run dev          inicia a API em modo desenvolvimento
npm run build        compila o TypeScript para a pasta dist
npm run build:deploy gera o Prisma Client, compila e verifica os arquivos do deploy
npm start            inicia a API compilada em dist/src/server.js
npm run check        valida o TypeScript sem gerar arquivos
npm run gerar:segredo gera um AUTH_TOKEN_SECRET forte
npm run verificar:build confere arquivos essenciais da versao compilada
npm run verificar:deploy verifica configuracoes antes de publicar
npm run db:up        sobe o PostgreSQL com Docker
npm run db:down      derruba o PostgreSQL
npm run db:migrate   aplica migrations do Prisma
npm run db:deploy    aplica migrations existentes em producao
npm run db:generate  gera o Prisma Client
npm run db:seed      cria o admin inicial e, em desenvolvimento, dados de demonstracao
npm run db:studio    abre o Prisma Studio
```

## Fluxo Principal

1. Cliente cria sua conta ou entra com e-mail e senha em `/loja/conta`.
   Novas senhas e senhas redefinidas exigem 8 a 128 caracteres, uma letra
   maiuscula, um numero e um simbolo. O login aceita senhas antigas sem exigir
   troca imediata.
2. Escolhe produtos e informa o endereco no carrinho.
3. Checkout cria o pedido na conta autenticada, sem receber `clienteId` do navegador.
4. Admin confirma o recebimento do Pix para registrar o pagamento e marcar o pedido como pago.
5. Cliente abre Minha conta > Meus pedidos para acompanhar pagamento e entrega.

## Roteiro de Teste Manual

Use este roteiro quando puxar o projeto em outro computador, quando fizer uma
alteracao importante ou antes de publicar:

1. Rodar `npm run check` para validar o TypeScript.
2. Rodar `npm run build` para confirmar que a versao compilada gera sem erro.
3. Rodar `npm run verificar:build` para conferir os arquivos compilados.
4. Rodar `npm run verificar:deploy` para revisar variaveis de ambiente.
5. Subir o banco com `npm run db:up`.
6. Aplicar migrations com `npm run db:migrate` em desenvolvimento ou
   `npm run db:deploy` em producao.
7. Rodar `npm run db:generate` se o Prisma Client precisar ser atualizado.
8. Iniciar a API com `npm run dev`.
9. Abrir `http://localhost:3000/info` e confirmar as informacoes publicas.
10. Abrir `http://localhost:3000/health` e confirmar que o banco esta `ok`.
11. Entrar no admin em `http://localhost:3000/admin`.
12. Cadastrar ou editar um produto, incluindo imagem, preco, estoque e
    visibilidade na loja.
13. Abrir `http://localhost:3000/loja` e confirmar que o produto publicado
    aparece para o cliente.
14. Entrar na conta do cliente e fazer um pedido pelo carrinho, preenchendo CEP, numero,
    complemento e telefone.
15. No admin, conferir detalhes do pedido, endereco do pedido, endereco atual
    do cliente, itens, total e historico.
16. Confirmar recebimento do Pix no pedido de teste, depois salvar rastreio e marcar
    como enviado.
17. Abrir Minha conta > Meus pedidos e consultar o pedido; outra conta nao deve ter acesso.
18. Criar uma solicitacao publica de produto e conferir no admin se contato,
    descricao e link aparecem corretamente.

Esse teste e manual de proposito: ele imita o caminho real do cliente e do
admin. Quando tudo passa aqui, a chance de quebrar algo importante fica bem
menor.

## Rotas

### Autenticacao Admin

Fazer login como admin por um cliente de API:

```http
POST /auth/login
Content-Type: application/json
```

```json
{
  "email": "seu-email-admin",
  "senha": "sua-senha-forte"
}
```

A resposta retorna um `token`. Use esse token nas rotas administrativas:

```http
Authorization: Bearer SEU_TOKEN_AQUI
```

O painel usa `POST /auth/sessao` com `X-Loja-Admin: 1` e recebe um cookie
`HttpOnly`, `SameSite=Strict` e `Secure` em produção. A sessão dura oito horas.
O botão **Sair** chama `DELETE /auth/sessao` e encerra essa sessão no servidor.
Ao atualizar outra máquina, rode `npm run db:generate` e `npm run db:deploy`
antes de iniciar a API. Depois, entre novamente no painel com sua senha atual.

Depois de muitas tentativas incorretas, o login retorna `429` com
`tentarNovamenteEm`. O painel admin mostra esse horario para orientar a nova
tentativa.

Validar token/sessao atual:

Requer sessão do painel ou token admin.

```http
GET /auth/me
```

Retorna os dados basicos do admin logado quando o token ainda e valido.

O admin e o cliente usam acessos separados. O cliente entra em `/loja/conta`
para comprar e acompanhar pedidos. O catalogo continua sem login; solicitar produto tambem exige conta.
O checkout pede os dados de entrega e preenche os dados salvos da conta autenticada.

Alterar senha do admin:

Requer sessão do painel ou token admin. A nova senha deve ter pelo menos 10 caracteres.
Depois da troca, entre com a nova senha em todos os navegadores. A API invalida
as sessões anteriores assim que a senha é atualizada.

```http
PATCH /auth/senha
Content-Type: application/json
```

```json
{
  "senhaAtual": "senha-atual",
  "novaSenha": "nova-senha-forte",
  "confirmacaoSenha": "nova-senha-forte"
}
```

### Produtos

Listar produtos:

```http
GET /produtos
```

Sem sessão de admin, a lista e a consulta por ID retornam apenas produtos
publicados. Com sessão de admin, também é possível consultar os produtos internos.

Filtros opcionais:

```http
GET /produtos?nome=kitkat
GET /produtos?estoqueBaixo=true
GET /produtos?pagina=1&limite=10
```

Buscar produto por ID:

```http
GET /produtos/1
```

Criar produto:

Requer token admin.

Pelo painel admin, a foto do produto e enviada por upload do computador. A API
salva a imagem dentro de `UPLOADS_DIR/produtos` e o produto passa a usar uma
URL local, como `/uploads/produtos/produto-1.png`.

```http
POST /produtos
Content-Type: application/json
```

```json
{
  "nome": "Ramune",
  "preco": 19.9,
  "estoque": 20
}
```

Atualizar produto:

Requer token admin.

```http
PATCH /produtos/1
Content-Type: application/json
```

```json
{
  "nome": "Ramune Melon",
  "preco": 27.9,
  "estoque": 12
}
```

Enviar foto de um produto existente:

Requer token admin.

```http
POST /produtos/1/imagem
Content-Type: application/json
```

```json
{
  "imagem": "data:image/png;base64,..."
}
```

Formatos aceitos:

```txt
JPG, PNG, WEBP ate 3MB
```

A API tambem confere a assinatura interna do arquivo para rejeitar conteudo que
nao seja realmente JPG, PNG ou WEBP.

Remover foto de um produto:

Requer token admin.

```http
DELETE /produtos/1/imagem
```

O produto continua cadastrado, mas volta a ficar sem imagem.

Remover produto:

Requer token admin.

```http
DELETE /produtos/1
```

Se o produto ja estiver vinculado a pedidos, a API retorna `409` e bloqueia a
exclusao para preservar o historico. Nesse caso, edite o produto e desmarque
`Publicado na loja`.

### Clientes

Listar clientes:

Requer token admin.

```http
GET /clientes
```

Filtros opcionais:

```http
GET /clientes?nome=ana
GET /clientes?telefone=99999
GET /clientes?pagina=1&limite=10
```

Buscar cliente por ID:

Requer token admin.

```http
GET /clientes/1
```

Criar cliente:

Requer token admin. A loja publica usa o fluxo separado descrito abaixo.

```http
POST /clientes
Content-Type: application/json
```

```json
{
  "nome": "Maria Silva",
  "telefone": "(11) 98888-7777",
  "email": "maria@exemplo.com",
  "cep": "01001-000",
  "endereco": "Rua Tokyo",
  "numero": "100",
  "complemento": "Apto 12",
  "bairro": "Liberdade",
  "cidade": "Sao Paulo",
  "estado": "SP",
  "referencia": "Proximo ao mercado"
}
```

Se o CPF informado ja existir, esta rota administrativa reaproveita o cadastro,
atualiza seus dados e retorna `200`. Um CPF novo cria um cliente e retorna `201`.
Sem CPF, cria um novo registro, desde que o telefone ainda nao pertença a outro cliente.
O telefone com DDD deve ser exclusivo entre cadastros, inclusive quando digitado com pontuacao ou +55.
Cadastros antigos duplicados precisam de revisao manual; o sistema nao os mescla automaticamente.
Para completar um cliente antigo sem CPF, selecione o cadastro e use PATCH /clientes/:id. A resposta de cadastro tambem traz `criadoAgora`, que sera `true` quando
criou um cliente novo e `false` quando reaproveitou um cliente existente.

Atualizar cliente:

Requer token admin.

```http
PATCH /clientes/1
Content-Type: application/json
```

```json
{
  "telefone": "(11) 97777-6666",
  "cep": "01002-000",
  "endereco": "Rua Osaka",
  "numero": "200",
  "complemento": "Casa 2",
  "bairro": "Centro",
  "cidade": "Sao Paulo",
  "estado": "SP",
  "referencia": "Portao azul"
}
```

Remover cliente:

Requer token admin.

```http
DELETE /clientes/1
```

Se o cliente ja tiver pedidos ou solicitacoes vinculadas, a API retorna `409` e
bloqueia a exclusao para preservar o historico.

### Pedidos

Listar pedidos:

Requer token admin.

```http
GET /pedidos
```

Filtrar por status:

```http
GET /pedidos?status=pendente
```

Status de pedido:

```txt
pendente, pago, enviado, cancelado
```

Buscar pedido por ID:

Requer token admin.

```http
GET /pedidos/1
```

Listar pedidos de um cliente:

Requer token admin.

```http
GET /pedidos/cliente/1
```

Criar pedido:

Requer token admin. A loja publica usa o fluxo separado descrito abaixo.

```http
POST /pedidos
Content-Type: application/json
```

```json
{
  "clienteId": 1,
  "observacao": "Entregar no periodo da tarde",
  "freteToken": "token retornado por POST /fretes/cotacao",
  "itens": [
    {
      "produtoId": 1,
      "quantidade": 2
    }
  ]
}
```

Atualizar status do pedido:

Requer token admin.

```http
PATCH /pedidos/1/status
Content-Type: application/json
```

```json
{
  "status": "enviado"
}
```

Acompanhar pedido:

```http
GET /pedidos/1/acompanhamento
```

Tambem existe a tela publica:

```txt
http://localhost:3000/loja/acompanhamento?pedido=1
```

A tela preenche o numero quando ele vem na URL. A API exige a sessao do cliente
e so retorna o pedido se pertencer a essa conta. Telefone nao autoriza acesso.

### Pagamentos

Listar pagamentos:

Requer token admin.

```http
GET /pagamentos
```

Buscar pagamento por ID:

Requer token admin.

```http
GET /pagamentos/1
```

Listar pagamentos de um pedido:

Requer token admin.

```http
GET /pagamentos/pedido/1
```

Confirmar manualmente o recebimento do Pix (requer token admin):

```http
POST /pagamentos
Authorization: Bearer SEU_TOKEN_ADMIN
Content-Type: application/json
```

```json
{
  "pedidoId": 1,
  "metodo": "pix",
  "pixEndToEndId": "E00000000202611291000abcde123456"
}
```

O checkout oferece somente Pix. Finalizar a compra cria um pedido pendente,
sem registrar pagamento. O acompanhamento mostra que esta aguardando pagamento.

Apos conferir o recebimento do valor total na conta bancaria, o admin usa
Confirmar recebimento do Pix e copia o ID da transacao (EndToEndId) dos detalhes
do Pix recebido no banco. O ID tem 32 caracteres e fica visivel nos detalhes do
pedido no admin. A acao registra o pagamento e marca o pedido como pago. O banco
de dados bloqueia o reuso do mesmo ID em outro pedido (HTTP 409). Pagamentos
antigos continuam consultaveis, mesmo sem ID. O exemplo acima e ficticio.
O historico identifica a confirmacao manual. A conferencia do credito e do valor
continua no extrato bancario.

POST /pagamentos exige token admin valido (401 sem autenticacao) e aceita somente
`pix` (400 para outros metodos). Registros antigos de cartao e boleto continuam
disponiveis para consulta e nos filtros do admin.

Para registrar uma devolução integral de Pix manual, abra a aba **Pagamento** nos detalhes
do pedido cancelado. Essa opção também aparece em pedidos enviados com uma
solicitação de devolução do cliente. Use a função de devolução na transação
original do banco e registre no pedido depois que o banco confirmar. Informe o
ID do Pix original, o ID da devolução (RtrId) e o valor integral devolvido.

Se o Pix chegou após o cancelamento, use a mesma seção e informe o valor que
entrou e foi devolvido por inteiro, mesmo que seja diferente do total do pedido.
O registro aparece como **Pix devolvido** no admin e no acompanhamento. O cliente
recebe o aviso por e-mail. Em pedidos já enviados, o registro preserva o rastreio.
Ajuste o estoque manualmente depois de conferir a mercadoria devolvida. O painel
registra uma devolução integral por pedido. As devoluções parciais seguem no
atendimento.

Configure no seu `.env` local a chave que voce ja cadastrou no banco e o nome
exato do recebedor. Preencha as duas variaveis:

```env
PIX_CHAVE=""
PIX_RECEBEDOR=""
```

Reinicie a API depois de alterar o `.env`. Nao sobrescreva o arquivo existente
com o `.env.example`. Em outro computador, configure esses dados novamente.
A chave e o nome sao exibidos aos clientes; nao coloque senhas ou tokens nesses campos.

A tela de pedido criado e o acompanhamento mostram chave, recebedor, valor e
botao Copiar chave Pix apenas enquanto o pedido esta pendente. Sem os dois dados
configurados, mostram uma orientacao para contatar a loja. O acompanhamento
exige login e verifica se o pedido pertence a conta.

O cliente usa Pix por chave no aplicativo do banco e informa o valor exibido.
Nao e um codigo Pix Copia e Cola nem um QR Code. Copiar a chave nao confirma o
pagamento. Se ja pagou, deve aguardar a conferencia manual sem pagar novamente.
A tela usa a configuracao atual da loja, inclusive para pedidos pendentes antigos.

Teste manual desta etapa (use pedidos de teste, sem transferencia real):

1. Finalize um pedido na loja e confira que aparece Aguardando pagamento.
2. No admin, confira o pedido pendente e sem registro de pagamento.
3. Clique em Confirmar recebimento do Pix e cancele a confirmacao: deve continuar pendente.
4. Confirme no pedido de teste com um ID Pix ficticio valido, como o do exemplo. Deve ficar pago, com um pagamento Pix e historico de confirmacao manual. Tente repetir o ID em outro pedido do mesmo valor e confirme que ele permanece pendente.
5. Atualize o acompanhamento publico e confira o pagamento aprovado.
6. Confira que o botao de confirmar recebimento desaparece depois de pago.
7. Com os dados Pix configurados, confira o valor, o recebedor e a copia da chave nas duas telas publicas.
8. Depois de pago ou cancelado, atualize o acompanhamento e confira que o quadro Pix desaparece.
9. Com uma das variaveis Pix vazia, reinicie a API e confira a orientacao de contato.
10. Em Pedidos > Ver detalhes, confirme o Pix pela secao Pagamentos e confira que o modal atualiza para pago.
11. Salve um rastreio duas vezes com os mesmos dados e confira que o historico nao duplica a etapa.
12. Confira os botoes de WhatsApp do pedido para dados Pix, pagamento aprovado, rastreio e status atual.

### Contas de clientes e checkout

A loja usa e-mail e senha em /loja/conta. O catalogo continua aberto, mas finalizar
compras, solicitar produtos e consultar pedidos exige login. O endereco e preenchido no checkout.
Compras repetidas da mesma conta atualizam o mesmo Cliente; cada pedido guarda
sua propria copia de nome, telefone e endereco, preservando os pedidos anteriores.
Se frete ou estoque falhar, a transacao tambem desfaz a atualizacao do cadastro.

Novas contas pedem nome completo, CPF, telefone com DDD, e-mail e senha entre 10 e 128 caracteres.
E-mail e normalizado para minusculas. Telefone ignora formatacao e prefixo +55.
O CPF e unico no banco; se ja estiver cadastrado, orienta entrar ou falar com o
atendimento. O e-mail e exclusivo entre contas de login. Telefone pode ser
compartilhado. E-mail/telefone de contatos antigos sem conta nao bloqueiam o novo
cadastro, mas tambem nao vinculam ou liberam os pedidos anteriores.
O cadastro ainda nao verifica o e-mail: o cliente deve informar um endereco que controla.

**Esqueceu a senha:**
1. O cliente clica em Esqueci minha senha e informa o e-mail de login.
2. A loja envia automaticamente um link por e-mail, quando SMTP estiver configurado.
3. O link vale por 30 minutos, funciona uma vez e permite escolher outra senha.
4. A troca encerra as sessoes antigas; o cliente entra com a nova senha.
O pedido de recuperacao nunca altera a senha sozinho. A resposta e igual para
enderecos existentes e desconhecidos. CPF/telefone nao autorizam troca de senha.
O admin nao gera links nem aprova contas. As rotas antigas de ativacao e liberacao
manual foram removidas. Clientes de teste sem senha nao sao ativados nem excluidos.

Registros duplicados antigos e seus pedidos sao preservados: nao ha mesclagem
nem exclusao automatica. Uma conta acessa somente os pedidos do seu clienteId.
Editar o e-mail de contato do cliente no admin nao altera o e-mail de login de
uma conta ja criada. Nesta versao nao ha tela para alterar o e-mail de login.

Rotas de conta:
- POST /conta/registrar recebe nome completo, CPF, telefone, e-mail, senha,
  `ciencia: "sim"` e `versaoAvisos` da resposta de `GET /configuracao-publica`.
  O servidor grava a versão e a data da confirmação junto da nova conta. Os
  cadastros feitos antes desta migration ficam com esses campos vazios.
- POST /conta/entrar: email, senha.
- GET /conta/recuperacao-disponivel: indica apenas se o envio esta configurado.
- POST /conta/recuperar-senha: email; resposta 202 sem revelar a conta ou o token.
- POST /conta/redefinir-senha: token, senha; nao faz login automatico.
- POST /conta/sair: encerra a sessao atual.
- GET /conta/me: dados apenas da conta conectada.
- GET /conta/pedidos?pagina=1: pedidos da conta, 20 por pagina.

POST /checkout exige sessao de cliente e recebe cliente (campos de entrega),
itens, observacao opcional e freteToken da cotacao. Nao aceita clienteId,
identificador dentro de cliente, frete manual ou privilegios de admin.
O e-mail usado no cadastro atualizado vem da conta autenticada.
POST /clientes, /pedidos e /solicitacoes com clienteId sao exclusivos do admin.
POST /solicitacoes/publica exige sessao de cliente e X-Loja-Cliente: 1; associa
a solicitacao ao cliente da sessao, sem aceitar nome, telefone ou clienteId no corpo.

A sessao de cliente fica em cookie HttpOnly, SameSite=Lax, com validade de sete
dias e Secure em producao (requer HTTPS). Somente hashes das sessoes e dos links
ficam no banco. Senhas usam o mesmo scrypt ja usado no admin.
POSTs de conta e checkout exigem JSON e o header X-Loja-Cliente: 1, enviado pelos
scripts da loja, e rejeitam origens externas. Nao habilitar CORS indiscriminadamente.
Login tem limite de tentativas por IP/e-mail, usando os limites ADMIN_LOGIN_*
ja existentes; as rotas tambem usam o limite geral de escrita publica por IP.

Para atualizar outra maquina, preserve o .env e execute npm install,
npm run db:deploy, npm run db:generate e npm run dev.
A migration 20261010210000_conta_cliente adiciona ContaCliente e SessaoCliente,
sem alterar clientes, pedidos, estoque ou credenciais do admin.

Teste manual:
1. Crie uma conta pela loja, com CPF e e-mail de teste validos.
2. Entre e confira que Meus pedidos mostra somente os pedidos dessa conta.
3. Compre duas vezes, mudando o endereco na segunda compra.
4. No admin, confira que ambas usam o mesmo cliente e que o primeiro pedido manteve o endereco.
5. Saia e entre novamente; confira que os pedidos continuam disponiveis.
6. Mesmo CPF, telefone ou e-mail de login deve impedir outra conta.
7. Em outra conta, tente consultar o numero do primeiro pedido: nao deve retornar seus dados.
8. Confira Pix, frete e estoque como no fluxo anterior.

### Recebimentos por periodo no admin

Em Pagamentos, use Recebido de / Ate ou os atalhos Hoje e Este mes. Limpar
restaura a consulta de todos os periodos. Busca, metodo e status continuam
combinando com o periodo escolhido. As datas incluem o dia inteiro no fuso
America/Sao_Paulo e usam a data de registro do pagamento, nao a data do pedido.
Os registros mais recentes aparecem primeiro.

Os cards mostram total recebido, quantidade de pagamentos aprovados e valor
medio dentro dos filtros. Incluem frete e pagamentos preservados de pedidos
cancelados. Nao descontam custos ou devolucoes: este resumo nao representa lucro.
A consulta reaproveita a rota admin GET /pagamentos, sem nova integracao.

Teste manual: consulte Hoje, Este mes, um intervalo sem registros e um periodo
com data inicial maior que a final. Combine com Pix e busca por pedido; confira
se tabela e totais correspondem. Limpar deve trazer todos os registros novamente.
Teste automatizado: node --test tests/admin-pagamentos.test.mjs.

### Solicitacoes de Produto

Listar solicitacoes:

Requer token admin.

```http
GET /solicitacoes
```

Filtrar por status:

```http
GET /solicitacoes?status=recebida
```

Status de solicitacao:

```txt
recebida, em_analise, cotada, aprovada, recusada, cancelada
```

Buscar solicitacao por ID:

Requer token admin.

```http
GET /solicitacoes/1
```

Listar solicitacoes de um cliente:

Requer token admin.

```http
GET /solicitacoes/cliente/1
```

Criar solicitacao:

Requer token admin. A loja publica usa o fluxo separado descrito abaixo.

```http
POST /solicitacoes
Content-Type: application/json
```

```json
{
  "clienteId": 1,
  "nomeProduto": "Action figure Naruto",
  "descricao": "Produto importado do Japao",
  "linkReferencia": "https://exemplo.com/produto"
}
```

Atualizar status da solicitacao:

Requer token admin.

```http
PATCH /solicitacoes/1/status
Content-Type: application/json
```

```json
{
  "status": "em_analise"
}
```

### Dashboard

Resumo do sistema:

Requer token admin.

```http
GET /dashboard/resumo
```

No painel, o dashboard mostra as tarefas do atendimento: pagamentos pendentes,
pedidos sem rastreio, pedidos prontos para envio e solicitacoes abertas. Cada
cartao abre a lista correspondente. A fila destaca primeiro pagamentos
pendentes para revisao (Pix manual apos 2 horas e Mercado Pago apos 24 horas), depois rastreio, envio e pendencias recentes. Tambem ha
uma lista de produtos com estoque baixo. Os totais vem do backend.

## WhatsApp

Ainda nao existe bot integrado nem envio automatico de mensagens. O admin usa
links do WhatsApp e mensagens prontas para agilizar o atendimento manual.

Em Solicitacoes, o admin pode enviar ou copiar mensagens de recebimento e
cotacao. Em Pedidos > Ver detalhes, a secao WhatsApp mostra acoes conforme a
etapa do pedido:

- dados Pix, enquanto o pedido esta pendente e as variaveis Pix estao configuradas;
- pagamento aprovado, depois da confirmacao manual do Pix;
- rastreio, quando transportadora e codigo ja foram salvos;
- status atual do pedido.

Cada mensagem pode ser aberta no WhatsApp ou copiada. O sistema nao envia
mensagens sozinho; o admin ainda precisa conferir e enviar pelo WhatsApp.

A ideia futura e criar uma camada de bot que usa esta API.

Exemplo de fluxo futuro:

1. Cliente manda "ver produtos".
2. Bot chama `GET /produtos`.
3. Cliente escolhe itens.
4. Bot coleta os dados de entrega e cota o frete em `POST /fretes/cotacao`.
5. Bot encaminha o cliente ao checkout da loja para entrar e finalizar a compra.
6. Bot envia o link de acompanhamento; o cliente consulta o pedido na propria conta.
A autenticacao de um bot que opere em nome do cliente ainda precisa ser projetada.

## Admin

A tela de login e para admin, nao para o cliente comum.

Primeira versao da tela admin:

```txt
http://localhost:3000/admin
```

O admin podera:

- cadastrar e editar produtos;
- ver clientes;
- ver pedidos;
- atualizar status de pedidos;
- ver pagamentos;
- ver dashboard;
- gerenciar solicitacoes;
- atualizar status de solicitacoes.

O cliente usa Minha conta para comprar pelo site. Pedidos combinados pelo
WhatsApp podem ser cadastrados pelo admin no cliente correspondente.

## Rastreio de envio

No admin, abra Pedidos > Ver detalhes e informe transportadora e codigo de
rastreio. Os campos podem ser cadastrados ou corrigidos em pedidos pagos ou
enviados. Salvar o rastreio nao muda o status; apos a postagem, use Marcar como
enviado, que aparece no proprio modal quando o pedido esta pago e ja tem
rastreio salvo. O cliente vera os dados na pagina de acompanhamento depois de
entrar na conta vinculada ao pedido. Para Correios, o sistema mostra um botao para
abrir o rastreamento no site da transportadora. Ainda nao ha sincronizacao de
eventos de entrega.

Salvar o mesmo rastreio novamente nao cria uma nova etapa duplicada no historico.

A rota administrativa e PATCH /pedidos/:id/rastreio, com os campos
transportadora e codigoRastreio (textos de 1 a 100 caracteres).

Ao trazer esta alteracao para outra maquina, preserve o .env local e, com o
banco iniciado, aplique as migrations existentes e gere o cliente Prisma antes
de iniciar a API:

~~~powershell
npx.cmd --yes prisma@7.10.0 migrate deploy
npm.cmd run db:generate
npm.cmd run dev
~~~

## Solicitacao publica de produtos

A pagina /loja/solicitacao exige login e pede apenas produto, descricao e link
opcional. Nao exige compra anterior nem endereco. O nome e telefone sao lidos
no servidor, a partir da conta conectada. A solicitacao nasce com status recebida
e clienteId preenchido, sem criar outro cadastro, pedido ou pagamento.
Solicitacoes antigas permanecem inalteradas. Se faltar endereco quando o admin
preparar o pedido, o fluxo existente pede completar o cadastro.

No admin, a aba Solicitacoes mostra o contato, o ciclo da solicitacao e a
proxima acao. O ciclo usa OK/Falta para Cotacao, Cliente, Produto e Pedido.
Quando uma solicitacao ja tem cotacao, cliente e produto, o botao Preparar
pedido aparece diretamente na linha. Use Ver descricao para consultar detalhes,
link, observacao interna e acoes extras. O contato com o visitante e feito
manualmente.
A rota da loja e POST /solicitacoes/publica, agora autenticada; a listagem continua exclusiva do admin.

Ao atualizar outra maquina, aplique as migrations e gere o Prisma Client antes
de iniciar o servidor, conforme os comandos da secao anterior.

### Filtros e paginacao de pedidos

GET /pedidos e GET /pedidos/cliente/:clienteId aceitam status, ciclo,
busca, precisaAcao=true|false, acao=pix|rastreio|envio, pagina e limite (ate 50).
Todos os filtros sao combinados antes de paginar. A busca parcial existente
por cliente, telefone, produto e numero continua disponivel.

O filtro ciclo aceita ativos, finalizados ou todos. Ativos mostra pendente e
pago; finalizados mostra enviado e cancelado. Se um status especifico for
informado, ele tem prioridade sobre o ciclo.

A resposta inclui dados, pagina, limite, total, totalPaginas e resumo dos
resultados filtrados (valor total, status e acoes). O resumo nao se limita
a pagina visivel. Sem resultados, dados fica vazio e totalPaginas e zero.
Filtros de acao ordenam por pagamento pendente, rastreio e envio, depois pelos pedidos mais
recentes, com desempate por ID. Combinacoes sem correspondencia retornam vazio.

O admin permite navegar por Anterior/Proxima e escolher 10, 20 ou 50 pedidos.
Mudar filtros volta para a primeira pagina; atualizar um pedido preserva a
pagina e recua se a ultima pagina ficar vazia. Respostas antigas de buscas
sobrepostas nao substituem a consulta atual. Os atalhos do Dashboard e o
filtro por cliente usam a mesma listagem.

Na criacao manual de pedidos pelo admin, pedidos nacionais podem usar uma
cotacao automatica ou um frete combinado manual. O frete manual e exclusivo
do admin, entra no total do pedido e no Pix, e nao altera a regra de estoque.
No checkout publico, o cliente continua usando a cotacao automatica.

A busca continua sendo feita em memoria no backend para preservar a
normalizacao atual de acentos e telefones. A consulta ao banco ja restringe
status e cliente; a paginacao em SQL pode ser uma evolucao para grandes volumes.

Teste manual: altere o tamanho da pagina, navegue, combine busca com cada
tipo de acao, teste os atalhos do Dashboard e os pedidos de um cliente.
Confirme Pix ou salve rastreio com filtro ativo e confira que a lista e o
resumo se atualizam. Nenhuma migration e necessaria para esta alteracao.

Regressao automatizada: `npm run test:pedidos`. Usa 96 pedidos ficticios e
substitui as leituras do Prisma em memoria, sem gravar no banco. Cobre filtros
alem da primeira pagina, totais, cliente, busca, entradas invalidas, pagina
esvaziada, erro de rede e respostas fora de ordem.

### Consistencia de pedidos, pagamentos e estoque

- Somente POST /pagamentos, autenticado como admin, pode confirmar Pix e mudar
  o pedido para pago. PATCH /pedidos/:id/status rejeita o destino pago.
- Nao e permitido voltar para pendente. Repetir cancelamento ou envio retorna
  o estado atual, sem repetir estoque nem historico.
- Enviar exige pedido pago, pagamento aprovado registrado e rastreio completo.
- Cancelar e permitido antes do envio (pendente ou pago). Devolve o estoque
  uma unica vez. Um pagamento ja registrado permanece no historico; o estorno
  deve ser tratado manualmente. Este fluxo nao registra nem executa estornos.
- Pedido enviado nao pode voltar de etapa ou ser cancelado pelo fluxo simples.
  Devolucoes apos envio precisarao de um fluxo proprio.
- Confirmacao de Pix, status e rastreio bloqueiam a linha do pedido durante
  a transacao. Uma segunda operacao espera e verifica o estado atualizado.
- Criacao de pedidos bloqueia os produtos por ID antes de conferir o estoque;
  duas compras nao podem consumir a mesma ultima unidade. Todas as alteracoes
  de cada operacao sao confirmadas juntas ou desfeitas em caso de erro.

Nenhuma migration e necessaria. Registros antigos inconsistentes nao sao
alterados automaticamente; enviar um pedido pago sem pagamento registrado
retorna uma orientacao de erro para que o caso seja conferido.

Teste de concorrencia: `npm run test:consistencia`. Requer PostgreSQL local
ativo e usuario com permissao de criar bancos. Cria um banco de nome aleatorio,
aplica as migrations existentes, testa operacoes simultaneas e rollback, e
remove exclusivamente esse banco ao terminar. Nao utiliza dados da loja.

## Entrega local e retirada

Configure `FRETE_MODO=local` e `LOJA_WHATSAPP` com DDD e sem +55 no ambiente desejado.
No Render, defina ambos em Environment no serviço web e confira o CEP de origem antes de fazer o deploy.
O arquivo .env do computador só vale localmente. Sem FRETE_MODO, o servidor usa Melhor Envio
e a vitrine mostra “Entrega indisponível” para produtos nacionais sem medidas.
A loja usa o CEP de origem configurado em `FRETE_CEP_ORIGEM`. Para fixar o ponto exato sem consultar o CEP da loja,
preencha `FRETE_ORIGEM_COORDENADAS` com latitude e longitude separadas por vírgula, usando ponto decimal.
A loja consulta primeiro o índice local de Guarulhos, gerado a partir do [CNEFE 2022 do IBGE](https://ftp.ibge.gov.br/Cadastro_Nacional_de_Enderecos_para_Fins_Estatisticos/Censo_Demografico_2022/Arquivos_CNEFE/CSV/Municipio/35_SP/3518800_GUARULHOS.zip). Para cada CEP de oito dígitos com prefixo 070, 071 ou 072, foram considerados pontos distintos dentro dos limites de latitude (-23,6 a -23,2) e longitude (-46,7 a -46,2). O índice guarda a mediana de cada eixo com cinco casas decimais para CEPs com pelo menos cinco pontos e 90% deles a menos de 2,5 km da mediana. É uma estimativa, especialmente em ruas longas.

Para CEPs ausentes do índice, a AwesomeAPI fornece a localização aproximada. Sem logradouro ou se CEPs distintos de origem e destino retornarem o mesmo ponto, a loja oferece retirada ou consulta por WhatsApp. O cálculo usa distância em linha reta, sem arredondar antes de definir a taxa.

- Até 2 km, R$ 10. Acima de 2 até 5 km, R$ 20. Acima de 5 até 10 km, R$ 30.
- Acima de 10 km ou sem localização, o cliente consulta a loja pelo WhatsApp antes de fechar a entrega.
  Após combinar o valor, o admin pode criar um pedido com frete manual. O link não cria pedido nem reserva estoque.
- A retirada gratuita fica disponível para qualquer CEP válido. O checkout mantém o formulário de endereço.
  O cliente combina o horário pelo WhatsApp. Depois do pagamento, o admin marca o pedido pronto para retirada
  ou a saída para entrega. Essas modalidades usam a etapa interna de envio sem código de rastreio.
- O modo local dispensa peso e dimensões. Para voltar às cotações de transportadora, configure
  `FRETE_MODO=melhor_envio`, confira as credenciais e preencha as medidas dos produtos.

## Frete automatico Brasil -> Brasil

Esta etapa consulta Correios PAC e SEDEX pelo Melhor Envio, a partir do seu
estoque no Brasil. Nao compra etiquetas nem agenda postagem. Pix continua
manual: o pedido nasce pendente e o admin confirma o recebimento.

### Atualizar este computador ou outra maquina

Com o Docker iniciado:

```powershell
npm install
npm run db:up
npm run db:deploy
npm run db:generate
npm run check
npm run dev
```

A migration adiciona peso/medidas aos produtos e dados de frete aos pedidos.
Pedidos antigos mantem o total original, com frete zero e sem servico definido;
nao representam uma cotacao nova. Nao recrie o banco.

No .env local, preencha (o arquivo nao vai para o Git):

```dotenv
FRETE_CEP_ORIGEM="CEP de postagem no Brasil, com 8 digitos"
MELHOR_ENVIO_AMBIENTE="sandbox"
MELHOR_ENVIO_TOKEN="token privado da sua conta sandbox"
MELHOR_ENVIO_CONTATO="seu email de contato"
```

Crie a conta de testes no [sandbox do Melhor Envio](https://sandbox.melhorenvio.com.br/).
As contas e credenciais de sandbox e producao sao separadas. Gere o token no
painel em Integracoes > Permissoes de Acesso. Guarde-o somente no servidor.
Reinicie o backend depois de mudar o .env. Nunca envie o token pelo chat ou Git.

No admin, informe o peso de uma unidade com a embalagem de envio em gramas
inteiras e as dimensões externas em centímetros inteiros. Por exemplo, para
0,250 kg digite 250. O admin converte o peso para kg ao enviar à API.
Produtos sem peso ou dimensões podem ser salvos, mas o frete só pode ser
cotado após preencher os quatro campos.

### Fluxo e teste manual

1. Adicione produtos ao carrinho e preencha o endereco de entrega.
2. Na etapa Entrega, confira o endereço, clique em Calcular frete e escolha um serviço. Confira o total antes de avançar para Pagamento.
3. Confira subtotal dos produtos, frete e total antes de finalizar.
4. O pedido fica pendente; o valor do Pix inclui o frete.
5. Confira o mesmo resumo nos detalhes do admin e no acompanhamento publico.
6. Alterar CEP ou quantidade exige uma nova cotacao. Sem cotacao, ou com
   cotacao vencida, o pedido nao e criado. Teste tambem um produto sem medidas.
7. No admin, criar pedido tambem exige calcular e selecionar o frete.

Cotacoes expiram em 15 minutos. O backend assina a opcao e confere produtos,
quantidades, precos, medidas e CEP ao criar o pedido. O navegador nao decide
quanto cobrar. Falhas na integracao nao viram frete gratis. O prazo mostrado
corresponde ao transporte em dias uteis apos a postagem.

No sandbox as opcoes e os pedidos mostram SIMULACAO. Nao faca pagamentos reais
nesses testes. Em producao, configure NODE_ENV=production,
MELHOR_ENVIO_AMBIENTE=production e credenciais de producao, alem das demais
variaveis obrigatorias. O backend rejeita frete sandbox em producao.
Execute npm run verificar:deploy antes de publicar. A validacao local nao
comprova a autenticacao com o provedor: teste sua conta e CEPs reais antes de abrir a loja.

### API de cotacao

```http
POST /fretes/cotacao
Content-Type: application/json
```

```json
{
  "cep": "01001000",
  "itens": [{ "produtoId": 1, "quantidade": 2 }]
}
```

Resposta: subtotalProdutos e opcoes com valor, servico, transportadora,
prazoDias, ambiente, expiraEm e token. Envie o token escolhido como freteToken
em POST /checkout junto dos mesmos itens e dos dados de entrega com o mesmo CEP.
O admin continua usando POST /pedidos com clienteId e autenticacao.
Para cotar produtos internos, envie Authorization: Bearer com token admin.

Testes: npm run test:checkout verifica a logica do navegador com DOM e API
simulados; npm run test:consistencia verifica migracao, cotacoes e pedidos em
PostgreSQL temporario, com a API do provedor simulada. Nenhum deles compra
etiquetas ou valida sua conta real. A revisao visual no navegador e manual.

Documentacao consultada: [calculo por produtos](https://docs.melhorenvio.com.br/reference/calculo-de-fretes-por-produtos)
e [ambiente sandbox](https://docs.melhorenvio.com.br/docs/sandbox).
O calculo usa custom_price e custom_delivery_time retornados pelo provedor.

### Como comprar a etiqueta e postar nos Correios

A loja consulta o Melhor Envio e salva o frete escolhido no pedido. O cliente
paga os produtos e o frete no mesmo Pix para a loja. Você cria e paga a etiqueta
separadamente no painel do Melhor Envio. Ela aparece em **Meus Envios** depois que
você cria o envio por lá.

1. **Confira o pedido no admin.** Confirme o recebimento do Pix e abra os
   detalhes do pedido para consultar o endereço, a entrega escolhida (PAC ou
   SEDEX) e o valor do frete cobrado do cliente.
2. **Embale e meça o pacote.** Use o peso total da caixa pronta e meça a altura,
   a largura e o comprimento por fora. Para pedidos com vários itens, confira
   as medidas da caixa final com todos os produtos dentro.
3. **Compre a etiqueta.** Na **Calculadora de Fretes** do Melhor Envio, informe
   os CEPs de origem e destino, o peso, as medidas e o valor dos produtos para
   o seguro. Selecione o serviço escolhido no pedido, confira o endereço e o
   preço e pague a etiqueta. [Como gerar um envio](https://centraldeajuda.melhorenvio.com.br/hc/pt-br/articles/31220440109844-Qual-o-passo-a-passo-para-gerar-um-envio)
4. **Imprima e cole.** Assim que o pagamento for confirmado, abra **Meus Envios →
   Envios Liberados**. Imprima a etiqueta e cole em uma face plana da caixa.
   Deixe o código de barras visível, sem fita por cima dele. [Como imprimir a etiqueta](https://centraldeajuda.melhorenvio.com.br/hc/pt-br/articles/31220440053652-Como-imprimir-uma-etiqueta-de-frete)
5. **Poste e registre o envio.** Leve a caixa etiquetada e o documento fiscal
   aplicável à agência. Guarde o comprovante de postagem. No admin, salve o
   código de rastreio antes de clicar em **Marcar como enviado**. [Orientações dos Correios](https://www.correios.com.br/enviar/encomendas/nacional)

O preço de balcão dos Correios pode ser diferente do preço do Melhor Envio.
Com a etiqueta já paga, a agência recebe o pacote sem cobrar o frete novamente.
Os Correios conferem o peso e as medidas na postagem. Se essa conferência levar
a uma faixa de preço maior, a diferença aparece no painel do Melhor Envio.
[Postagem e conferência de medidas](https://centraldeajuda.melhorenvio.com.br/hc/pt-br/articles/31220425804052-Como-realizar-a-postagem-pelos-Correios)

### Rastreio no admin apos a cotacao

Em Pedidos > Ver detalhes > Rastreio do envio, a transportadora vem preenchida
pela entrega escolhida. Se ja existir rastreio, prevalece a transportadora salva.
O servico escolhido (PAC/SEDEX), valor e indicacao de sandbox ficam visiveis
junto ao formulario. Pedidos antigos sem cotacao continuam com preenchimento manual.

Apos postar, informe o codigo, salve o rastreio e marque como enviado.
Alteracoes ainda nao salvas bloqueiam o botao de envio. A transportadora pode
ser corrigida, preservando o frete original cobrado do cliente.

Teste manual: abra um pedido pago com frete, confira o preenchimento, salve
um rastreio de teste e reabra. Altere o codigo sem salvar e confira que o envio
fica desabilitado; salve e confira a liberacao. Confira tambem um pedido antigo
sem cotacao e um pedido que ja tenha transportadora de envio cadastrada.

Teste automatizado do formulario, sem banco ou rede:
`node --test tests/admin-rastreio.test.mjs`.

### Produtos com medidas de envio pendentes

O admin mostra uma coluna com peso/dimensoes ou os campos que faltam.
Use o filtro "Sem medidas de envio" e o botao "Completar medidas" para abrir
uma edicao no primeiro campo pendente. O filtro combina com nome, publicacao
e estoque baixo, e e aplicado no backend antes da paginacao.
GET /produtos aceita medidasIncompletas=true e retorna medidasEnvioPendentes
em cada produto. false ou ausencia do filtro mantem todos os produtos.

Essa indicacao usa apenas o cadastro local, sem chamadas ao Melhor Envio.
"Medidas completas" nao garante cobertura da transportadora para todo CEP;
a disponibilidade continua sendo consultada no checkout. Nenhuma migration
ou nova dependencia e necessaria.

Teste manual: filtre os produtos sem medidas, complete um cadastro e salve.
Ele deve sair desse filtro; ao limpar, deve exibir "Medidas completas".
O cadastro ainda pode ser salvo incompleto para preparar produtos internos.

### Responsividade da loja e do admin

Formularios, seletores e textos longos se ajustam a telas pequenas. No admin,
o menu fica horizontal no celular; deslize para acessar as outras abas.
As tabelas mantem colunas legiveis e rolam dentro do proprio quadro (tambem
acessivel por teclado). Modais usam a altura disponivel com rolagem interna.
O carrinho lateral acompanha a altura da tela e bloqueia a rolagem do fundo.

Verificacao em Chrome isolado, com dados ficticios e gravacoes da API
bloqueadas: catalogo, carrinho lateral, quatro etapas do checkout,
acompanhamento, solicitacao, login, sete abas do admin e quatro modais.
Foram conferidas 160 combinacoes entre telas e tamanhos, de 320 a 1440 px,
incluindo pouca altura e celular deitado, sem transbordamento horizontal
nos elementos verificados fora das areas de rolagem intencional e sem
excecoes JavaScript. Capturas selecionadas foram revisadas visualmente.

Teste manual: atualize com Ctrl+F5, reduza a janela ou use o modo dispositivo
do navegador; confira filtros, rolagem de tabelas, abertura/fechamento dos
modais e campos de frete. Teste tambem no celular real, principalmente
com o teclado aberto. Nenhuma dependencia ou servico foi adicionado.

## Backup local do banco e das imagens

Com o Docker ligado, pare a API com Ctrl+C no terminal de npm run dev/start.
Evite cadastrar pedidos ou alterar imagens durante a copia. Depois rode:

```bash
npm run backup
```

O comando confere se DATABASE_URL aponta para a porta do PostgreSQL local deste
Docker Compose e cria uma nova pasta datada dentro de backups/, sem sobrescrever
backups anteriores. Usa pg_dump do proprio container, sem instalar PostgreSQL no PC.
A pasta contem banco.dump, uploads/ e manifesto.json com tamanhos e hashes SHA-256.
O dump inclui tabelas, dados, historico de migrations e administradores da loja.
O .env, o codigo e usuarios globais do PostgreSQL nao fazem parte do backup.
Se UPLOADS_DIR nao existir, isso sera informado e uploads/ ficara vazia.

O banco e exportado em formato custom do PostgreSQL, usado pelo pg_restore:
[documentacao do pg_dump](https://www.postgresql.org/docs/16/app-pgdump.html).
A copia de imagens e separada do dump; por isso mantenha a API parada ate terminar.
Depois, inicie a API novamente com npm run dev (ou npm start para o build).

Para conferir os arquivos depois de copiar para outro computador:

```bash
npm run backup:verificar -- "backups/NOME-DA-PASTA"
```

A verificacao funciona sem Docker e nao restaura nem altera o banco. Confere se
arquivos estao ausentes, extras ou diferentes do manifesto; nao substitui um teste
de restauracao. Copie a pasta inteira, incluindo manifesto.json e uploads/.
Guarde outra copia em um local privado fora deste computador. Backups contem dados
de clientes e hashes de senha dos administradores; nao publique nem envie ao Git.
backups/ e arquivos *.dump estao excluidos do Git e do contexto de build Docker.

Se falhar, o comando retorna erro e preserva a pasta com sufixo .incompleto para
inspecao. Essa pasta nao e um backup concluido. Corrija a causa e execute novamente.
Nenhum backup anterior ou dado da loja e apagado automaticamente.

Para recuperar em outra maquina, o destino deve ser um banco vazio: use pg_restore
com --no-owner --no-acl --exit-on-error --single-transaction e copie uploads/ para
UPLOADS_DIR. Preserve o .env local e ajuste DATABASE_URL para o banco restaurado.
Nao restaure por cima de um banco em uso; prepare a restauracao antes de trocar a
conexao. O login sera o do admin salvo no backup. Em seguida aplique migrations
pendentes com npm run db:deploy. O comando de backup nao executa restauracoes.

Teste automatizado da integridade: node --test tests/backup.test.mjs.

### Consultar pedidos na loja

O cliente encontra os pedidos em Minha conta e abre cada um para acompanhar
pagamento e entrega. Tambem pode informar o numero no acompanhamento ou usar um
link direto com `?pedido=ID`. O carrinho e o acompanhamento nao mostram mais o
atalho do ultimo pedido. A tela do pedido informa a proxima etapa e deixa o
historico recolhido ate o cliente abrir.

Teste manual: entre na conta, abra um pedido em Minha conta e confira a etapa
atual no acompanhamento. Abra a pagina de acompanhamento sem numero e confirme
que nenhum pedido aparece automaticamente.
Testes: npm run test:checkout e node --test tests/acompanhamento-sessao.test.mjs.

### CPF e nome completo

Cadastro da conta e checkout exigem CPF valido, com ou sem pontuacao. O servidor
valida os digitos verificadores e salva os 11 digitos como texto, preservando zeros
iniciais. Isso nao consulta a Receita nem comprova identidade; o login continua
sendo por e-mail e senha. Nome completo usa o campo nome ja existente.

Clientes antigos permanecem com CPF vazio ate preencherem no checkout ou no admin.
Em Clientes > Editar, o CPF e opcional para permitir completar cadastros antigos
e de solicitacoes; quando informado, precisa ser valido. Pedidos do admin ainda
podem usar clientes sem CPF. Cada novo pedido copia o CPF informado no cadastro
para entregaCpf. Os detalhes no admin mostram CPF no pedido; pedidos antigos
continuam com Nao informado neste pedido, sem copiar dados atuais retroativamente.

A migration 20261011010000_add_cpf_cliente adiciona campos opcionais em Cliente e
Pedido. Na outra maquina, rode npm run db:deploy e npm run db:generate.
Testes: node --import tsx --test tests/cpf.test.mjs, npm run test:checkout e
npm run test:consistencia. Teste tambem editar CPF no admin e confira que um pedido
feito antes da edicao manteve o documento original.

### Identificacao por CPF

A migration 20261011020000_cpf_unico_cliente impede CPFs repetidos inclusive em
requisicoes simultaneas. Clientes antigos sem CPF continuam permitidos; nenhum
registro e apagado ou mesclado. Para reutilizar um cadastro antigo, o admin deve
conferir o cadastro. Cadastros antigos de teste nao sao ativados pelo admin; nao altere o CPF de outra pessoa para contornar o conflito.

O checkout preenche o CPF da conta e nao permite troca. A primeira compra de uma
conta antiga sem CPF pode completa-lo se nao pertencer a outro cadastro. Correcoes
sao feitas pelo admin; um CPF ja utilizado por outro cliente e recusado. Os CPFs
salvos em pedidos anteriores permanecem inalterados. CPF nao e senha nem prova
de identidade: informar o documento nunca concede acesso a dados existentes.

### Navegacao com conta do cliente

Ao entrar ou criar conta sem outra acao pendente, o cliente volta a pagina inicial
e ve uma saudacao com seu primeiro nome. Minha conta, quando aberta por um
cliente conectado, mostra seus dados e pedidos.

Solicitar produto e Acompanhar pedido pedem login antes de mostrar o formulario.
Depois do login, a acao e retomada; produto preselecionado e numero de pedido
sao preservados. O checkout continua voltando ao carrinho. Os destinos aceitos
sao fixos e internos, evitando redirecionamento para um site externo.

Teste manual: em janela anonima, abra Solicitar produto, entre e envie apenas
produto e descricao. No admin, confira que Cliente ja esta vinculado. Saia da
conta, entre normalmente e confira a saudacao na vitrine. Abra Minha conta para
ver os pedidos. Repita Acompanhar pedido com um link que contenha o numero.
Testes de navegacao: node --test tests/conta-navegacao.test.mjs.

### Validacao do formulario da conta

CPF recebe mascara 000.000.000-00 e valida os digitos verificadores. Telefone
recebe DDD e aceita fixo (10 digitos) ou celular (11), inclusive colagem com +55.
O cadastro pede nome e sobrenome. Senha e confirmacao sao conferidas antes do envio.
Os avisos ficam junto dos campos; enviar um formulario invalido nao chama a API.
O backend tambem devolve erros por campo e valida cadastro/senha de ativacao antes
de consumir a cota. Cadastro, login e ativacao possuem contadores independentes
das outras escritas publicas, usando os limites PUBLIC_WRITE existentes.
Envios validos repetidos e tentativas de login incorretas continuam protegidos.
Quando houver bloqueio real, a tela informa quantos minutos faltam (Retry-After).

Sem React/Formik: esta tela continua em HTML/CSS/JavaScript, com validacao local
para orientar e validacao no servidor para proteger os dados.
Teste: tente CPF incompleto, senha curta e confirmacao diferente; corrija os
campos e confira que os avisos desaparecem e o envio continua possivel.
Testes automatizados: node --import tsx --test tests/conta-formulario.test.mjs;
npm run test:consistencia usa banco temporario separado.

### Endereco principal e outra entrega

Minha conta permite adicionar/editar o endereco principal, com busca por CEP.
POST /conta/endereco exige a sessao do cliente e X-Loja-Cliente: 1. Aceita somente
campos de endereco; o clienteId vem da sessao. Campos opcionais vazios limpam
complemento/referencia. Nao altera pedidos anteriores.

Na entrega do checkout, escolha "Entregar no meu endereco" ou "Entregar em outro
endereco". O primeiro modo preenche o cadastro e salva eventuais ajustes ao
concluir a compra. O segundo guarda o destino apenas no pedido, sem substituir
o endereco principal. A escolha vai em enderecoEntrega (principal/outro);
ausencia usa principal para compatibilidade. Trocar a escolha invalida o frete,
preserva os rascunhos na tela e exige nova cotacao para o CEP escolhido.

Teste: salve o principal em Minha conta, compre com outro endereco e confira
os detalhes do pedido e o cadastro no admin. Edite o principal depois e confira
que nenhum dos pedidos antigos muda. Os testes de consistencia usam banco separado.

### Novidades do admin e solicitacoes concluidas

Pedidos, Solicitacoes, Pagamentos e Clientes mostram contadores de novos registros.
GET /dashboard/novidades exige token admin e retorna apenas contagens/ultimo ID.
A consulta roda a cada 30 segundos enquanto o painel esta visivel, ao trocar de
secao ou clicar em Atualizar. Nao envia notificacoes externas nem usa servico pago.
O contador da secao some automaticamente quando a lista abre com sucesso. Isso
registra apenas a visualizacao; nao muda status nem conclui atendimento.
Os marcadores ficam no navegador, separados por admin. Em outro navegador ou
na primeira utilizacao, os registros existentes aparecem como novos. Alteracoes
de registros existentes nao contam como novas chegadas. A fila do Dashboard
continua indicando trabalho pendente, mesmo depois da leitura.

Solicitacoes com pedido mostram Abrir pedido #ID direto na linha. Enviar/copiar
mensagem passa a incluir o link de acompanhamento com login do cliente. A
previa permite conferir a mensagem; observacaoAdmin continua exclusiva da loja.
A cotacao fica recolhida em Editar cotacao; depois de gerar pedido ela deixa de
ser editavel. O backend recusa recotacao de solicitacao vinculada (409).

### Minhas solicitacoes na conta do cliente

Minha conta agora mostra solicitacoes recebidas, em analise, cotadas, aprovadas,
recusadas ou canceladas. O cliente pode conferir sua descricao, ver a cotacao
quando estiver cotada/aprovada e abrir o pedido vinculado da propria conta.
A tela orienta aguardar o pedido antes de pagar; nao ha aprovacao automatica.
Depois de enviar uma solicitacao, ha um atalho para acompanha-la em Minha conta.

GET /conta/solicitacoes exige sessao e retorna 10 registros por pagina (pagina=1).
O clienteId vem somente da sessao. A resposta nao inclui anotacoes internas,
contatos de terceiros ou dados do produto interno. Solicitacoes antigas sem
vinculo com cliente nao sao associadas automaticamente por telefone.
A lista tem atualizar, estados vazio/erro e paginacao; logout descarta respostas
atrasadas. Teste: node --test tests/conta-solicitacoes.test.mjs e npm run test:consistencia.


### Espera pelo pagamento e loja no celular

- O prazo para pagar por Pix manual é de 2 horas a partir da criação do pedido. No modo Pix manual, a loja mostra a data e, após o prazo, oculta a chave em pedidos pendentes e orienta o cliente a falar com a loja antes de pagar.
- Admin > Pedidos destaca o Pix manual com prazo encerrado. Confira o extrato: confirme o Pix que já entrou se o pedido ainda puder ser atendido, ou cancele manualmente depois da revisão. O estoque continua reservado até o cancelamento. Use o fluxo de devolução para um Pix recebido em pedido já cancelado.
- O filtro “Aguardando pagamento há” aceita 12, 24, 48 ou 72 horas, aplica a seleção antes da paginação e traz os mais antigos primeiro. Confirme Pix manual apenas para pedidos sem cobrança iniciada no Mercado Pago.
- A loja no celular tem navegação inferior (Loja, Pedidos, Solicitar, Conta e Carrinho), banner compacto, catálogo em duas colunas a partir de 360px e resumo do carrinho acima da navegação.
- Conta, solicitação, acompanhamento e checkout usam botões maiores, campos legíveis e espaço para a navegação inferior. No computador, a navegação existente continua disponível.
- Teste manual: no celular, adicionar produto, ajustar quantidade, finalizar o fluxo por etapas e acessar os pedidos pela barra inferior; testar cadastro, endereço e solicitação. No admin, selecionar a espera pelo pagamento, abrir detalhes e limpar o filtro.


### Proteção contra pedidos repetidos no checkout

- Cada tentativa de finalizar a compra envia um identificador aleatório no header `Idempotency-Key`. Ele é associado à conta e salvo na mesma transação do pedido e da baixa de estoque.
- Repetir a mesma tentativa devolve o pedido existente (HTTP 200); uma compra nova retorna 201. Reutilizar a chave com dados diferentes retorna 409.
- `GET /checkout/:chave` recupera somente o pedido da conta autenticada e devolve seu status atual, inclusive após pagamento ou cancelamento. Não depende de uma cotação de frete ainda válida.

### Cancelamento, devolucao e problemas apos a compra

- No acompanhamento do pedido, o cliente autenticado pode enviar uma solicitacao de cancelamento, devolucao ou problema com o produto. A mensagem e opcional; o pedido recebe no maximo uma solicitacao aberta por vez.
- A loja confirma o recebimento na propria pagina do pedido. O admin ve a pendencia no Dashboard e em Pedidos > Tipo de acao > Cancelamento / devolucao, inclusive quando o pedido ja foi enviado.
- Nos detalhes do pedido, o admin pode marcar a solicitacao em atendimento e registrar uma resposta ao encerrar. O cliente acompanha esse estado e a resposta no mesmo pedido.
- Criar a solicitacao nao muda o pedido, o estoque ou o pagamento. Para pedido pago pelo Mercado Pago de teste e ainda nao enviado, uma solicitacao de cancelamento aberta permite ao admin solicitar reembolso total nos detalhes do pedido. O botao exige dois cliques e mostra o valor antes da confirmacao.
- O backend salva a chave de idempotencia antes de chamar o Mercado Pago. So depois de consultar a order e confirmar o reembolso total ele marca o pagamento como reembolsado, cancela o pedido, encerra a solicitacao e devolve o estoque nacional uma vez. Envio direto do Japao nao altera estoque local. Se houver demora ou falha, consulte novamente a cobranca; uma solicitacao de reembolso pendente nao pode ser encerrada manualmente.
- Esse reembolso esta restrito ao ambiente de TESTE. Pix manual, pedido enviado, devolucao apos entrega, pagamento parcial ou em revisao continuam exigindo atendimento e conferencia no provedor. Nao envie mercadoria real com pagamento de teste.
- O navegador mantém somente a chave em `sessionStorage` até confirmar a compra. Após falha de conexão ou recarregamento da mesma aba, consulta essa tentativa antes de enviar novamente. Uma nova compra usa outra chave.
- O recurso não identifica compras independentes em abas distintas ou após apagar os dados do navegador. Nesses casos, confira Meus pedidos antes de refazer uma compra de resultado incerto.
- Ao atualizar outra máquina: `npm run db:generate` e `npm run db:deploy`. A migration adiciona campos opcionais e um índice único, preservando os pedidos existentes.
- Validação automática: `npm run test:checkout` e `npm run test:consistencia` (este último usa banco temporário). Teste manual: finalizar uma compra, conferir um único pedido no admin e uma única baixa no estoque; depois fazer uma compra nova normalmente.


### Categorias dos produtos e organização do admin

- Produtos possuem uma categoria opcional: Action figures, Eletrônicos, Comidas e doces, Maquiagens e beleza, Casa e papelaria, Moda e acessórios ou Outros.
- A loja pública oferece filtro de categorias dos produtos publicados, contagem de resultados e categoria em cada card. “Todas as categorias” inclui produtos sem classificação. A troca do filtro preserva o carrinho; o catálogo carrega todas as páginas antes de sincronizá-lo.
- O admin escolhe a categoria no cadastro e na edição, visualiza-a abaixo do nome do produto e pode filtrar a lista. Produtos antigos continuam como Sem categoria; nenhuma classificação é inferida pelo nome.
- `GET /produtos/categorias` fornece as opções. `POST /produtos` e `PATCH /produtos/:id` aceitam `categoria`; `null` remove a classificação e campo ausente preserva a categoria ao editar. Valores desconhecidos são rejeitados.
- `GET /produtos?categoria=comidas_doces` filtra antes da paginação; use `sem_categoria` para produtos ainda não classificados.
- Clientes usa colunas próprias para nome, telefone, endereço e ações. Pedidos mostra os avisos de Pix empilhados e botões com espaço; tabelas mantêm rolagem horizontal quando necessário.
- Ao atualizar outra máquina, rode `npm run db:generate` e `npm run db:deploy`. Teste criar um produto com categoria, editar, filtrar e remover a classificação; confira Clientes e Pedidos na largura usada para atendimento.

### Detalhes dos produtos na loja

- O admin pode preencher uma descricao opcional de ate 2000 caracteres ao criar ou editar um produto.
- Na vitrine, foto, nome ou `Ver detalhes` abrem o produto. A tela mostra descricao, preco, disponibilidade e ate tres itens da mesma categoria. O carrinho continua o mesmo.
- Produtos antigos permanecem sem descricao ate serem editados. Apenas produtos publicados aparecem na vitrine e nas sugestoes.
- Antes de abrir o sistema com este codigo, rode `npm run db:deploy` para adicionar a coluna `descricao` ao banco; depois rode `npm run db:generate`.
- Teste em largura de celular: abra um produto, adicione ao carrinho, volte a vitrine e abra um relacionado.

### Recuperacao de senha por e-mail

Ainda e necessario configurar um remetente real para o envio funcionar. Sem isso,
Esqueci minha senha informa indisponibilidade e nao promete mandar mensagens.
Nenhum e-mail ou senha real deve ser colocado no Git ou enviado pelo chat.

Preencha no .env local, quando tiver o servico de e-mail:
- APP_URL_PUBLICA: origem da loja; por exemplo, https://sua-loja.example. Em testes no mesmo PC, http://localhost:3000.
- SMTP_HOST e SMTP_PORT: servidor do provedor; porta 465 (TLS) ou 587 (STARTTLS obrigatorio).
- SMTP_USER e SMTP_PASSWORD: credenciais SMTP fornecidas pelo provedor (pode exigir senha de aplicativo).
- SMTP_REMETENTE: endereco de e-mail autorizado pelo provedor para enviar.

Todos os campos ficam vazios ate a configuracao, exceto a porta padrao 587.
Configuracao parcial impede iniciar a API com valores incompletos. Reinicie a API
apos configurar. A URL nao vem do navegador nem do header Host, e HTTPS e obrigatorio
em producao. Localhost em um link aberto no celular aponta para o proprio celular;
para esse teste use uma origem acessivel ao dispositivo.

O Nodemailer envia por SMTP com TLS. A biblioteca nao cobra pelo envio; limites e
custos dependem do provedor escolhido. Tokens aleatorios ficam no banco somente
como hash, reaproveitando as colunas conviteHash/conviteExpiraEm. O envio usa somente
o e-mail da conta de login, sem aceitar outro destinatario no pedido.

Limites locais: 5 pedidos por IP em 15 minutos; no maximo 3 envios por e-mail por hora,
com intervalo minimo de 1 minuto. Pedidos repetidos por e-mail recebem a mesma resposta
generica. Os limites sao em memoria, adequados a uma instancia da API; reiniciar os
zera. Ate 10 envios simultaneos, sem fila persistente: se o processo cair, o cliente
pode solicitar outro link depois. Falhas de SMTP geram aviso sem dados pessoais no
log e invalidam somente o token daquela tentativa. Nenhum link e mostrado no admin,
na resposta HTTP ou nos logs.

Conferencia antes de usar com clientes:
1. Sem SMTP, confira que a tela explica a indisponibilidade.
2. Depois de configurar, use uma conta de teste com e-mail que voce controla.
3. Solicite o link, confira a chegada e redefina a senha; entre novamente.
4. Confira que a senha antiga e o mesmo link nao funcionam mais.
5. Teste outro e-mail sem conta: a tela deve mostrar a mesma resposta generica.

Testes automatizados usam remetente simulado e banco temporario; nao enviam e-mails reais.
Referencias: [SMTP do Nodemailer](https://nodemailer.com/smtp) e [recuperacao de senha da OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).

### E-mails do pedido

Com o SMTP configurado, a loja envia ao e-mail da conta um aviso quando registra o pedido,
confirma o Pix manual, marca a retirada disponível, a saída para entrega local ou o envio com rastreio, recebe a confirmação de entrega do cliente
ou cancela o pedido. O cancelamento e a confirmação do reembolso são avisos separados.
O link de acompanhamento exige login. Pedidos sem conta não usam o e-mail de entrega como alternativa.

Cada mudança grava um aviso na mesma transação do pedido. A fila verifica a etapa atual
antes de enviar e ignora etapas superadas e pedidos com cobrança de teste do Mercado Pago.
A migração não dispara avisos retroativos. Aplique `npm run db:deploy` e `npm run db:generate`
antes de iniciar a nova versão local.

### Avisos de pós-venda por e-mail

- O cliente recebe um aviso quando a loja registra uma nova solicitação sobre o pedido e outro quando o admin registra a devolução integral do Pix. O link vai para o acompanhamento, que exige login.
- O acompanhamento mostra a resposta da loja e diferencia a devolução pendente da devolução confirmada. Encerrar o atendimento registra a resposta. O cancelamento e a devolução são ações do pedido.
- Enquanto o cancelamento está em análise, o cliente acompanha a solicitação sem uma nova oferta de pagamento. Um pedido cancelado com Pix ainda aprovado fica na fila **Cancelamento / devolução** do admin até o registro da devolução.
- No admin, a aba **Visão geral** mostra o estado do e-mail de recebimento. A aba **Pagamento** mostra o estado do e-mail de devolução. Reabra os detalhes para consultar a situação mais recente.
- A fila reaproveita o SMTP da loja e tenta novamente quando o envio falha, até três tentativas. Sem e-mail de conta, use o canal de atendimento. Os avisos começam a partir de novos registros depois da atualização.
- A migration `20261213170000_emails_pos_venda` cria a fila. Antes de iniciar esta versão no PC, rode `npm run db:generate` e `npm run db:deploy`. O deploy do Render já aplica as migrations.

### Dependencias do Prisma e verificacao de deploy

O Prisma, cliente e adaptador PostgreSQL continuam na versao 7.10.0.
Os comandos db:* usam o CLI instalado pelo package-lock.json. Overrides
especificos atualizam deepmerge-ts para 8.0.2 e mysql2 para 3.27.0 na cadeia
do Prisma, corrigindo alertas do npm audit sem migrar o ORM inteiro.
Ao atualizar o Prisma, revisar esses overrides e repetir geracao do cliente,
build e testes de consistencia. Nao usar npm audit fix --force sem revisar
as mudancas de versao propostas.

Teste isolado da verificacao de deploy (nao le o .env local nem envia e-mails):

```bash
node --test tests/verificar-deploy.test.mjs
```

### Mercado Pago: Checkout Pro via API de Orders (teste)

A primeira integracao esta restrita a testes locais. Modo de producao ainda nao
implementado; o servidor e verificar:deploy recusam ativa-la com NODE_ENV=production.
Orders aceitas precisam ter identificador ORDTST; nenhuma URL de retorno confirma pagamento.

Configuracao no .env (nao vai para o Git):

- MERCADO_PAGO_ACCESS_TOKEN: copie da aba Teste da aplicacao. Nao usar Public Key.
- MERCADO_PAGO_MODO: desativado (padrao) ou teste.
- MERCADO_PAGO_URL_RETORNO: origem HTTPS temporaria, sem caminho. Opcional; vazia
  abre o checkout em outra aba e deixa a loja aberta no acompanhamento.
- MERCADO_PAGO_WEBHOOK_SECRET: assinatura secreta da configuracao de Webhooks/Teste.
  Vazia deixa a rota de notificacoes indisponivel (503); nunca aceita eventos sem assinatura.

Depois de atualizar os arquivos: npm run db:generate, npm run db:deploy, npm run build.
Reinicie npm run dev depois de editar o .env.

Comandos:
- npm run verificar:mercadopago: consulta a conta, sem criar cobranca; nao prova sozinho
  que o token e de teste. Confira a aba no painel, pois ambos podem comecar com APP_USR.
- node --import tsx --test tests/mercado-pago.test.mjs: regras e assinatura, API simulada.
- node --test tests/pagamento-loja.test.mjs: botoes e redirecionamento.
- npm run test:consistencia: banco temporario, incluindo concorrencia e webhook simulado.

Fluxo de teste:
1. Entre na conta da loja e crie um pedido de teste.
2. No acompanhamento, clique em Testar pagamento no Mercado Pago.
3. Use comprador e cartao de teste indicados no painel/documentacao do Mercado Pago.
   Nao use cartao real nem transfira dinheiro. Pix depende da disponibilidade na conta;
   a consulta inicial com esta credencial nao listou Pix, entao isso ainda precisa ser validado.
4. Volte a aba da loja apos pagar. O acompanhamento atualiza ao voltar para a aba;
   tambem ha o botao Verificar pagamento. So pagamento integral creditado vira pago.
5. Confira Pagamentos e historico no admin. Cliques/notificacoes repetidos nao criam
   segundo pagamento. Pedido pago em teste NAO pode ser marcado enviado.
6. Para testar recusa, crie outro pedido e use o titular OTHE com CPF de teste
   12345678909 no cartao de teste. Volte ao acompanhamento e confira o status.
   Em failed ou canceled, "Tentar pagar novamente" cria outro link no mesmo
   pedido; use APRO na tentativa seguinte. O total e o estoque permanecem iguais.
   No teste do pedido #28, o Mercado Pago manteve duas recusas sem valor pago e
   uma aprovacao na mesma order. A validacao aceita esse historico quando existe
   exatamente uma transacao creditada pelo total; multiplas aprovacoes ou outro
   valor pago continuam exigindo revisao.

Rotas:
- POST /mercado-pago/pedidos/:id/iniciar: cliente autenticado e dono do pedido, JSON vazio,
  header X-Loja-Cliente: 1. Valores e frete sao obtidos do banco, nunca do navegador.
- POST /mercado-pago/pedidos/:id/consultar: mesma protecao; consulta a order persistida.
- POST /mercado-pago/webhook: assinatura HMAC, data.id e x-request-id; consulta a API
  antes de atualizar. Ignora os valores/status enviados no corpo como prova de pagamento.
- POST /mercado-pago/admin/pedidos/:id/consultar: apenas admin autenticado; consulta
  a order no Mercado Pago e atualiza o pedido. Use "Verificar MP" na lista ou
  "Verificar no Mercado Pago" nos detalhes quando a notificacao nao chegar.
- Dashboard, Pedidos e Pagamentos no admin recarregam a cada 30 segundos enquanto
  a aba esta visivel, e ao voltar para ela. Isso mostra mudancas ja salvas no banco;
  nao substitui a entrega do webhook nem consulta o provedor automaticamente.

Configure o evento Order (Mercado Pago), no ambiente Teste, para
https://SEU-ENDERECO/mercado-pago/webhook. E necessario acesso HTTPS publico temporario
ou hospedagem para entrega real das notificacoes. Em 10/11/2026, o pedido de teste
#26 recebeu um webhook valido: o tunel registrou HTTP 200 e a API registrou
"Webhook Mercado Pago processado", pedidoId 26, status pago. A pagina do cliente
tambem consultou a order antes do webhook, portanto esse teste comprova a entrega
e o processamento da notificacao, mas nao qual chamada gravou o status primeiro.
O painel Webhooks do Mercado Pago nao exibiu esse envio no mesmo momento.

Protecoes e limites desta etapa:
- Uma tentativa persistida por pedido, com corpo e chave de idempotencia imutaveis.
  Timeout ou reinicio reaproveita a mesma tentativa.
- Se a order terminar em failed ou canceled, o cliente pode tentar novamente no
  mesmo pedido. Antes de criar outro link, a API consulta a order antiga e confirma
  que nenhum valor foi pago. As tentativas anteriores ficam arquivadas para tratar
  webhooks atrasados. Limite: tres tentativas no total; aprovacao tardia ou
  divergencia bloqueia o pedido para revisao. Nova tentativa nao baixa estoque.
- Boleto, debito, pre-pago, saldo, ATM e moeda digital excluidos; cartao em uma parcela.
  A API rejeitou wallet como tipo de exclusao, apesar de constar na documentacao.
- Pedido com tentativa Mercado Pago nao aceita confirmacao de Pix manual.
- No admin, um pedido com cobranca Mercado Pago iniciada indica a consulta ao
  provedor e nao mostra o botao de confirmar Pix. Pagamentos de teste confirmados
  continuam na lista completa, mas saem da fila de envio e nao oferecem postagem.
- Nos detalhes do pedido, "Ver tentativas de pagamento" consulta os estados e
  valores atuais da order no Mercado Pago. Exibe recusas e aprovacoes sem dados
  do cartao; a consulta nao confirma nem libera um pagamento em revisao.
- Pix manual continua disponivel com MERCADO_PAGO_MODO=desativado em pedidos
  que nao tenham tentativa Mercado Pago.
- Para pedido Mercado Pago pendente, "Cancelar no MP" no admin consulta todas as
  tentativas. Se a order atual estiver aberta, solicita o cancelamento ao provedor;
  depois confirma o estado remoto antes de cancelar o pedido e devolver estoque.
  Recusa final sem valor pago tambem permite cancelar. Pagamento, revisao ou
  cobranca ainda em andamento bloqueiam a acao. Pedido pago exige outro fluxo.
- Tentativa encerrada/recusada nao gera novo link automaticamente.
- A migration 20261110010000_mercado_pago_tentativas deve ser aplicada com
  npm run db:deploy em cada banco antes de iniciar esta versao da API.
- Reembolso, contestacao, pagamento parcial ou divergencia vao para revisao;
  pagamentos registrados deixam de contar como aprovados. Nao ha estorno nem
  devolucao de estoque automatica nesse fluxo. Revisao exige atendimento.
- Antes de producao: validar Pix, reconciliacao de falhas,
  cancelamento/reembolso e operacao do admin com credenciais de producao.
- Validacao tecnica em 31/10/2026: criacao, consulta e cancelamento de uma order de
  teste de R$ 1,00 passaram na API. Nenhum pagamento foi efetuado nesse teste.

Referencias: [Orders](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-orders/create-order),
[notificacoes](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-orders/notifications)
e [credenciais](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-orders/resources/credentials).

### Receber Webhooks de teste no computador

A rota existente valida HMAC e consulta a API do Mercado Pago antes de mudar o pedido.
Para testar localmente, com cloudflared instalado no PATH:

1. Deixe Docker e npm run dev rodando.
2. Em outro terminal, rode npm run tunel:mercadopago.
3. Copie a URL HTTPS exibida para a aplicacao no painel, Configuracao de Webhooks,
   ambiente Teste. Marque o evento Order (Mercado Pago) e salve.
4. Copie a assinatura secreta do painel para MERCADO_PAGO_WEBHOOK_SECRET no .env
   e reinicie npm run dev. Nao envie a assinatura no chat nem no Git.
5. Simule notificacao usando o orderId real (ORDTST...), nao o numero do pedido local.
   O tunel deve registrar HTTP 200. O simulador nao comprova entrega automatica real.
6. Para validar a entrega real, pague um novo pedido com o comprador e cartao de teste.
   Confira no admin sem abrir acompanhamento nem clicar em Verificar pagamento.
   Assim a consulta manual nao mascara uma falha no webhook.
   O terminal da API registra "Webhook Mercado Pago processado" quando recebe e
   consulta uma notificacao valida. A lista de Webhooks no painel do Mercado Pago
   permite verificar se o provedor enviou a notificacao e qual resposta recebeu.
   Se o pagamento continuar pendente, use "Verificar MP" no admin para consultar
   a order; nao confirme como Pix manual.

O tunel encaminha somente POST /mercado-pago/webhook, com limite de 64 KiB.
As demais rotas retornam 404. Nao use esse endereco em MERCADO_PAGO_URL_RETORNO:
o checkout e o admin continuam em localhost. A URL muda ao reiniciar o tunel;
atualize o painel quando isso acontecer. Ctrl+C encerra o acesso temporario.
Sem assinatura configurada, a API responde 503; assinatura invalida resulta em 401.
Nao confirme Pix manual para pedidos Mercado Pago.

No teste realizado, a compra so funcionou com o comprador de teste do Brasil
logado no Mercado Pago, distinto do vendedor. Essa foi a verificacao observada
localmente; o procedimento sem login da documentacao nao funcionou nesta conta.

Validar o encaminhamento local: node --test tests/tunel-mercado-pago.test.mjs

Webhook: o HMAC aceita o data.id da URL exatamente como recebido (simulador)
ou convertido para minusculas (entregas reais). Ambas as formas exigem a assinatura
valida com a chave secreta; a order e consultada na API antes de atualizar o pedido.
Testes de assinatura cobrem divergencias de ID, request-id, timestamp e segredo.
Referencia: https://github.com/mercadopago/sdk-nodejs/blob/master/src/utils/webhook/index.ts
