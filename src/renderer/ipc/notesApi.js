export function createNotesApi(win = window) {
  const api = (win && win.notesAPI) || null;

  function required(fnName) {
    throw new Error(`notesAPI.${fnName} is not available`);
  }

  return {
    // config/root
    getRootPath: api && api.getRootPath ? () => api.getRootPath() : () => required('getRootPath'),
    setRootPath: api && api.setRootPath ? (p) => api.setRootPath(p) : () => required('setRootPath'),
    selectFolder: api && api.selectFolder ? () => api.selectFolder() : () => required('selectFolder'),
    getSupabaseConfig: api && api.getSupabaseConfig ? () => api.getSupabaseConfig() : () => required('getSupabaseConfig'),
    setSupabaseConfig: api && api.setSupabaseConfig ? (opts) => api.setSupabaseConfig(opts) : () => required('setSupabaseConfig'),

    // groups
    listGroups: api && api.listGroups ? () => api.listGroups() : () => required('listGroups'),
    createGroup: api && api.createGroup ? (name, parentPath) => api.createGroup(name, parentPath) : () => required('createGroup'),
    renameGroup: api && api.renameGroup ? (oldPath, newPath) => api.renameGroup(oldPath, newPath) : () => required('renameGroup'),
    deleteGroup: api && api.deleteGroup ? (groupPath) => api.deleteGroup(groupPath) : () => required('deleteGroup'),
    getGroupFileTemplate: api && api.getGroupFileTemplate ? (group) => api.getGroupFileTemplate(group) : () => required('getGroupFileTemplate'),
    setGroupFileTemplate: api && api.setGroupFileTemplate ? (group, template) => api.setGroupFileTemplate(group, template) : () => required('setGroupFileTemplate'),

    // notes
    listNotes: api && api.listNotes ? (group) => api.listNotes(group) : () => required('listNotes'),
    readNote: api && api.readNote ? (group, fileName) => api.readNote(group, fileName) : () => required('readNote'),
    createNote: api && api.createNote ? (group, title) => api.createNote(group, title) : () => required('createNote'),
    saveNote: api && api.saveNote ? (group, fileName, content) => api.saveNote(group, fileName, content) : () => required('saveNote'),
    renameNote: api && api.renameNote ? (group, oldFileName, newFileName) => api.renameNote(group, oldFileName, newFileName) : () => required('renameNote'),
    deleteNote: api && api.deleteNote ? (group, fileName) => api.deleteNote(group, fileName) : () => required('deleteNote'),
    savePastedImage: api && api.savePastedImage ? (group, base64) => api.savePastedImage(group, base64) : () => required('savePastedImage'),

    // board
    loadBoard: api && api.loadBoard ? (group) => api.loadBoard(group) : () => required('loadBoard'),
    saveBoard: api && api.saveBoard ? (group, data) => api.saveBoard(group, data) : () => required('saveBoard'),
    loadAllBoards: api && api.loadAllBoards ? () => api.loadAllBoards() : () => required('loadAllBoards'),

    // ai
    aiImprove: api && api.aiImprove ? (opts) => api.aiImprove(opts) : () => required('aiImprove'),
    aiGenerate: api && api.aiGenerate ? (opts) => api.aiGenerate(opts) : () => required('aiGenerate'),
    getAIConfig: api && api.getAIConfig ? () => api.getAIConfig() : () => required('getAIConfig'),
    setAIConfig: api && api.setAIConfig ? (opts) => api.setAIConfig(opts) : () => required('setAIConfig'),
    testAIConnection: api && api.testAIConnection ? (opts) => api.testAIConnection(opts) : () => required('testAIConnection'),

    // vault
    vaultIsUnlocked: api && api.vaultIsUnlocked ? () => api.vaultIsUnlocked() : () => required('vaultIsUnlocked'),
    vaultUnlock: api && api.vaultUnlock ? (masterPassword) => api.vaultUnlock(masterPassword) : () => required('vaultUnlock'),
    vaultLock: api && api.vaultLock ? () => api.vaultLock() : () => required('vaultLock'),
    vaultListEntries: api && api.vaultListEntries ? (groupPath) => api.vaultListEntries(groupPath) : () => required('vaultListEntries'),
    vaultUpsertEntry: api && api.vaultUpsertEntry ? (groupPath, entry) => api.vaultUpsertEntry(groupPath, entry) : () => required('vaultUpsertEntry'),
    vaultDeleteEntry: api && api.vaultDeleteEntry ? (groupPath, entryId) => api.vaultDeleteEntry(groupPath, entryId) : () => required('vaultDeleteEntry'),

    // misc
    onOpenExternalFile: api && api.onOpenExternalFile ? (cb) => api.onOpenExternalFile(cb) : () => required('onOpenExternalFile'),
  };
}

