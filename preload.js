const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('caixaHub', {
  config: {
    get: () => ipcRenderer.invoke('config:get'),
    save: (patch) => ipcRenderer.invoke('config:save', patch),
    reset: () => ipcRenderer.invoke('config:reset')
  },
  app: {
    paths: () => ipcRenderer.invoke('app:paths'),
    environment: () => ipcRenderer.invoke('app:environment')
  },
  printers: {
    list: () => ipcRenderer.invoke('printer:list'),
    test: (options) => ipcRenderer.invoke('printer:test', options)
  },
  notifications: {
    show: (options) => ipcRenderer.invoke('notify:show', options),
    onChatOpen: (handler) => ipcRenderer.on('chat:open-from-notification', (_event, payload) => handler(payload)),
    onQuickReplySubmit: (handler) => ipcRenderer.on('chat:quick-reply-submit', (_event, payload) => handler(payload))
  },
  background: {
    apply: (options) => ipcRenderer.invoke('background:apply', options)
  },
  drive: {
    status: () => ipcRenderer.invoke('drive:status'),
    prepare: (options) => ipcRenderer.invoke('drive:prepare', options),
    open: (targetPath) => ipcRenderer.invoke('drive:open', targetPath)
  },
  browserGuard: {
    bridgeStatus: () => ipcRenderer.invoke('browser-guard:bridge-status'),
    bridgeStart: (options) => ipcRenderer.invoke('browser-guard:bridge-start', options),
    bridgeStop: () => ipcRenderer.invoke('browser-guard:bridge-stop')
  },
  db: {
    test: (dbConfig) => ipcRenderer.invoke('db:test', dbConfig),
    create: (dbConfig) => ipcRenderer.invoke('db:create', dbConfig),
    migrate: (dbConfig) => ipcRenderer.invoke('db:migrate', dbConfig),
    setupAll: (dbConfig, options) => ipcRenderer.invoke('db:setupAll', dbConfig, options),
    connect: (dbConfig) => ipcRenderer.invoke('db:connect', dbConfig),
    disconnect: () => ipcRenderer.invoke('db:disconnect'),
    status: () => ipcRenderer.invoke('db:status'),
    schemaStatus: (dbConfig) => ipcRenderer.invoke('db:schemaStatus', dbConfig),
    validate: (dbConfig) => ipcRenderer.invoke('db:validate', dbConfig)
  },
  server: {
    start: (serverConfig) => ipcRenderer.invoke('server:start', serverConfig),
    stop: () => ipcRenderer.invoke('server:stop'),
    status: () => ipcRenderer.invoke('server:status')
  },
  rpc: (envelope) => ipcRenderer.invoke('rpc:call', envelope)
});
