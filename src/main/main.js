const { app, BrowserWindow, ipcMain, dialog, Menu, protocol, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// Windows: pindahkan jendela ke virtual desktop yang sedang aktif saat dipanggil
let moveWindowToCurrentDesktop = null;
if (process.platform === 'win32') {
  try {
    const vd = require('virtual-desktop-win');
    if (vd && typeof vd.moveWindowToCurrentDesktop === 'function') {
      moveWindowToCurrentDesktop = vd.moveWindowToCurrentDesktop;
    }
  } catch (_) {}
}
function ensureWindowOnCurrentDesktop(win) {
  if (win && !win.isDestroyed() && moveWindowToCurrentDesktop) {
    try {
      const handle = win.getNativeWindowHandle();
      if (handle && handle.length >= 4) moveWindowToCurrentDesktop(handle);
    } catch (_) {}
  }
}

let mainWindow;
let flyingNoteWindow = null;
let flyingNotePending = null; // { group, fileName, content } sent after flying window loads
let pendingFileToOpen = null;

const SUPPORTED_EXT = [
  '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs',
  '.html', '.htm', '.xhtml', '.css', '.scss', '.sass', '.less',
  '.json', '.jsonc', '.yaml', '.yml', '.toml', '.xml', '.env',
  '.md', '.markdown', '.rst', '.txt', '.text',
  '.py', '.rb', '.php', '.sh', '.bash', '.zsh', '.ps1', '.bat', '.cmd',
  '.c', '.h', '.cpp', '.hpp', '.cc', '.cxx', '.cs', '.java', '.kt', '.kts',
  '.go', '.rs', '.swift', '.sql', '.graphql', '.gql',
  '.vue', '.svelte', '.ini', '.cfg', '.conf', '.log',
];

function parseOpenFileFromArgv(argv) {
  if (!argv || argv.length < 2) return null;
  for (let i = 1; i < argv.length; i++) {
    const p = argv[i];
    if (typeof p !== 'string') continue;
    const ext = path.extname(p).toLowerCase();
    if (SUPPORTED_EXT.includes(ext) && fs.existsSync(p) && fs.statSync(p).isFile()) {
      try {
        const content = fs.readFileSync(p, 'utf8');
        return { content, name: path.basename(p), path: p };
      } catch (_) {
        return null;
      }
    }
  }
  return null;
}

const CONFIG_FILENAME = 'config.json';

function getConfigPath() {
  return path.join(app.getPath('userData'), CONFIG_FILENAME);
}

function getDefaultConfig() {
  return {
    rootPath: null,
    groupSettings: {},
    aiConfig: getDefaultAIConfig(),
    supabaseUrl: 'https://mjgoqvpqwgwicrkbidyj.supabase.co',
    supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1qZ29xdnBxd2d3aWNya2JpZHlqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI0MDg1ODMsImV4cCI6MjA3Nzk4NDU4M30.XHw8qnxUsrc8picYeAtRo2LUrL45QNMEg32eAXHn2so"

  };
}

function loadConfig() {
  const configPath = getConfigPath();
  try {
    const data = fs.readFileSync(configPath, 'utf-8');
    const config = JSON.parse(data);
    if (!config.groupSettings) config.groupSettings = {};
    if (!config.aiConfig) config.aiConfig = getDefaultAIConfig();
    else config.aiConfig = { ...getDefaultAIConfig(), ...config.aiConfig, providers: { ...getDefaultAIConfig().providers, ...(config.aiConfig.providers || {}) } };
    config.supabaseUrl = config.supabaseUrl || '';
    config.supabaseAnonKey = config.supabaseAnonKey || '';
    return config;
  } catch {
    const defaultConfig = getDefaultConfig();
    try {
      const userDataDir = path.dirname(configPath);
      if (!fs.existsSync(userDataDir)) fs.mkdirSync(userDataDir, { recursive: true });
      saveConfig(defaultConfig);
    } catch (_) {}
    return defaultConfig;
  }
}

function getDefaultAIConfig() {
  return {
    currentProvider: 'openai',
    providers: {
      openai: { apiKey: '', model: 'gpt-4o-mini' },
      gemini: { apiKey: '', model: 'gemini-1.5-flash' },
      claude: { apiKey: '', model: 'claude-3-5-haiku-20241022' },
    },
  };
}

function getGroupFileTemplate(groupName) {
  const config = loadConfig();
  return (config.groupSettings && config.groupSettings[groupName] && config.groupSettings[groupName].nextFileTemplate) || null;
}

function setGroupFileTemplate(groupName, template) {
  const config = loadConfig();
  if (!config.groupSettings) config.groupSettings = {};
  if (!template || !template.trim()) {
    if (config.groupSettings[groupName]) delete config.groupSettings[groupName].nextFileTemplate;
    if (config.groupSettings[groupName] && Object.keys(config.groupSettings[groupName]).length === 0) delete config.groupSettings[groupName];
  } else {
    if (!config.groupSettings[groupName]) config.groupSettings[groupName] = {};
    config.groupSettings[groupName].nextFileTemplate = template.trim();
  }
  saveConfig(config);
}

function saveConfig(config) {
  const configPath = getConfigPath();
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
}

function slugify(str) {
  return str
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function sanitizeGroupName(str) {
  return str
    .trim()
    .replace(/[/\\:*?"<>|]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'group';
}

function getAppIconPath() {
  const appRoot = app.getAppPath();
  const candidates = [
    path.join(appRoot, 'assets', 'logo.ico'),
    path.join(appRoot, 'assets', 'Logo.png'),
    path.join(__dirname, '../../assets/logo.ico'),
    path.join(process.cwd(), 'assets', 'logo.ico'),
    path.join(__dirname, '../../assets/Logo.png'),
    path.join(process.cwd(), 'assets', 'Logo.png'),
  ];
  if (app.isPackaged) {
    const appPath = app.getAppPath();
    const resPath = process.resourcesPath || '';
    const asarDir = path.join(resPath, 'app.asar');
    const unpackedDir = path.join(resPath, 'app.asar.unpacked');
    candidates.unshift(
      path.join(appPath, 'assets', 'logo.ico'),
      path.join(appPath, 'assets', 'Logo.png'),
      path.join(unpackedDir, 'assets', 'logo.ico'),
      path.join(unpackedDir, 'assets', 'Logo.png'),
      path.join(asarDir, 'assets', 'logo.ico'),
      path.join(asarDir, 'assets', 'Logo.png'),
      path.join(resPath, 'app.asar', 'assets', 'logo.ico'),
      path.join(resPath, 'app.asar', 'assets', 'Logo.png')
    );
  }
  for (const p of candidates) {
    try {
      if (p && fs.existsSync(p)) return p;
    } catch (_) {}
  }
  return null;
}

function applyWindowIcon(win) {
  const iconPath = getAppIconPath();
  if (!iconPath || !win || win.isDestroyed()) return;
  const img = nativeImage.createFromPath(iconPath);
  if (!img.isEmpty()) {
    win.setIcon(img);
  }
}

function createWindow() {
  const iconPath = getAppIconPath();
  const winIcon = iconPath ? nativeImage.createFromPath(iconPath) : null;
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    frame: false,
    title: 'Raiho',
    icon: winIcon && !winIcon.isEmpty() ? winIcon : undefined,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  applyWindowIcon(mainWindow);

  mainWindow.once('ready-to-show', () => {
    applyWindowIcon(mainWindow);
    mainWindow.maximize();
    mainWindow.show();
  });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  mainWindow.webContents.once('did-finish-load', () => {
    if (!app.isPackaged) {
      mainWindow.webContents.openDevTools();
    }
    if (pendingFileToOpen && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('open-external-file', pendingFileToOpen);
      pendingFileToOpen = null;
    }
  });

  mainWindow.on('maximize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window-maximize-changed', true);
    }
  });
  mainWindow.on('unmaximize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window-maximize-changed', false);
    }
  });
}

function createFlyingNoteWindow() {
  if (flyingNoteWindow && !flyingNoteWindow.isDestroyed()) {
    return flyingNoteWindow;
  }
  const preloadPath = path.join(__dirname, '../preload/preload-flying.js');
  flyingNoteWindow = new BrowserWindow({
    width: 380,
    height: 320,
    minWidth: 280,
    minHeight: 200,
    show: false,
    frame: false,
    alwaysOnTop: true,
    title: 'Raiho — Flying Note',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  applyWindowIcon(flyingNoteWindow);

  flyingNoteWindow.on('closed', () => {
    flyingNoteWindow = null;
    if (mainWindow && !mainWindow.isDestroyed()) {
      ensureWindowOnCurrentDesktop(mainWindow);
      mainWindow.show();
      mainWindow.focus();
      mainWindow.webContents.send('flying-note:closed');
    }
  });

  flyingNoteWindow.loadFile(path.join(__dirname, '../renderer/flying-note.html'));

  flyingNoteWindow.webContents.once('did-finish-load', () => {
    if (flyingNotePending && flyingNoteWindow && !flyingNoteWindow.isDestroyed()) {
      flyingNoteWindow.webContents.send('flying-note:init', flyingNotePending);
      flyingNotePending = null;
    }
    if (flyingNoteWindow && !flyingNoteWindow.isDestroyed()) {
      ensureWindowOnCurrentDesktop(flyingNoteWindow);
      flyingNoteWindow.show();
      flyingNoteWindow.focus();
    }
  });

  return flyingNoteWindow;
}

app.whenReady().then(() => {
  app.setName('Raiho');
  if (process.platform === 'win32') {
    try {
      app.setAppUserModelId('com.raiho.app');
    } catch (_) {}
  }
  pendingFileToOpen = parseOpenFileFromArgv(process.argv);

  const gotLock = app.requestSingleInstanceLock();
  if (!gotLock) {
    app.quit();
    return;
  }
  app.on('second-instance', (_e, argv) => {
    pendingFileToOpen = parseOpenFileFromArgv(argv);
    if (mainWindow) {
      ensureWindowOnCurrentDesktop(mainWindow);
      mainWindow.show();
      mainWindow.focus();
      if (pendingFileToOpen) {
        mainWindow.webContents.send('open-external-file', pendingFileToOpen);
        pendingFileToOpen = null;
      }
    }
  });


  Menu.setApplicationMenu(null);

  protocol.registerFileProtocol('note-asset', (request, callback) => {
    const config = loadConfig();
    const rootPath = config.rootPath;
    if (!rootPath) return callback({ error: -2 });
    try {
      const u = new URL(request.url);
      // Support nested group paths by encoding "/" as "~" in hostname.
      // Backward compatible with old format: note-asset://Example/images/foo.png
      const group = decodeURIComponent(u.hostname || '').replace(/~/g, '/');
      const subPath = (u.pathname || '').replace(/^\//, '');
      if (!group || !subPath) return callback({ error: -2 });
      const fullPath = path.join(rootPath, group, subPath);
      callback({ path: fullPath });
    } catch {
      callback({ error: -2 });
    }
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// --- Config IPC ---
ipcMain.handle('window:isMaximized', () => {
  return mainWindow && !mainWindow.isDestroyed() && mainWindow.isMaximized();
});
ipcMain.handle('window:toggleMaximize', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
  return mainWindow.isMaximized();
});
ipcMain.handle('window:minimize', () => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize();
});
ipcMain.handle('window:close', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.hide();
    setImmediate(() => {
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
    });
  }
});

ipcMain.handle('config:getRootPath', () => {
  const config = loadConfig();
  return config.rootPath;
});

ipcMain.handle('config:getGroupFileTemplate', (_, groupName) => {
  return getGroupFileTemplate(groupName);
});

ipcMain.handle('config:setGroupFileTemplate', (_, { groupName, template }) => {
  setGroupFileTemplate(groupName, template);
});

function getProjectConfigPath() {
  return path.join(app.getAppPath(), 'config', CONFIG_FILENAME);
}

function loadSupabaseFromProjectConfig() {
  const projectConfigPath = getProjectConfigPath();
  try {
    if (fs.existsSync(projectConfigPath)) {
      const data = fs.readFileSync(projectConfigPath, 'utf-8');
      const parsed = JSON.parse(data);
      return {
        supabaseUrl: (parsed.supabaseUrl && String(parsed.supabaseUrl).trim()) || '',
        supabaseAnonKey: (parsed.supabaseAnonKey && String(parsed.supabaseAnonKey).trim()) || '',
      };
    }
  } catch (_) {}
  return { supabaseUrl: '', supabaseAnonKey: '' };
}

ipcMain.handle('config:getSupabase', () => {
  const config = loadConfig();
  let supabaseUrl = process.env.RAIHO_SUPABASE_URL || config.supabaseUrl || '';
  let supabaseAnonKey = process.env.RAIHO_SUPABASE_ANON_KEY || config.supabaseAnonKey || '';
  if (!supabaseUrl || !supabaseAnonKey) {
    const fromProject = loadSupabaseFromProjectConfig();
    if (fromProject.supabaseUrl) supabaseUrl = supabaseUrl || fromProject.supabaseUrl;
    if (fromProject.supabaseAnonKey) supabaseAnonKey = supabaseAnonKey || fromProject.supabaseAnonKey;
  }
  return { supabaseUrl, supabaseAnonKey };
});

ipcMain.handle('config:setSupabase', (_, { supabaseUrl, supabaseAnonKey }) => {
  const config = loadConfig();
  if (typeof supabaseUrl === 'string') config.supabaseUrl = supabaseUrl;
  if (typeof supabaseAnonKey === 'string') config.supabaseAnonKey = supabaseAnonKey;
  saveConfig(config);
  return true;
});

const EXAMPLE_GROUP_NAME = 'Example';

function injectExampleGroupIfNeeded(rootPath) {
  const examplePath = path.join(rootPath, EXAMPLE_GROUP_NAME);
  if (fs.existsSync(examplePath)) return;
  try {
    fs.mkdirSync(examplePath, { recursive: true });
    const dir = examplePath;

    const imagesDir = path.join(dir, 'images');
    fs.mkdirSync(imagesDir, { recursive: true });
    const logoDest = path.join(imagesDir, 'logo.png');
    const logoSource = path.join(__dirname, '../../assets/Logo.png');
    const logoSourceAlt = path.join(__dirname, '../../assets/logo.png');
    if (fs.existsSync(logoSource)) {
      fs.copyFileSync(logoSource, logoDest);
    } else if (fs.existsSync(logoSourceAlt)) {
      fs.copyFileSync(logoSourceAlt, logoDest);
    }

    const logoImg = fs.existsSync(logoDest)
      ? '<p><img src="note-asset://Example/images/logo.png" alt="Raiho" class="editor-pasted-image" style="max-width: 100%; height: auto;" /></p>'
      : '';

    const welcomeContent = [
      '<div>',
      logoImg,
      '<h2>Selamat datang di Raiho</h2>',
      '<p>Grup <strong>Example</strong> ini berisi contoh fitur. Anda bisa menghapus grup ini kapan saja.</p>',
      '<h3>Fitur yang bisa Anda coba</h3>',
      '<ul>',
      '<li><strong>Board</strong> — Tab "Board" di panel Notes untuk kanban (Backlog, In Progress, Review, Done). Atau tulis blok <code>[board]</code> ... <code>[/board]</code> di note lalu klik "→ Board".</li>',
      '<li><strong>Gambar</strong> — Paste gambar (Ctrl+V) di dalam note.</li>',
      '<li><strong>Highlight</strong> — Pilih teks lalu klik tombol H untuk memberi warna.</li>',
      '<li><strong>Workflow</strong> — Klik tombol Workflow untuk menggambar diagram (Start, End, Gate, Task).</li>',
      '<li><strong>AI</strong> — Atur API key di Pengaturan → AI, lalu gunakan tombol Perbaiki / Generate di toolbar.</li>',
      '</ul></div>',
    ].join('');

    const boardDemoContent = [
      '<div><p>Contoh konversi note ke board:</p>',
      '<p>Tandai daftar task dengan blok di bawah ini, lalu klik tombol <strong>→ Board</strong> di toolbar.</p>',
      '<p>[board]<br>Task contoh satu<br>Task contoh dua<br>[/board]</p></div>',
    ].join('');

    const notes = [
      { name: 'Selamat-datang.md', content: welcomeContent },
      { name: 'Contoh-Board.md', content: boardDemoContent },
    ];
    notes.forEach(({ name: fileName, content }) => {
      fs.writeFileSync(path.join(dir, fileName), content, 'utf-8');
    });

    const boardDir = path.join(dir, 'board');
    fs.mkdirSync(boardDir, { recursive: true });
    const exampleBoard = {
      columns: [
        { id: 'backlog', title: 'Backlog', tasks: [{ id: 'ex-1', title: 'Contoh task dari Example', description: 'Pindahkan ke In Progress atau Done', createdAt: new Date().toISOString() }] },
        { id: 'in-progress', title: 'In Progress', tasks: [] },
        { id: 'review', title: 'Review', tasks: [] },
        { id: 'done', title: 'Done', tasks: [] },
      ],
    };
    fs.writeFileSync(path.join(boardDir, 'board.json'), JSON.stringify(exampleBoard, null, 2), 'utf-8');
  } catch (err) {
    console.error('injectExampleGroup:', err);
  }
}

ipcMain.handle('config:setRootPath', async (_, newPath) => {
  if (!newPath || typeof newPath !== 'string') return false;
  const normalized = path.normalize(newPath);
  try {
    if (!fs.existsSync(normalized)) {
      fs.mkdirSync(normalized, { recursive: true });
    }
    const config = loadConfig();
    config.rootPath = normalized;
    saveConfig(config);
    injectExampleGroupIfNeeded(normalized);
    return true;
  } catch (err) {
    console.error(err);
    return false;
  }
});

// AI handlers: lazy-loaded on first use to save memory
ipcMain.handle('ai:getConfig', () => {
  const ai = require('./ai');
  return ai.getConfig(loadConfig);
});
ipcMain.handle('ai:setConfig', (_, payload) => {
  const ai = require('./ai');
  ai.setConfig(loadConfig, saveConfig, payload);
});
ipcMain.handle('ai:improve', (_, payload) => {
  const ai = require('./ai');
  return ai.runImprove(loadConfig, payload);
});
ipcMain.handle('ai:generate', (_, payload) => {
  const ai = require('./ai');
  return ai.runGenerate(loadConfig, payload);
});
ipcMain.handle('ai:testConnection', (_, opts) => {
  const ai = require('./ai');
  return ai.testConnection(opts.provider, opts.apiKey, opts.model);
});

ipcMain.handle('dialog:selectFolder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Select notes root folder',
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

// --- Groups IPC ---
const RESERVED_GROUP_DIRS = new Set(['board', 'images', '.raiho']);

function normalizeGroupPath(input) {
  if (!input || typeof input !== 'string') return '';
  return input
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')
    .replace(/\/{2,}/g, '/')
    .trim();
}

function isSafeRelativePath(p) {
  if (!p || typeof p !== 'string') return false;
  if (path.isAbsolute(p)) return false;
  const parts = p.replace(/\\/g, '/').split('/').filter(Boolean);
  if (parts.length === 0) return false;
  if (parts.some((seg) => seg === '.' || seg === '..')) return false;
  if (parts.some((seg) => RESERVED_GROUP_DIRS.has(seg))) return false;
  return true;
}

function resolveGroupDir(rootPath, groupPath) {
  const normalized = normalizeGroupPath(groupPath);
  if (!isSafeRelativePath(normalized)) return null;
  const full = path.resolve(rootPath, normalized);
  const rootFull = path.resolve(rootPath);
  if (!full.startsWith(rootFull)) return null;
  return full;
}

function listGroupPathsRecursive(rootPath) {
  const rootFull = path.resolve(rootPath);
  const out = [];
  function walk(absDir, relDir) {
    let entries = [];
    try {
      entries = fs.readdirSync(absDir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (!e.isDirectory()) continue;
      const name = e.name;
      if (RESERVED_GROUP_DIRS.has(name)) continue;
      const rel = relDir ? `${relDir}/${name}` : name;
      const abs = path.join(absDir, name);
      const relNormalized = normalizeGroupPath(rel);
      if (!isSafeRelativePath(relNormalized)) continue;
      out.push(relNormalized);
      // recurse
      walk(abs, relNormalized);
    }
  }
  walk(rootFull, '');
  out.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
  return out;
}

ipcMain.handle('groups:list', () => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !fs.existsSync(rootPath)) return [];
  try {
    return listGroupPathsRecursive(rootPath);
  } catch {
    return [];
  }
});

ipcMain.handle('groups:create', (_, { name, parentPath }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !fs.existsSync(rootPath)) return { ok: false, error: 'No root folder' };
  const safeName = sanitizeGroupName(name);
  const parentNorm = parentPath ? normalizeGroupPath(parentPath) : '';
  if (parentNorm && !isSafeRelativePath(parentNorm)) return { ok: false, error: 'Invalid parent path' };
  const relPath = parentNorm ? `${parentNorm}/${safeName}` : safeName;
  const groupPath = path.join(rootPath, relPath);
  if (fs.existsSync(groupPath)) return { ok: false, error: 'Group already exists' };
  try {
    fs.mkdirSync(groupPath, { recursive: true });
    return { ok: true, name: safeName, path: normalizeGroupPath(relPath) };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('groups:rename', (_, { oldPath, newPath }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !oldPath || !newPath) return { ok: false, error: 'Invalid args' };
  const oldNorm = normalizeGroupPath(oldPath);
  const newNorm = normalizeGroupPath(newPath);
  if (!isSafeRelativePath(oldNorm) || !isSafeRelativePath(newNorm)) return { ok: false, error: 'Invalid path' };
  const oldAbs = path.join(rootPath, oldNorm);
  const newAbs = path.join(rootPath, newNorm);
  if (!fs.existsSync(oldAbs)) return { ok: false, error: 'Group not found' };
  if (oldAbs === newAbs) return { ok: true, path: oldNorm };
  // Prevent moving across parents for now (rename only)
  if (path.dirname(oldAbs) !== path.dirname(newAbs)) return { ok: false, error: 'Rename must stay in same parent' };
  if (fs.existsSync(newAbs)) return { ok: false, error: 'Name already exists' };
  try {
    fs.renameSync(oldAbs, newAbs);
    return { ok: true, path: newNorm };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('groups:delete', (_, { path: groupPath }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !groupPath) return { ok: false, error: 'Invalid args' };
  const abs = resolveGroupDir(rootPath, groupPath);
  if (!abs) return { ok: false, error: 'Invalid group path' };
  if (!fs.existsSync(abs)) return { ok: false, error: 'Group not found' };
  try {
    fs.rmSync(abs, { recursive: true });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

// --- Notes IPC ---
function getNotesDir(rootPath, group) {
  const abs = resolveGroupDir(rootPath, group);
  return abs;
}

ipcMain.handle('notes:list', (_, { group }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !group) return [];
  const dir = getNotesDir(rootPath, group);
  if (!dir || !fs.existsSync(dir)) return [];
  try {
    const files = fs.readdirSync(dir, { withFileTypes: true });
    const notes = files
      .filter((f) => f.isFile() && f.name.endsWith('.md'))
      .map((f) => {
        const fullPath = path.join(dir, f.name);
        const stat = fs.statSync(fullPath);
        const displayName = f.name.replace(/\.md$/, '');
        return { fileName: f.name, displayName, updatedAt: stat.mtimeMs };
      });
    notes.sort((a, b) => b.updatedAt - a.updatedAt);
    return notes;
  } catch {
    return [];
  }
});

ipcMain.handle('notes:read', (_, { group, fileName }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !group || !fileName) return null;
  const dir = getNotesDir(rootPath, group);
  if (!dir) return null;
  const filePath = path.join(dir, fileName);
  if (!fs.existsSync(filePath)) return null;
  try {
    return fs.readFileSync(filePath, 'utf-8');
  } catch {
    return null;
  }
});

function applyFileTemplate(template, title, now) {
  const dateStr = now.toISOString().slice(0, 10);
  const timeStr = now.toISOString().slice(11, 19).replace(/:/g, '-');
  const n = String(Date.now());
  const titleSlug = title && title.trim() ? slugify(title) : '';
  return template
    .replace(/\{date\}/gi, dateStr)
    .replace(/\{time\}/gi, timeStr)
    .replace(/\{n\}/gi, n)
    .replace(/\{title\}/gi, titleSlug)
    .replace(/[/\\:*?"<>|]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'Note';
}

ipcMain.handle('notes:create', (_, { group, title }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !group) return { ok: false, error: 'Invalid group' };
  const dir = getNotesDir(rootPath, group);
  if (!dir || !fs.existsSync(dir)) return { ok: false, error: 'Group folder not found' };

  const now = new Date();
  const timestamp = now.toISOString().slice(0, 19).replace(/T/, '-').replace(/:/g, '-');
  let fileName;
  let initialContent = '';
  const customTemplate = getGroupFileTemplate(group);

  if (customTemplate) {
    const base = applyFileTemplate(customTemplate, title, now);
    fileName = base.endsWith('.md') ? base : base + '.md';
  } else if (title && title.trim()) {
    const slug = slugify(title);
    fileName = `${slug}-${timestamp}.md`;
  } else {
    fileName = `Note-${timestamp}.md`;
  }

  const filePath = path.join(dir, fileName);
  if (fs.existsSync(filePath)) {
    fileName = (fileName.replace(/\.md$/i, '') + '-' + Date.now() + '.md');
  }

  try {
    fs.writeFileSync(path.join(dir, fileName), initialContent, 'utf-8');
    return { ok: true, fileName, content: initialContent };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('notes:savePastedImage', (_, { group, base64 }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !group) return { ok: false, error: 'Invalid args' };
  const groupDir = getNotesDir(rootPath, group);
  if (!groupDir) return { ok: false, error: 'Invalid group path' };
  const imagesDir = path.join(groupDir, 'images');
  try {
    if (!fs.existsSync(imagesDir)) fs.mkdirSync(imagesDir, { recursive: true });
    const ext = '.png';
    const name = `paste-${Date.now()}${ext}`;
    const filePath = path.join(imagesDir, name);
    const buf = Buffer.from(base64, 'base64');
    fs.writeFileSync(filePath, buf);
    const relativePath = `images/${name}`;
    return { ok: true, relativePath };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('notes:delete', (_, { group, fileName }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !group || !fileName) return { ok: false, error: 'Invalid args' };
  const dir = getNotesDir(rootPath, group);
  if (!dir) return { ok: false, error: 'Invalid group path' };
  const filePath = path.join(dir, fileName);
  if (!fs.existsSync(filePath)) return { ok: false, error: 'File not found' };
  try {
    fs.unlinkSync(filePath);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('notes:save', (_, { group, fileName, content }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !group || !fileName) return false;
  const dir = getNotesDir(rootPath, group);
  if (!dir) return false;
  const filePath = path.join(dir, fileName);
  try {
    fs.writeFileSync(filePath, content, 'utf-8');
    return true;
  } catch {
    return false;
  }
});

// --- Flying Note (always-on-top window for meetings) ---
ipcMain.handle('flying-note:open', (_, { group, fileName, content, theme }) => {
  if (!group || !fileName) return;
  const payload = { group, fileName, content: content || '', theme: theme || 'dark' };
  if (flyingNoteWindow && !flyingNoteWindow.isDestroyed()) {
    flyingNoteWindow.webContents.send('flying-note:init', payload);
    ensureWindowOnCurrentDesktop(flyingNoteWindow);
    flyingNoteWindow.show();
    flyingNoteWindow.focus();
  } else {
    flyingNotePending = payload;
    createFlyingNoteWindow();
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.minimize();
  }
});

ipcMain.on('flying-note:close', () => {
  if (flyingNoteWindow && !flyingNoteWindow.isDestroyed()) {
    flyingNoteWindow.destroy();
    flyingNoteWindow = null;
  }
});

ipcMain.handle('flying-note:save', (_, { group, fileName, content }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !group || !fileName) return false;
  const dir = getNotesDir(rootPath, group);
  if (!dir) return false;
  const filePath = path.join(dir, fileName);
  try {
    fs.writeFileSync(filePath, content, 'utf-8');
    return true;
  } catch {
    return false;
  }
});

ipcMain.handle('notes:rename', (_, { group, oldFileName, newFileName }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !group || !oldFileName || !newFileName) return { ok: false, error: 'Invalid args' };
  const dir = getNotesDir(rootPath, group);
  if (!dir) return { ok: false, error: 'Invalid group path' };
  const safeNew = sanitizeGroupName(newFileName.replace(/\.md$/i, '')).trim() || 'Note';
  const finalNew = safeNew.endsWith('.md') ? safeNew : safeNew + '.md';
  const oldPath = path.join(dir, oldFileName);
  const newPath = path.join(dir, finalNew);
  if (!fs.existsSync(oldPath)) return { ok: false, error: 'File not found' };
  if (oldPath === newPath) return { ok: true, fileName: oldFileName };
  if (fs.existsSync(newPath)) return { ok: false, error: 'Name already exists' };
  try {
    fs.renameSync(oldPath, newPath);
    return { ok: true, fileName: finalNew };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

// --- Board IPC (per-group board.json) ---
const DEFAULT_BOARD = {
  columns: [
    { id: 'backlog', title: 'Backlog', tasks: [] },
    { id: 'in-progress', title: 'In Progress', tasks: [] },
    { id: 'review', title: 'Review', tasks: [] },
    { id: 'done', title: 'Done', tasks: [] },
  ],
};

function getBoardPath(rootPath, group) {
  const dir = resolveGroupDir(rootPath, group);
  if (!dir) return null;
  return path.join(dir, 'board', 'board.json');
}

function ensureBoardDir(rootPath, group) {
  const dir = resolveGroupDir(rootPath, group);
  if (!dir) return null;
  const boardDir = path.join(dir, 'board');
  if (!fs.existsSync(boardDir)) {
    fs.mkdirSync(boardDir, { recursive: true });
  }
  return boardDir;
}

ipcMain.handle('board:load', (_, { group }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !group) return null;
  const boardPath = getBoardPath(rootPath, group);
  if (!boardPath) return null;
  try {
    if (fs.existsSync(boardPath)) {
      const data = fs.readFileSync(boardPath, 'utf-8');
      return JSON.parse(data);
    }
    ensureBoardDir(rootPath, group);
    fs.writeFileSync(boardPath, JSON.stringify(DEFAULT_BOARD, null, 2), 'utf-8');
    return JSON.parse(JSON.stringify(DEFAULT_BOARD));
  } catch {
    return null;
  }
});

ipcMain.handle('board:save', (_, { group, data }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !group || !data) return false;
  const boardPath = getBoardPath(rootPath, group);
  if (!boardPath) return false;
  try {
    ensureBoardDir(rootPath, group);
    fs.writeFileSync(boardPath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch {
    return false;
  }
});

ipcMain.handle('board:loadAll', async () => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !fs.existsSync(rootPath)) return [];
  try {
    const groups = listGroupPathsRecursive(rootPath);
    const result = [];
    for (const groupName of groups) {
      const boardPath = getBoardPath(rootPath, groupName);
      if (!boardPath) continue;
      let board = null;
      try {
        if (fs.existsSync(boardPath)) {
          const data = fs.readFileSync(boardPath, 'utf-8');
          board = JSON.parse(data);
        } else {
          ensureBoardDir(rootPath, groupName);
          fs.writeFileSync(boardPath, JSON.stringify(DEFAULT_BOARD, null, 2), 'utf-8');
          board = JSON.parse(JSON.stringify(DEFAULT_BOARD));
        }
      } catch {
        board = JSON.parse(JSON.stringify(DEFAULT_BOARD));
      }
      result.push({ groupName, board });
    }
    return result;
  } catch {
    return [];
  }
});

// --- Vault IPC (encrypted credentials per group) ---
let vaultSession = {
  unlocked: false,
  masterPassword: null,
  unlockedAt: 0,
};

function vaultIsUnlocked() {
  return !!(vaultSession && vaultSession.unlocked && typeof vaultSession.masterPassword === 'string' && vaultSession.masterPassword.length > 0);
}

function getVaultFilePath(rootPath, groupPath) {
  const dir = resolveGroupDir(rootPath, groupPath);
  if (!dir) return null;
  return path.join(dir, '.raiho', 'vault.enc');
}

function ensureRaihoDirForGroup(rootPath, groupPath) {
  const dir = resolveGroupDir(rootPath, groupPath);
  if (!dir) return null;
  const raihoDir = path.join(dir, '.raiho');
  if (!fs.existsSync(raihoDir)) fs.mkdirSync(raihoDir, { recursive: true });
  return raihoDir;
}

function scryptKey(password, saltBuf) {
  return crypto.scryptSync(password, saltBuf, 32, { N: 1 << 15, r: 8, p: 1 });
}

function decryptVault(payload, password) {
  if (!payload || payload.version !== 1 || payload.kdf !== 'scrypt') throw new Error('Unsupported vault format');
  const salt = Buffer.from(payload.salt, 'base64');
  const iv = Buffer.from(payload.iv, 'base64');
  const tag = Buffer.from(payload.tag, 'base64');
  const ciphertext = Buffer.from(payload.ciphertext, 'base64');
  const key = scryptKey(password, salt);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  decipher.setAAD(Buffer.from('raiho-vault-v1', 'utf8'));
  const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  const parsed = JSON.parse(plain);
  if (!parsed || typeof parsed !== 'object') return { entries: [] };
  if (!Array.isArray(parsed.entries)) parsed.entries = [];
  return parsed;
}

function encryptVault(data, password, saltBuf) {
  const salt = saltBuf || crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = scryptKey(password, salt);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from('raiho-vault-v1', 'utf8'));
  const plaintext = Buffer.from(JSON.stringify(data || { entries: [] }), 'utf8');
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    version: 1,
    kdf: 'scrypt',
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    ciphertext: ciphertext.toString('base64'),
  };
}

function readVaultEntries(rootPath, groupPath) {
  const vaultPath = getVaultFilePath(rootPath, groupPath);
  if (!vaultPath) throw new Error('Invalid group path');
  if (!fs.existsSync(vaultPath)) return { entries: [], _salt: null };
  const raw = fs.readFileSync(vaultPath, 'utf8');
  const payload = JSON.parse(raw);
  const salt = payload && payload.salt ? Buffer.from(payload.salt, 'base64') : null;
  const decoded = decryptVault(payload, vaultSession.masterPassword);
  return { entries: decoded.entries || [], _salt: salt };
}

function writeVaultEntries(rootPath, groupPath, entries, saltBuf) {
  const vaultPath = getVaultFilePath(rootPath, groupPath);
  if (!vaultPath) throw new Error('Invalid group path');
  ensureRaihoDirForGroup(rootPath, groupPath);
  const payload = encryptVault({ entries: Array.isArray(entries) ? entries : [] }, vaultSession.masterPassword, saltBuf || crypto.randomBytes(16));
  fs.writeFileSync(vaultPath, JSON.stringify(payload, null, 2), 'utf8');
  return true;
}

ipcMain.handle('vault:isUnlocked', () => {
  return vaultIsUnlocked();
});

ipcMain.handle('vault:unlock', (_, { masterPassword }) => {
  const p = typeof masterPassword === 'string' ? masterPassword : '';
  if (!p || p.length < 4) return { ok: false, error: 'Master password terlalu pendek' };
  vaultSession = { unlocked: true, masterPassword: p, unlockedAt: Date.now() };
  return { ok: true };
});

ipcMain.handle('vault:lock', () => {
  vaultSession = { unlocked: false, masterPassword: null, unlockedAt: 0 };
  return true;
});

ipcMain.handle('vault:listEntries', (_, { groupPath }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !groupPath) return { ok: false, error: 'Invalid args', entries: [] };
  if (!vaultIsUnlocked()) return { ok: false, error: 'Locked', entries: [] };
  try {
    const { entries } = readVaultEntries(rootPath, groupPath);
    return { ok: true, entries };
  } catch (e) {
    return { ok: false, error: e.message || 'Failed', entries: [] };
  }
});

ipcMain.handle('vault:upsertEntry', (_, { groupPath, entry }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !groupPath || !entry) return { ok: false, error: 'Invalid args' };
  if (!vaultIsUnlocked()) return { ok: false, error: 'Locked' };
  try {
    const { entries, _salt } = readVaultEntries(rootPath, groupPath);
    const next = Array.isArray(entries) ? entries.slice() : [];
    const now = new Date().toISOString();
    const id = entry.id && String(entry.id).trim() ? String(entry.id).trim() : crypto.randomUUID();
    const normalized = {
      id,
      title: entry.title ? String(entry.title).trim() : '',
      username: entry.username ? String(entry.username) : '',
      password: entry.password ? String(entry.password) : '',
      email: entry.email ? String(entry.email) : '',
      url: entry.url ? String(entry.url) : '',
      notes: entry.notes ? String(entry.notes) : '',
      updatedAt: now,
      createdAt: entry.createdAt ? String(entry.createdAt) : now,
    };
    const idx = next.findIndex((e) => e && e.id === id);
    if (idx >= 0) next[idx] = { ...next[idx], ...normalized, createdAt: next[idx].createdAt || normalized.createdAt };
    else next.push(normalized);
    writeVaultEntries(rootPath, groupPath, next, _salt);
    return { ok: true, entry: normalized };
  } catch (e) {
    return { ok: false, error: e.message || 'Failed' };
  }
});

ipcMain.handle('vault:deleteEntry', (_, { groupPath, entryId }) => {
  const config = loadConfig();
  const rootPath = config.rootPath;
  if (!rootPath || !groupPath || !entryId) return { ok: false, error: 'Invalid args' };
  if (!vaultIsUnlocked()) return { ok: false, error: 'Locked' };
  try {
    const { entries, _salt } = readVaultEntries(rootPath, groupPath);
    const next = (entries || []).filter((e) => e && e.id !== entryId);
    writeVaultEntries(rootPath, groupPath, next, _salt);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message || 'Failed' };
  }
});
