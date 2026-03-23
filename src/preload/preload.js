const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('notesAPI', {
  getRootPath: () => ipcRenderer.invoke('config:getRootPath'),
  setRootPath: (p) => ipcRenderer.invoke('config:setRootPath', p),
  getSupabaseConfig: () => ipcRenderer.invoke('config:getSupabase'),
  setSupabaseConfig: (opts) => ipcRenderer.invoke('config:setSupabase', opts),
  selectFolder: () => ipcRenderer.invoke('dialog:selectFolder'),
  listGroups: () => ipcRenderer.invoke('groups:list'),
  createGroup: (name, parentPath) => ipcRenderer.invoke('groups:create', { name, parentPath }),
  renameGroup: (oldPath, newPath) => ipcRenderer.invoke('groups:rename', { oldPath, newPath }),
  deleteGroup: (groupPath) => ipcRenderer.invoke('groups:delete', { path: groupPath }),
  listNotes: (group) => ipcRenderer.invoke('notes:list', { group }),
  readNote: (group, fileName) => ipcRenderer.invoke('notes:read', { group, fileName }),
  createNote: (group, title) => ipcRenderer.invoke('notes:create', { group, title }),
  saveNote: (group, fileName, content) => ipcRenderer.invoke('notes:save', { group, fileName, content }),
  renameNote: (group, oldFileName, newFileName) =>
    ipcRenderer.invoke('notes:rename', { group, oldFileName, newFileName }),
  deleteNote: (group, fileName) => ipcRenderer.invoke('notes:delete', { group, fileName }),
  savePastedImage: (group, base64) => ipcRenderer.invoke('notes:savePastedImage', { group, base64 }),
  getGroupFileTemplate: (group) => ipcRenderer.invoke('config:getGroupFileTemplate', group),
  setGroupFileTemplate: (group, template) => ipcRenderer.invoke('config:setGroupFileTemplate', { groupName: group, template }),
  loadBoard: (group) => ipcRenderer.invoke('board:load', { group }),
  saveBoard: (group, data) => ipcRenderer.invoke('board:save', { group, data }),
  loadAllBoards: () => ipcRenderer.invoke('board:loadAll'),
  getAIConfig: () => ipcRenderer.invoke('ai:getConfig'),
  setAIConfig: (opts) => ipcRenderer.invoke('ai:setConfig', opts),
  testAIConnection: (opts) => ipcRenderer.invoke('ai:testConnection', opts),
  aiImprove: (opts) => ipcRenderer.invoke('ai:improve', opts && typeof opts === 'object' ? opts : { text: opts }),
  aiGenerate: (opts) => ipcRenderer.invoke('ai:generate', opts && typeof opts === 'object' ? opts : { prompt: opts }),
  vaultIsUnlocked: () => ipcRenderer.invoke('vault:isUnlocked'),
  vaultUnlock: (masterPassword) => ipcRenderer.invoke('vault:unlock', { masterPassword }),
  vaultLock: () => ipcRenderer.invoke('vault:lock'),
  vaultListEntries: (groupPath) => ipcRenderer.invoke('vault:listEntries', { groupPath }),
  vaultUpsertEntry: (groupPath, entry) => ipcRenderer.invoke('vault:upsertEntry', { groupPath, entry }),
  vaultDeleteEntry: (groupPath, entryId) => ipcRenderer.invoke('vault:deleteEntry', { groupPath, entryId }),
  onOpenExternalFile: (callback) => ipcRenderer.on('open-external-file', (_, data) => callback(data)),
});

contextBridge.exposeInMainWorld('flyingNoteAPI', {
  openFlyingNote: (group, fileName, content, theme) =>
    ipcRenderer.invoke('flying-note:open', { group, fileName, content, theme }),
  onFlyingNoteClosed: (callback) => ipcRenderer.on('flying-note:closed', () => callback()),
});

contextBridge.exposeInMainWorld('windowAPI', {
  isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  toggleMaximize: () => ipcRenderer.invoke('window:toggleMaximize'),
  minimize: () => ipcRenderer.invoke('window:minimize'),
  close: () => ipcRenderer.invoke('window:close'),
  onMaximizeChange: (callback) => {
    ipcRenderer.on('window-maximize-changed', (_, isMaximized) => callback(isMaximized));
  },
});
