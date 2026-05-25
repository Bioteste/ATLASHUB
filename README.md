# Caixa Hub Dual App

Sistema desktop em **Electron + Node.js + PostgreSQL**, com funcionamento em dois modos dentro do mesmo aplicativo:

- **Modo Servidor**: conecta no PostgreSQL, cria banco/tabelas, executa rotas RPC e abre sinalização WebRTC.
- **Modo Terminal**: não acessa banco direto; conecta no servidor via **WebRTC DataChannel** e envia chamadas RPC.

## Como rodar

```bash
npm install
npm start
```

## Primeiro uso

Ao abrir o app, escolha:

```txt
[ Modo Servidor ] ou [ Modo Terminal ]
```

### Servidor

Preencha:

- Nome da empresa
- Nome do servidor
- Porta RPC/local
- Porta de sinalização WebRTC
- Código de pareamento
- Dados do PostgreSQL

Agora existe o botão:

```txt
Configurar tudo automático
```

Esse botão faz a sequência completa:

1. Salva a configuração local da máquina.
2. Cria o banco, quando estiver usando host/porta local.
3. Testa a conexão PostgreSQL.
4. Cria/atualiza as tabelas pelo `schema.sql`.
5. Cria o usuário administrador inicial se ainda não existir usuário.
6. Abre a conexão do banco.
7. Inicia o servidor local e a sinalização WebRTC.

Login padrão inicial:

```txt
Usuário: admin
Senha: admin
```

O sistema já marca `must_change_password=true` no banco para troca futura.

### Banco local, banco externo ou túnel

O Caixa Hub aceita dois modelos:

#### Modelo local/porta

Use quando o PostgreSQL está na própria máquina ou na rede local:

```txt
Host: localhost
Porta: 5432
Banco: caixa_hub
Usuário: postgres
Senha: sua_senha
```

#### Modelo DATABASE_URL

Use quando o banco está em túnel, VPS, servidor remoto ou serviço hospedado:

```txt
postgres://usuario:senha@host:5432/caixa_hub?sslmode=require
```

Quando `DATABASE_URL` estiver preenchida, ela tem prioridade sobre host/porta/usuário/senha. Nesse modo, o Caixa Hub testa a conexão e cria as tabelas, mas não tenta criar o banco físico, porque a URL/túnel normalmente já aponta para um banco existente.

### Configurações do sistema

A tela **Configurações do Sistema** agora é protegida:

```txt
Apenas ADMIN ou FINANCE conseguem visualizar.
```

Nela existem ações para:

- Ver se o servidor está rodando.
- Ver status do PostgreSQL.
- Ver status do WebRTC/signaling.
- Ver IPs locais do servidor.
- Salvar configurações.
- Configurar tudo automático.
- Testar banco.
- Abrir conexão do banco.
- Finalizar conexão do banco.
- Iniciar servidor.
- Parar servidor.
- Resetar setup local da máquina.

### Terminal

Preencha:

- Nome do terminal
- IP/host do servidor
- Porta de sinalização
- Código de pareamento
- Impressoras

O terminal usa:

```txt
Terminal -> WebRTC DataChannel -> Servidor -> PostgreSQL
```

O terminal **não recebe senha do banco**, **não executa SQL** e **não conecta no PostgreSQL**.

## Rotas RPC implementadas/previstas

- system.health
- system.config.get
- system.config.save
- system.database.summary
- system.database.test
- system.database.create
- system.database.migrate
- system.database.setupAll
- system.database.connect
- system.database.disconnect
- system.database.status
- system.server.start
- system.server.stop
- system.server.status
- auth.bootstrapAdmin
- auth.login
- auth.me
- auth.logout
- auth.changePassword
- terminal.register
- terminal.pair
- terminal.list
- terminal.get
- terminal.update
- terminal.disable
- terminal.connectionStatus
- units.list
- units.create
- units.update
- units.delete
- units.get
- unitCash.open
- unitCash.get
- unitCash.list
- unitCash.entries
- unitCash.createEntry
- unitCash.updateEntry
- unitCash.deleteEntry
- unitCash.close
- unitCash.reopen
- unitCash.printReport
- generalCash.open
- generalCash.get
- generalCash.list
- generalCash.entries
- generalCash.createEntry
- generalCash.updateEntry
- generalCash.deleteEntry
- generalCash.importUnitCash
- generalCash.syncUnitCash
- generalCash.pendingUnitCashes
- generalCash.close
- generalCash.reopen
- generalCash.printReport
- bankAccounts.list
- bankAccounts.create
- bankAccounts.update
- bankAccounts.delete
- bankMovements.list
- bankMovements.create
- bankMovements.update
- bankMovements.delete
- bankMovements.reconcile
- payables.list
- payables.create
- payables.update
- payables.delete
- payables.pay
- payables.undoPayment
- receivables.list
- receivables.create
- receivables.update
- receivables.delete
- receivables.receive
- receivables.undoReceive
- dre.previewMonth
- dre.generate
- dre.closeMonth
- dre.reopenMonth
- dre.summary
- reports.unitCash
- reports.generalCash
- reports.dre
- reports.bankMovements
- audit.list
- audit.get

## Estrutura

```txt
caixa-hub-dual/
├─ main.js
├─ preload.js
├─ package.json
├─ src/
│  ├─ main/
│  ├─ server/
│  │  ├─ database/
│  │  ├─ rpc/
│  │  ├─ services/
│  │  ├─ utils/
│  │  └─ webrtc/
│  ├─ renderer/
│  │  ├─ htmlcss/
│  │  └─ javascript/
│  └─ shared/
└─ scripts/
```

## Observação de arquitetura

O WebSocket é usado apenas para sinalização WebRTC. Depois que o WebRTC conecta, o terminal usa o DataChannel `caixa-hub-rpc` para trafegar chamadas RPC.

Essa base já está separada para crescer com mais telas, permissões, impressão e relatórios avançados.

## Atualização: Configurações avançadas

A tela **Configurações do Sistema** foi ampliada e agora concentra a administração do Caixa Hub:

- Configuração principal do servidor, ambiente, timezone e portas.
- PostgreSQL local, remoto ou via túnel com `DATABASE_URL`.
- SSL, pool máximo, timeout de conexão, timeout de consulta e idle do pool.
- Botão **Configurar tudo**: salva configuração, cria banco local quando possível, testa conexão, cria/atualiza tabelas, cria admin inicial se necessário, abre conexão e inicia servidor.
- WebRTC com código de pareamento, máximo de terminais, heartbeat, reconexão, STUN/TURN e regra de pareamento.
- Segurança com expiração de sessão, bloqueio por inatividade, auditoria e frase para ações críticas.
- Backup/manutenção com pasta, retenção e backup antes de migração.
- Diagnóstico completo, teste de portas, status do schema, abrir/finalizar conexão, iniciar/parar/reiniciar servidor.
- Exportação/importação de configuração JSON da máquina.

A área permanece restrita para usuários `ADMIN` ou `FINANCE`.

## Atualização: Configurações completas com submenus

A área **Configurações** agora possui submenus internos:

```txt
Configurações
├─ Sistema e servidor
├─ Usuários do sistema
└─ Unidades
```

### Sistema e servidor

A tela foi simplificada. O administrador/financeiro não precisa mais clicar em vários botões técnicos.

Ao iniciar o servidor ou clicar em **Rodar rotina automática agora**, o Caixa Hub executa automaticamente:

1. Validação da configuração do PostgreSQL.
2. Criação do banco local quando possível.
3. Teste da conexão PostgreSQL.
4. Verificação do schema.
5. Criação/reparo automático de tabelas e colunas faltantes.
6. Criação do administrador inicial se não existir usuário.
7. Abertura do pool/conexão PostgreSQL.
8. Inicialização da sinalização WebRTC.

### Usuários do sistema

Permite criar e editar:

- Administradores.
- Usuários financeiros.
- Operadores de terminal.

Também permite:

- Trocar senha.
- Ativar/desativar usuário.
- Alterar nome, usuário, e-mail, telefone e perfil.

### Unidades

Permite criar as unidades usadas pelos terminais, com:

- Código da unidade.
- Nome da unidade.
- Status ativo/inativo.

Essas unidades são usadas depois no vínculo do terminal e no caixa da unidade.

## Atualização: Configurações, acesso e impressão

Esta versão adiciona ajustes solicitados para o módulo de configurações do sistema:

### Layout reutilizável

O menu lateral e o cabeçalho ficam centralizados no arquivo:

```txt
src/renderer/javascript/menu.js
```

Todas as telas usam `shell(...)`, mantendo o mesmo layout, cabeçalho, avatar, status e sidebar. Isso evita copiar menu em cada página e mantém o padrão visual azul/branco do Caixa Hub.

### Usuários do sistema

Submenu em:

```txt
Configurações > Usuários do sistema
```

Permite:

- criar administrador;
- criar financeiro;
- criar operador de terminal;
- editar dados do usuário;
- ativar/desativar usuário;
- resetar senha temporária;
- vincular usuário a grupo de acesso.

Regra importante:

```txt
ADMIN pode resetar senha de qualquer usuário.
FINANCE não pode resetar senha de ADMIN.
```

### Acesso

Submenu em:

```txt
Configurações > Acesso
```

Permite criar grupos como:

```txt
Recepção nível 1
Financeiro nível 2
```

Cada grupo pode selecionar quais menus e submenus aparecem para o usuário. O administrador possui acesso total por padrão e não precisa estar vinculado a grupo.

Tabelas novas:

```txt
access_groups
access_group_items
user_access_groups
```

Rotas novas:

```txt
access.catalog
access.groups.list
access.groups.create
access.groups.update
access.groups.disable
access.user.get
access.user.assign
```

### Impressão e impressoras

Submenu em:

```txt
Configurações > Impressão e impressoras
```

Permite:

- detectar impressoras instaladas no Windows/Linux;
- escolher impressora padrão;
- escolher impressora de cupom/caixa;
- escolher impressora de relatório;
- escolher impressora de etiqueta/opcional;
- configurar impressão silenciosa;
- testar impressão silenciosa.

Configuração salva no app local e também no banco quando a conexão estiver disponível.

Tabela nova:

```txt
printer_settings
```

Rotas novas:

```txt
printers.settings.get
printers.settings.save
```

### Auto-reparo de schema

O servidor já roda a rotina automática ao iniciar:

```txt
validar configuração
criar banco local quando necessário
testar conexão
verificar schema
criar/reparar tabelas e colunas faltantes
garantir admin inicial
abrir pool PostgreSQL
subir WebRTC signaling
```

Isso reduz a necessidade de clicar em vários botões na configuração.

## Atualização: Chat interno, perfil e notificações

Esta versão adiciona uma camada de comunicação interna no Caixa Hub:

- Chat interno reutilizável em todas as telas autenticadas.
- Lista de usuários do sistema dentro do chat.
- Conversas diretas entre usuários.
- Presença online/offline.
- Indicador de “digitando...”.
- Envio de mensagens, emojis e anexos em Base64.
- Tipos aceitos inicialmente: PDF, Word, Excel, TXT, CSV e imagens.
- Editar mensagem própria.
- Apagar mensagem só para mim.
- Apagar mensagem para todos quando o usuário é o autor.
- Mensagem apagada para todos aparece como apagada.
- Mensagem editada fica marcada como editada.
- Notificações nativas do sistema operacional ao receber mensagem.
- Clique na notificação abre/foca o Caixa Hub e direciona para o chat.
- App preparado para rodar em segundo plano no Windows, com tray e opção de minimizar ao fechar.

### Terminal e unidade

O modo Terminal agora pede primeiro apenas os dados de conexão:

- Nome do terminal.
- Local físico/observação.
- IP/host do servidor.
- Porta de sinalização WebRTC.
- Código de pareamento.
- Impressoras locais.

A unidade do terminal é escolhida depois que o WebRTC estabiliza, porque a lista de unidades vem do banco PostgreSQL do servidor.

### Perfil do usuário

Cada usuário tem uma tela própria fora das configurações:

- Foto em Base64.
- Usuário de login.
- E-mail.
- Telefone.
- Bio curta.
- Preferência para aparecer no chat.

O nome oficial fica bloqueado no perfil e deve ser alterado pelo administrador/financeiro em Configurações > Usuários do sistema, preservando auditoria e relatórios.

### Reset de senha

O reset de senha agora abre um modal com campo para digitar a nova senha temporária. O sistema copia a senha para a área de transferência quando possível.

## Atualização: Chat interno avançado

Esta versão inclui melhorias no chat interno reutilizável:

- Presença corrigida: o usuário logado aparece online imediatamente ao entrar no sistema.
- Lista de usuários mostra o próprio usuário como "você" e online.
- Indicador de mensagens não lidas no botão flutuante e no cabeçalho.
- Criação de grupos pelo chat, escolhendo nome e participantes.
- Emoji picker interno com várias categorias.
- Mensagens com visual melhorado, edição, exclusão só para mim e exclusão para todos.
- Anexos com suporte a PDF, Word, Excel, TXT, CSV, imagens e vídeos.
- Prévia em tela por cima para imagens e vídeos, com botão de download.
- Notificações nativas continuam integradas ao fluxo do chat.

Rotas novas:

- chat.groups.create
- chat.groups.members.add


## Atualização: Caixa da Unidade avançado

Esta versão inicia a camada operacional do **Caixa da Unidade**.

### Principais regras implementadas

- O caixa é vinculado à **unidade**, não ao usuário.
- Ao entrar na tela, o sistema pede/usa a unidade de trabalho do terminal.
- O sistema verifica o caixa do dia automaticamente.
- Ao abrir caixa, gera:
  - código único (`cash_code`);
  - assinatura de abertura;
  - hash de integridade.
- O caixa registra:
  - quem abriu;
  - horário de abertura;
  - unidade;
  - saldo inicial;
  - lançamentos;
  - quem fechou;
  - horário de fechamento;
  - valor contado na gaveta;
  - diferença de caixa.
- O operador pode editar/apagar lançamentos enquanto o caixa está aberto ou reaberto.
- Ao fechar, o sistema:
  - assina o caixa;
  - recalcula integridade;
  - cria ajuste automático de sobra/falta de caixa;
  - coloca o caixa em fila para futura integração com Caixa Geral e DRE.
- Reabertura exige justificativa e respeita janela de 7 dias.
- Tudo gera auditoria.

### Tabelas novas/preparadas

- `unit_cash_integrity_events`
- `cash_integration_queue`

### Colunas novas/preparadas

- `unit_cashes.cash_code`
- `unit_cashes.opening_signature`
- `unit_cashes.closing_signature`
- `unit_cashes.integrity_hash`
- `unit_cashes.expected_before_close_cents`
- `unit_cashes.general_cash_status`
- `unit_cashes.dre_status`
- `unit_cash_entries.entry_code`
- `unit_cash_entries.entry_kind`
- `unit_cash_entries.affects_dre`
- `unit_cash_entries.affects_general_cash`


## Atualização — Caixa da Unidade UX v3

- Removido histórico recente da tela Caixa da Unidade. Histórico será tratado em tela própria.
- Tela Caixa da Unidade agora mostra somente o caixa aberto/carregado e seus lançamentos.
- Fechamento do caixa foi movido para modal, aberto pelo botão “Fechar caixa”.
- Detalhes técnicos, assinaturas, integridade e preparação Caixa Geral/DRE foram movidos para modal “Detalhes”.
- Interface do caixa foi simplificada com cards, tabela central e ações objetivas.
- Data do caixa agora aparece formatada em pt-BR, evitando visual bruto na operação.

## Ajuste Caixa da Unidade — gaveta física x banco/cartões

Nesta versão, o Caixa da Unidade separa o cálculo de gaveta física dos recebimentos que vão para banco/cartões.

- Dinheiro, saldo anterior, sangria, pagamentos em dinheiro e transferências físicas afetam a gaveta.
- Pix, cartão de débito e cartão de crédito registram entrada operacional, mas não aumentam a gaveta esperada.
- O fechamento compara o valor contado apenas com a gaveta esperada.
- Se a gaveta esperada ficar negativa, o fechamento é bloqueado até corrigir as entradas/saídas. O sistema não converte caixa negativo em sobra automática.
- Códigos de caixa e lançamentos agora usam data normalizada no padrão YYYYMMDD.
