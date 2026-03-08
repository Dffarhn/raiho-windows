const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('flyingNoteAPI', {
  onInitialData: (callback) => {
    ipcRenderer.on('flying-note:init', (_e, data) => {
      callback(data);
    });
  },
  save: (group, fileName, content) => ipcRenderer.invoke('flying-note:save', { group, fileName, content }),
  closeWindow: () => ipcRenderer.send('flying-note:close'),
});
