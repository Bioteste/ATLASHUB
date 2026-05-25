const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('quickReply', {
  onInit: (handler) => ipcRenderer.on('quick-reply:init', (_event, payload) => handler(payload)),
  send: (text) => ipcRenderer.invoke('quick-reply:send', text),
  open: () => ipcRenderer.invoke('quick-reply:open'),
  close: () => ipcRenderer.invoke('quick-reply:close')
});
