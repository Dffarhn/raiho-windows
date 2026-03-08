(function () {
  const state = {
    currentGroup: null,
    currentNoteFileName: null,
    currentNoteContent: null,
    saveTimeoutId: null,
    notesInGroup: [],
    searchQuery: '',
    allTasksSelected: false,
    boardView: false,
    boardData: null,
    boardSortables: [],
    currentGroupIsOnline: false,
    currentGroupId: null,
    currentNoteId: null,
  };

  let aiImproveSelectedInstruction = null;
  let aiGenerateSelectedPrompt = null;

  const DEBOUNCE_MS = 600;

  const rootPrompt = document.getElementById('root-prompt');
  const appEl = document.getElementById('app');
  const groupList = document.getElementById('group-list');
  const noteList = document.getElementById('note-list');
  const noteTitle = document.getElementById('note-title');
  const noteEditor = document.getElementById('note-editor');
  const saveStatus = document.getElementById('save-status');
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const btnSelectRoot = document.getElementById('btn-select-root');
  const btnNewGroup = document.getElementById('btn-new-group');
  const btnNewNote = document.getElementById('btn-new-note');
  const currentGroupLabel = document.getElementById('currentGroupLabel');
  const crumbGroup = document.getElementById('crumb-group');
  const crumbNote = document.getElementById('crumb-note');
  const globalLoading = document.getElementById('global-loading');
  const dialogEl = document.getElementById('input-dialog');
  const dialogTitleEl = document.getElementById('dialog-title');
  const dialogInputEl = document.getElementById('dialog-input');
  const dialogOkEl = document.getElementById('dialog-ok');
  const dialogCancelEl = document.getElementById('dialog-cancel');
  const confirmDialogEl = document.getElementById('confirm-dialog');
  const confirmMessageEl = document.getElementById('confirm-message');
  const confirmOkEl = document.getElementById('confirm-ok');
  const confirmCancelEl = document.getElementById('confirm-cancel');
  const themeToggle = document.getElementById('theme-toggle');
  const noteSearchInput = document.getElementById('noteSearch');
  const formatToolbar = document.getElementById('format-toolbar');
  const panelNotes = document.getElementById('panel-notes');
  const panelEditor = document.getElementById('panel-editor');
  const panelBoard = document.getElementById('panel-board');
  const boardTitle = document.getElementById('board-title');
  const boardScroll = document.getElementById('board-scroll');
  const boardColumns = document.getElementById('board-columns');
  const boardAddTaskBtn = document.getElementById('board-add-task');
  const viewTabs = document.getElementById('view-tabs');
  const viewTabsBoard = document.getElementById('view-tabs-board');
  const taskDialog = document.getElementById('task-dialog');
  const taskDialogTitleEl = document.getElementById('task-dialog-title');
  const taskTitleInput = document.getElementById('task-title-input');
  const taskDescInput = document.getElementById('task-desc-input');
  const taskDialogCancel = document.getElementById('task-dialog-cancel');
  const taskDialogOk = document.getElementById('task-dialog-ok');
  const windowMinimizeBtn = document.getElementById('window-minimize');
  const windowToggleMaximizeBtn = document.getElementById('window-toggle-maximize');
  const editorEmptyState = document.getElementById('editor-empty-state');
  const editorContentArea = document.getElementById('editor-content-area');
  const imageResizeToolbar = document.getElementById('image-resize-toolbar');
  const imageResizeSmaller = document.getElementById('image-resize-smaller');
  const imageResizeLarger = document.getElementById('image-resize-larger');
  const btnConvertToBoard = document.getElementById('btn-convert-to-board');
  const aiSettingsDialog = document.getElementById('ai-settings-dialog');
  const aiSettingsKey = document.getElementById('ai-settings-key');
  const aiSettingsModel = document.getElementById('ai-settings-model');
  const aiSettingsCancel = document.getElementById('ai-settings-cancel');
  const aiSettingsSave = document.getElementById('ai-settings-save');
  const btnSettings = document.getElementById('btn-settings');
  const panelSettings = document.getElementById('panel-settings');
  const settingsRootPath = document.getElementById('settings-root-path');
  const settingsChangeRoot = document.getElementById('settings-change-root');
  const settingsAiKey = document.getElementById('settings-ai-key');
  const settingsAiModel = document.getElementById('settings-ai-model');
  const settingsThemeLight = document.getElementById('settings-theme-light');
  const settingsThemeDark = document.getElementById('settings-theme-dark');
  const settingsNavPreference = document.getElementById('settings-nav-preference');
  const settingsNavAi = document.getElementById('settings-nav-ai');
  const settingsPanePreference = document.getElementById('settings-pane-preference');
  const settingsPaneAi = document.getElementById('settings-pane-ai');
  const settingsPaneOnline = document.getElementById('settings-pane-online');
  const settingsNavOnline = document.getElementById('settings-nav-online');
  const settingsAiProviders = document.getElementById('settings-ai-providers');
  const btnAiImprove = document.getElementById('btn-ai-improve');
  const btnAiGenerate = document.getElementById('btn-ai-generate');
  const btnSketch = document.getElementById('btn-sketch');
  const btnFlyingNote = document.getElementById('btn-flying-note');

  const THEME_KEY = 'notes-app-theme';
  const IMAGE_RESIZE_MIN_PX = 50;
  const IMAGE_RESIZE_STEP_PX = 40;
  const LAST_NOTE_BY_GROUP_KEY = 'raiho-lastNoteByGroup';
  const RECENT_NOTES_KEY = 'raiho-recentNotes';
  const RECENT_NOTES_MAX = 10;
  const RAIHO_ONLINE_TOKEN_KEY = 'raiho_online_token';
  const RAIHO_ONLINE_USER_KEY = 'raiho_online_user';

  const AI_MODEL_OPTIONS = {
    openai: [
      { value: 'gpt-4o-mini', label: 'GPT-4o Mini' },
      { value: 'gpt-4o', label: 'GPT-4o' },
      { value: 'gpt-4o-nano', label: 'GPT-4o Nano' },
      { value: 'gpt-4-turbo', label: 'GPT-4 Turbo' },
      { value: 'gpt-4-turbo-preview', label: 'GPT-4 Turbo (preview)' },
      { value: 'gpt-4', label: 'GPT-4' },
      { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
      { value: 'o1-mini', label: 'O1 Mini' },
      { value: 'o1', label: 'O1' },
      { value: 'o1-pro', label: 'O1 Pro' },
    ],
    gemini: [
      { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
      { value: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash' },
      { value: 'gemini-1.5-flash-8b', label: 'Gemini 1.5 Flash 8B' },
      { value: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro' },
      { value: 'gemini-1.5-pro-002', label: 'Gemini 1.5 Pro 002' },
      { value: 'gemini-1.0-pro', label: 'Gemini 1.0 Pro' },
      { value: 'gemini-exp-1206', label: 'Gemini Experimental' },
    ],
    claude: [
      { value: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4' },
      { value: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
      { value: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku' },
      { value: 'claude-3-opus-20240229', label: 'Claude 3 Opus' },
      { value: 'claude-3-sonnet-20240229', label: 'Claude 3 Sonnet' },
      { value: 'claude-3-haiku-20240307', label: 'Claude 3 Haiku' },
      { value: 'claude-3-5-sonnet-20240620', label: 'Claude 3.5 Sonnet (v2)' },
    ],
  };
  const AI_MODEL_CUSTOM_VALUE = '__custom__';

  function getOnlineToken() {
    try {
      return localStorage.getItem(RAIHO_ONLINE_TOKEN_KEY) || null;
    } catch {
      return null;
    }
  }

  function getOnlineUser() {
    try {
      const raw = localStorage.getItem(RAIHO_ONLINE_USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setOnlineSession(token, user) {
    try {
      localStorage.setItem(RAIHO_ONLINE_TOKEN_KEY, token);
      localStorage.setItem(RAIHO_ONLINE_USER_KEY, JSON.stringify(user || {}));
    } catch (e) {
      console.error('setOnlineSession', e);
    }
  }

  function clearOnlineSession() {
    try {
      localStorage.removeItem(RAIHO_ONLINE_TOKEN_KEY);
      localStorage.removeItem(RAIHO_ONLINE_USER_KEY);
    } catch (e) {
      console.error('clearOnlineSession', e);
    }
  }

  function mapApiError(res, data, fallback) {
    const msg = (data && data.error && String(data.error).trim()) || fallback;
    if (res.status === 401) return 'Email atau password salah.';
    if (res.status === 403) return 'Akses ditolak.';
    if (res.status === 404) return 'Layanan tidak ditemukan. Periksa konfigurasi backend.';
    if (res.status === 503) return 'Layanan sibuk. Coba lagi sebentar.';
    if (res.status >= 500) return msg || 'Kesalahan server. Coba lagi nanti.';
    return msg || fallback;
  }

  async function onlineLogin(email, password) {
    const cfg = window.notesAPI.getSupabaseConfig ? await window.notesAPI.getSupabaseConfig() : {};
    const url = (cfg.supabaseUrl || '').replace(/\/$/, '');
    const anonKey = cfg.supabaseAnonKey || '';
    if (!url || !anonKey) return { ok: false, error: 'Backend belum diatur. Hubungi pengembang aplikasi.' };
    try {
      const res = await fetch(`${url}/functions/v1/raiho-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${anonKey}` },
        body: JSON.stringify({ email: String(email).trim().toLowerCase(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: mapApiError(res, data, 'Login gagal') };
      if (data.token && data.user) {
        setOnlineSession(data.token, data.user);
        return { ok: true, user: data.user };
      }
      return { ok: false, error: 'Response tidak valid' };
    } catch (e) {
      console.error('onlineLogin', e);
      return { ok: false, error: 'Koneksi gagal. Periksa jaringan atau backend.' };
    }
  }

  async function onlineRegister(body) {
    const cfg = window.notesAPI.getSupabaseConfig ? await window.notesAPI.getSupabaseConfig() : {};
    const url = (cfg.supabaseUrl || '').replace(/\/$/, '');
    const anonKey = cfg.supabaseAnonKey || '';
    if (!url || !anonKey) return { ok: false, error: 'Backend belum diatur. Hubungi pengembang aplikasi.' };
    try {
      const res = await fetch(`${url}/functions/v1/raiho-register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${anonKey}` },
        body: JSON.stringify({
          email: body.email ? String(body.email).trim().toLowerCase() : undefined,
          password: body.password,
          display_name: body.display_name ? String(body.display_name).trim() : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: mapApiError(res, data, 'Daftar gagal') };
      if (data.token && data.user) {
        setOnlineSession(data.token, data.user);
        return { ok: true, user: data.user };
      }
      return { ok: false, error: 'Response tidak valid' };
    } catch (e) {
      console.error('onlineRegister', e);
      return { ok: false, error: 'Koneksi gagal. Periksa jaringan atau backend.' };
    }
  }

  async function loadMergedGroups() {
    const merged = { local: [], online: [] };
    const rootPath = window.notesAPI.getRootPath ? await window.notesAPI.getRootPath() : null;
    if (rootPath) {
      const local = await window.notesAPI.listGroups();
      merged.local = Array.isArray(local) ? local : [];
    }
    const token = getOnlineToken();
    if (token && window.notesAPI.getSupabaseConfig) {
      const cfg = await window.notesAPI.getSupabaseConfig();
      const url = (cfg.supabaseUrl || '').replace(/\/$/, '');
      if (url) {
        try {
          const res = await fetch(`${url}/functions/v1/raiho-groups`, {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            merged.online = (data.groups || []).map((g) => ({ id: g.id, name: g.name || 'Unnamed' }));
          }
          if (res.status === 401) clearOnlineSession();
        } catch (e) {
          console.error('loadMergedGroups online', e);
        }
      }
    }
    return merged;
  }

  function openOnlineGroup(groupId, name) {
    if (document.getElementById('app').classList.contains('settings-open')) closeSettingsPage();
    state.allTasksSelected = false;
    state.boardView = false;
    state.currentGroup = name;
    state.currentGroupId = groupId;
    state.currentGroupIsOnline = true;
    state.currentNoteFileName = null;
    state.currentNoteContent = null;
    state.currentNoteId = null;
    state.searchQuery = '';
    setEditorContent('');
    setEditorEnabled(false);
    noteTitle.value = '';
    noteTitle.readOnly = true;
    setSaveStatus('');
    updateEditorEmptyState();
    if (noteSearchInput) noteSearchInput.value = '';
    showNotesView();
    if (viewTabs) {
      viewTabs.style.display = '';
      viewTabs.querySelectorAll('.view-tab').forEach((t) => {
        t.classList.toggle('view-tab--active', t.dataset.view === 'notes');
      });
    }
    document.querySelectorAll('#group-list li').forEach((el) => {
      const isActive = el.dataset.online === 'true' && el.dataset.groupId === groupId;
      el.classList.toggle('active', isActive);
    });
    btnNewNote.disabled = false;
    if (currentGroupLabel) currentGroupLabel.textContent = name;
    if (crumbGroup) crumbGroup.textContent = name;
    loadNotesForGroupOnline(groupId);
    if (viewTabsBoard) viewTabsBoard.style.display = 'none';
    if (btnFlyingNote) btnFlyingNote.style.display = 'none';
    if (btnConvertToBoard) btnConvertToBoard.style.display = 'none';
  }

  async function loadNotesForGroupOnline(groupId) {
    const token = getOnlineToken();
    if (!token || !window.notesAPI.getSupabaseConfig) {
      state.notesInGroup = [];
      applySearchFilter();
      updateEditorEmptyState();
      return;
    }
    const cfg = await window.notesAPI.getSupabaseConfig();
    const url = (cfg.supabaseUrl || '').replace(/\/$/, '');
    if (!url) {
      state.notesInGroup = [];
      applySearchFilter();
      updateEditorEmptyState();
      return;
    }
    try {
      const res = await fetch(`${url}/functions/v1/raiho-notes?group_id=${encodeURIComponent(groupId)}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        clearOnlineSession();
        state.notesInGroup = [];
        applySearchFilter();
        updateEditorEmptyState();
        showToast('error', 'Sesi habis. Silakan masuk lagi.');
        return;
      }
      const data = await res.json().catch(() => ({}));
      const raw = data.notes || [];
      state.notesInGroup = raw.map((n) => ({
        id: n.id,
        fileName: n.id,
        displayName: (n.title || '').trim() || '(Untitled)',
        updatedAt: n.updated_at,
        content: n.content,
      }));
      applySearchFilter();
      const lastByGroup = getLastNoteByGroup();
      const lastKey = state.currentGroup ? lastByGroup[state.currentGroup] : null;
      const hasLast = lastKey && state.notesInGroup.some((n) => n.fileName === lastKey || n.id === lastKey);
      if (hasLast && lastKey) openNote(lastKey);
      else updateEditorEmptyState();
    } catch (e) {
      console.error('loadNotesForGroupOnline', e);
      state.notesInGroup = [];
      applySearchFilter();
      updateEditorEmptyState();
      showToast('error', 'Gagal memuat note. Periksa jaringan.');
    }
  }

  function getLastNoteByGroup() {
    try {
      const raw = localStorage.getItem(LAST_NOTE_BY_GROUP_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function setLastNoteByGroup(groupName, fileName) {
    if (!groupName || !fileName) return;
    const map = getLastNoteByGroup();
    map[groupName] = fileName;
    try {
      localStorage.setItem(LAST_NOTE_BY_GROUP_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function getRecentNotes() {
    try {
      const raw = localStorage.getItem(RECENT_NOTES_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function pushRecentNote(groupName, fileName, displayName) {
    if (!groupName || !fileName) return;
    const name = displayName || fileName.replace(/\.md$/, '');
    let arr = getRecentNotes().filter((r) => !(r.groupName === groupName && r.fileName === fileName));
    arr.unshift({ groupName, fileName, displayName: name });
    arr = arr.slice(0, RECENT_NOTES_MAX);
    try {
      localStorage.setItem(RECENT_NOTES_KEY, JSON.stringify(arr));
    } catch (_) {}
  }

  function updateEditorEmptyState() {
    const hasNote = !!(state.currentGroup && state.currentNoteFileName);
    if (editorEmptyState) editorEmptyState.setAttribute('aria-hidden', hasNote ? 'true' : 'false');
    if (editorContentArea) editorContentArea.classList.toggle('hidden', !hasNote);
    if (!hasNote) renderRecentNotes();
  }

  function renderRecentNotes() {
    const listEl = document.getElementById('editor-empty-recent-list');
    const container = document.getElementById('editor-empty-recent');
    const countEl = document.getElementById('empty-state-recent-count');
    if (!listEl || !container) return;
    const recent = getRecentNotes();
    listEl.innerHTML = '';
    if (countEl) countEl.textContent = recent.length > 0 ? recent.length + ' item' : '';
    if (recent.length === 0) {
      container.classList.add('hidden');
      return;
    }
    container.classList.remove('hidden');
    recent.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'empty-state__recent-item';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'empty-state__recent-btn';
      btn.innerHTML = `<span class="empty-state__recent-name">${escapeHtml(item.displayName)}</span><span class="empty-state__recent-meta">Grup: ${escapeHtml(item.groupName)}</span>`;
      btn.addEventListener('click', () => {
        setLastNoteByGroup(item.groupName, item.fileName);
        openGroup(item.groupName);
      });
      li.appendChild(btn);
      listEl.appendChild(li);
    });
  }

  function wireEmptyStateSettings() {
    const link = document.getElementById('empty-state-settings');
    if (link) link.addEventListener('click', openSettingsPage);
  }

  function updateWindowButtonState(isMaximized) {
    if (windowToggleMaximizeBtn) {
      windowToggleMaximizeBtn.classList.toggle('maximized', !!isMaximized);
      windowToggleMaximizeBtn.setAttribute('title', isMaximized ? 'Perkecil jendela' : 'Perbesar jendela');
    }
  }

  function getTheme() {
    try {
      const t = localStorage.getItem(THEME_KEY);
      return t === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }

  function setTheme(theme) {
    const next = theme === 'light' ? 'light' : 'dark';
    document.body.setAttribute('data-theme', next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (_) {}
  }

  function applySavedTheme() {
    setTheme(getTheme());
  }

  let loadingCounter = 0;

  function iconFolder() {
    const span = document.createElement('span');
    span.className = 'item-icon';
    span.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>';
    return span;
  }

  function iconNote() {
    const span = document.createElement('span');
    span.className = 'item-icon';
    span.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>';
    return span;
  }

  function openConfirmDialog(message) {
    if (!confirmDialogEl || !confirmMessageEl || !confirmOkEl || !confirmCancelEl) return Promise.resolve(false);
    return new Promise((resolve) => {
      confirmMessageEl.textContent = message || 'Hapus?';
      function cleanup(result) {
        confirmDialogEl.classList.add('hidden');
        confirmOkEl.removeEventListener('click', onOk);
        confirmCancelEl.removeEventListener('click', onCancel);
        confirmDialogEl.removeEventListener('keydown', onKeyDown, true);
        resolve(result);
      }
      function onOk() {
        cleanup(true);
      }
      function onCancel() {
        cleanup(false);
      }
      function onKeyDown(e) {
        if (e.key === 'Escape') {
          e.preventDefault();
          onCancel();
        }
      }
      confirmOkEl.addEventListener('click', onOk);
      confirmCancelEl.addEventListener('click', onCancel);
      confirmDialogEl.addEventListener('keydown', onKeyDown, true);
      confirmDialogEl.classList.remove('hidden');
      confirmCancelEl.focus();
    });
  }

  const dropdownPortal = document.getElementById('dropdown-portal');

  function closeAllDropdowns() {
    document.querySelectorAll('.item-menu__dropdown.open').forEach((el) => {
      el.classList.remove('open');
      el.classList.remove('item-menu__dropdown--up');
      el.removeAttribute('style');
    });
    if (dropdownPortal) dropdownPortal.innerHTML = '';
  }

  function positionDropdownFixed(dropdownEl, buttonEl) {
    if (!dropdownEl || !buttonEl) return;
    const rect = buttonEl.getBoundingClientRect();
    dropdownEl.classList.add('item-menu__dropdown--fixed');
    dropdownEl.style.left = Math.max(8, rect.right - 120) + 'px';
    dropdownEl.style.top = (rect.bottom + 4) + 'px';
    dropdownEl.classList.add('open');
    const ddRect = dropdownEl.getBoundingClientRect();
    if (ddRect.bottom > window.innerHeight - 8) {
      dropdownEl.style.top = (rect.top - ddRect.height - 4) + 'px';
    }
    if (ddRect.right > window.innerWidth - 8) {
      dropdownEl.style.left = (window.innerWidth - ddRect.width - 8) + 'px';
    }
    if (ddRect.left < 8) {
      dropdownEl.style.left = '8px';
    }
  }

  function openNoteMenuFixed(dropdownEl, buttonEl, fileName, displayName) {
    closeAllDropdowns();
    if (!dropdownEl || !buttonEl || !state.currentGroup) return;
    positionDropdownFixed(dropdownEl, buttonEl);
    const close = (e) => {
      if (dropdownEl.contains(e.target)) return;
      closeAllDropdowns();
      document.removeEventListener('click', close);
    };
    setTimeout(() => document.addEventListener('click', close), 0);
  }

  function openGroupMenuFixed(dropdownEl, buttonEl) {
    closeAllDropdowns();
    if (!dropdownEl || !buttonEl) return;
    positionDropdownFixed(dropdownEl, buttonEl);
    const close = (e) => {
      if (dropdownEl.contains(e.target)) return;
      closeAllDropdowns();
      document.removeEventListener('click', close);
    };
    setTimeout(() => document.addEventListener('click', close), 0);
  }

  function generateTaskId() {
    return 'task_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
  }

  function mergeBoards(groupsWithBoards) {
    const columnIds = ['backlog', 'in-progress', 'review', 'done'];
    const columns = columnIds.map((id) => ({
      id,
      title: id === 'backlog' ? 'Backlog' : id === 'in-progress' ? 'In Progress' : id === 'review' ? 'Review' : 'Done',
      tasks: [],
    }));
    groupsWithBoards.forEach(({ groupName, board }) => {
      if (!board || !board.columns) return;
      board.columns.forEach((col) => {
        const target = columns.find((c) => c.id === col.id);
        if (!target) return;
        (col.tasks || []).forEach((t) => {
          target.tasks.push({ ...t, group: groupName });
        });
      });
    });
    return { columns };
  }

  function showBoardView() {
    appEl.classList.add('board-visible');
    if (panelBoard) panelBoard.setAttribute('aria-hidden', 'false');
  }

  function showNotesView() {
    appEl.classList.remove('board-visible');
    if (panelBoard) panelBoard.setAttribute('aria-hidden', 'true');
  }

  function destroyBoardSortables() {
    state.boardSortables.forEach((s) => s.destroy());
    state.boardSortables = [];
  }

  function loadSortableJS() {
    if (typeof window.Sortable !== 'undefined') return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/sortablejs@1.15.2/Sortable.min.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load Sortable'));
      document.head.appendChild(script);
    });
  }

  function renderBoard(data, options = {}) {
    const { showGroupBadge = false, onAddTaskColumnId = null } = options;
    if (!boardColumns || !data || !data.columns) return;
    destroyBoardSortables();
    boardColumns.innerHTML = '';
    const groupName = state.currentGroup;
    const isAllTasks = state.allTasksSelected;

    data.columns.forEach((col) => {
      const colEl = document.createElement('div');
      colEl.className = 'board-column';
      colEl.dataset.columnId = col.id;
      colEl.innerHTML = `
        <div class="board-column__header">
          <span>${escapeHtml(col.title)}</span>
          <span class="board-column__count">${(col.tasks || []).length}</span>
        </div>
        <div class="board-column__list" data-column-id="${col.id}"></div>
        <div class="board-column__footer">
          <button type="button" class="btn btn--secondary board-add-task-btn" data-column-id="${col.id}" style="width:100%;font-size:12px">＋ Add Task</button>
        </div>
      `;
      const listEl = colEl.querySelector('.board-column__list');
      (col.tasks || []).forEach((task) => {
        const card = createTaskCard(task, showGroupBadge, groupName, isAllTasks);
        listEl.appendChild(card);
      });
      boardColumns.appendChild(colEl);

      const addBtn = colEl.querySelector('.board-add-task-btn');
      if (addBtn) {
        addBtn.addEventListener('click', () => openTaskDialog(col.id));
      }
    });

    if (typeof Sortable !== 'undefined') {
      const groupNameForSortable = isAllTasks ? 'all-tasks-board' : 'group-board';
      data.columns.forEach((col) => {
        const listEl = boardColumns.querySelector(`.board-column__list[data-column-id="${col.id}"]`);
        if (!listEl) return;
        const sortable = new Sortable(listEl, {
          group: groupNameForSortable,
          animation: 150,
          ghostClass: 'sortable-ghost',
          onEnd(evt) {
            const taskId = evt.item.dataset.taskId;
            const taskGroup = evt.item.dataset.taskGroup;
            const toColId = evt.to.dataset.columnId;
            if (!taskId || !toColId) return;
            if (isAllTasks && taskGroup) {
              updateTaskStatus(taskId, taskGroup, toColId);
            } else if (groupName) {
              moveTaskInBoard(groupName, taskId, toColId);
            }
          },
        });
        state.boardSortables.push(sortable);
      });
    }
  }

  function createTaskCard(task, showGroupBadge, currentGroup, isAllTasks) {
    const div = document.createElement('div');
    div.className = 'board-task';
    div.dataset.taskId = task.id;
    if (task.group) div.dataset.taskGroup = task.group;
    const dateStr = task.createdAt ? new Date(task.createdAt).toLocaleDateString() : '';
    const badge = showGroupBadge && task.group
      ? `<span class="task-badge">${escapeHtml(task.group)}</span>`
      : '';
    div.innerHTML = `
      <div class="board-task__title">${escapeHtml(task.title || 'Untitled')}</div>
      ${task.description ? `<div class="board-task__desc">${escapeHtml(task.description)}</div>` : ''}
      <div class="board-task__meta">
        <span class="board-task__date">${escapeHtml(dateStr)}</span>
        ${badge}
        <div class="board-task__menu-wrap">
          <button type="button" class="board-task__menu-btn" aria-label="Menu">⋯</button>
        </div>
      </div>
    `;
    const menuWrap = div.querySelector('.board-task__menu-wrap');
    const menuBtn = div.querySelector('.board-task__menu-btn');
    if (menuBtn && menuWrap) {
      menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        closeAllDropdowns();
        const dd = document.createElement('div');
        dd.className = 'item-menu__dropdown open';
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', () => {
          dd.remove();
          openTaskDialog(null, task, task.group || currentGroup);
        });
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.textContent = 'Delete';
        delBtn.setAttribute('data-action', 'delete');
        delBtn.addEventListener('click', () => {
          dd.remove();
          deleteTask(task.id, task.group || currentGroup);
        });
        dd.appendChild(editBtn);
        dd.appendChild(delBtn);
        menuWrap.appendChild(dd);
        document.addEventListener('click', function closeMenu() {
          dd.remove();
          document.removeEventListener('click', closeMenu);
        }, { once: true });
      });
    }
    return div;
  }

  function openTaskDialog(columnId, existingTask, groupName) {
    const group = groupName || state.currentGroup;
    if (!group && !state.allTasksSelected) return;
    const isEdit = !!existingTask;
    taskDialogTitleEl.textContent = isEdit ? 'Edit Task' : 'New Task';
    taskTitleInput.value = isEdit ? existingTask.title : '';
    taskDescInput.value = isEdit ? (existingTask.description || '') : '';
    taskDialog.classList.remove('hidden');
    taskTitleInput.focus();
    function cleanup() {
      taskDialog.classList.add('hidden');
      taskDialogOk.removeEventListener('click', onOk);
      taskDialogCancel.removeEventListener('click', onCancel);
      taskDialog.removeEventListener('keydown', onKeyDown, true);
    }
    function onOk() {
      const title = taskTitleInput.value.trim();
      if (!title) {
        cleanup();
        return;
      }
      const description = taskDescInput.value.trim();
      if (isEdit) {
        updateTask(existingTask.id, group, { title, description });
      } else {
        const task = {
          id: generateTaskId(),
          title,
          description: description || '',
          createdAt: new Date().toISOString(),
        };
        addTaskToColumn(group, columnId, task);
      }
      cleanup();
    }
    function onCancel() {
      cleanup();
    }
    function onKeyDown(e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        onOk();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    }
    taskDialogOk.addEventListener('click', onOk);
    taskDialogCancel.addEventListener('click', onCancel);
    taskDialog.addEventListener('keydown', onKeyDown, true);
  }

  function addTaskToColumn(groupName, columnId, task) {
    const board = state.boardData;
    if (!board) return;
    const col = board.columns.find((c) => c.id === columnId);
    if (!col) return;
    col.tasks.push(task);
    persistBoard(groupName);
    renderBoard(state.boardData, { showGroupBadge: state.allTasksSelected });
  }

  function updateTask(taskId, groupName, patch) {
    const board = state.boardData;
    if (!board && !state.allTasksSelected) return;
    if (state.allTasksSelected) {
      window.notesAPI.loadBoard(groupName).then((boardData) => {
        const col = boardData.columns.find((c) => c.tasks.some((t) => t.id === taskId));
        if (!col) return;
        const task = col.tasks.find((t) => t.id === taskId);
        if (!task) return;
        Object.assign(task, patch);
        window.notesAPI.saveBoard(groupName, boardData).then(() => {
          loadAllTasksBoard();
        });
      });
      return;
    }
    const col = board.columns.find((c) => c.tasks.some((t) => t.id === taskId));
    if (!col) return;
    const task = col.tasks.find((t) => t.id === taskId);
    if (!task) return;
    Object.assign(task, patch);
    persistBoard(groupName);
    renderBoard(state.boardData, { showGroupBadge: false });
  }

  function deleteTask(taskId, groupName) {
    if (state.allTasksSelected) {
      window.notesAPI.loadBoard(groupName).then((boardData) => {
        for (const col of boardData.columns) {
          const idx = col.tasks.findIndex((t) => t.id === taskId);
          if (idx !== -1) {
            col.tasks.splice(idx, 1);
            break;
          }
        }
        window.notesAPI.saveBoard(groupName, boardData).then(() => loadAllTasksBoard());
      });
      return;
    }
    const board = state.boardData;
    if (!board) return;
    for (const col of board.columns) {
      const idx = col.tasks.findIndex((t) => t.id === taskId);
      if (idx !== -1) {
        col.tasks.splice(idx, 1);
        persistBoard(groupName);
        renderBoard(state.boardData, { showGroupBadge: false });
        return;
      }
    }
  }

  function moveTaskInBoard(groupName, taskId, toColumnId) {
    const board = state.boardData;
    if (!board) return;
    let task = null;
    for (const col of board.columns) {
      const idx = col.tasks.findIndex((t) => t.id === taskId);
      if (idx !== -1) {
        task = col.tasks.splice(idx, 1)[0];
        break;
      }
    }
    if (!task) return;
    const toCol = board.columns.find((c) => c.id === toColumnId);
    if (!toCol) return;
    toCol.tasks.push(task);
    persistBoard(groupName);
    renderBoard(state.boardData, { showGroupBadge: false });
  }

  function updateTaskStatus(taskId, groupName, newColumnId) {
    window.notesAPI.loadBoard(groupName).then((boardData) => {
      let task = null;
      for (const col of boardData.columns) {
        const idx = col.tasks.findIndex((t) => t.id === taskId);
        if (idx !== -1) {
          task = col.tasks.splice(idx, 1)[0];
          break;
        }
      }
      if (!task) return;
      const toCol = boardData.columns.find((c) => c.id === newColumnId);
      if (!toCol) return;
      toCol.tasks.push(task);
      window.notesAPI.saveBoard(groupName, boardData).then(() => loadAllTasksBoard());
    });
  }

  function persistBoard(groupName) {
    if (!groupName || !state.boardData) return;
    window.notesAPI.saveBoard(groupName, state.boardData);
  }

  function loadAllTasksBoard() {
    window.notesAPI.loadAllBoards().then((groupsWithBoards) => {
      const merged = mergeBoards(groupsWithBoards);
      state.boardData = merged;
      boardTitle.textContent = 'All Tasks';
      boardAddTaskBtn.disabled = true;
      renderBoard(merged, { showGroupBadge: true });
    });
  }

  function openAllTasks() {
    state.allTasksSelected = true;
    state.currentGroup = null;
    state.boardView = true;
    noteList.innerHTML = '';
    noteTitle.value = '';
    setEditorContent('');
    setEditorEnabled(false);
    noteTitle.readOnly = true;
    btnNewNote.disabled = true;
    if (currentGroupLabel) currentGroupLabel.textContent = 'All Tasks';
    if (viewTabs) viewTabs.style.display = 'none';
    showBoardView();
    loadSortableJS().then(loadAllTasksBoard).catch(loadAllTasksBoard);
    document.querySelectorAll('#group-list li').forEach((el) => {
      el.classList.toggle('active', el.dataset.allTasks === 'true');
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Mengonversi hasil AI ke HTML editor Raiho: escape, newline -> <br>,
   * **teks** -> <strong>, *teks* -> <em>. Agar format cocok dengan editor & Board.
   */
  function aiResultToHtml(rawText) {
    if (rawText == null || typeof rawText !== 'string') return '';
    let s = escapeHtml(rawText);
    s = s.replace(/\n/g, '<br>');
    s = s.replace(/\*\*([\s\S]*?)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*<]+?)\*/g, '<em>$1</em>');
    return s;
  }

  function getEditorContent() {
    if (!noteEditor) return '';
    return noteEditor.innerHTML || '';
  }

  function setEditorContent(html) {
    if (!noteEditor) return;
    deselectImage();
    if (!html || (typeof html === 'string' && !html.trim())) {
      noteEditor.innerHTML = '';
      return;
    }
    const s = html.trim();
    if (s.indexOf('<') === -1 || !s.includes('>')) {
      noteEditor.innerHTML = '<div>' + escapeHtml(html).replace(/\n/g, '<br>') + '</div>';
    } else {
      noteEditor.innerHTML = html;
    }
    initSketchCanvases();
  }

  function setEditorEnabled(enabled) {
    if (!noteEditor) return;
    noteEditor.contentEditable = enabled ? 'true' : 'false';
    if (formatToolbar) {
      formatToolbar.querySelectorAll('.toolbar-btn').forEach((btn) => {
        btn.disabled = !enabled;
      });
    }
  }

  let selectedImageEl = null;

  function deselectImage() {
    if (noteEditor) {
      noteEditor.querySelectorAll('.editor-pasted-image.selected').forEach((el) => el.classList.remove('selected'));
    }
    selectedImageEl = null;
    if (imageResizeToolbar) {
      imageResizeToolbar.classList.add('hidden');
    }
  }

  function selectImage(imgEl) {
    if (!imgEl || !imgEl.classList.contains('editor-pasted-image')) return;
    deselectImage();
    imgEl.classList.add('selected');
    selectedImageEl = imgEl;
    if (!imageResizeToolbar) return;
    const wrapper = document.querySelector('.editor__body-wrapper');
    if (!wrapper) return;
    const imgRect = imgEl.getBoundingClientRect();
    const wrapRect = wrapper.getBoundingClientRect();
    imageResizeToolbar.style.left = Math.max(0, imgRect.left - wrapRect.left) + 'px';
    imageResizeToolbar.style.top = (imgRect.bottom - wrapRect.top + 6) + 'px';
    imageResizeToolbar.classList.remove('hidden');
  }

  function resizeSelectedImage(delta) {
    if (!selectedImageEl || !noteEditor) return;
    const currentW = parseInt(selectedImageEl.style.width, 10) || selectedImageEl.offsetWidth;
    const maxW = noteEditor.clientWidth || 800;
    const newW = Math.max(IMAGE_RESIZE_MIN_PX, Math.min(maxW, currentW + delta));
    selectedImageEl.style.width = newW + 'px';
    selectedImageEl.style.height = 'auto';
    noteEditor.dispatchEvent(new InputEvent('input', { bubbles: true }));
  }

  function insertImageAtCursor(src) {
    noteEditor.focus();
    const sel = window.getSelection();
    if (sel.rangeCount === 0 && noteEditor) {
      const r = document.createRange();
      r.selectNodeContents(noteEditor);
      r.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r);
    }
    const img = document.createElement('img');
    img.src = src;
    img.alt = 'Pasted image';
    img.className = 'editor-pasted-image';
    document.execCommand('insertHTML', false, img.outerHTML);
    noteEditor.dispatchEvent(new InputEvent('input', { bubbles: true }));
  }

  const FLOWCHART_SHAPE_SIZES = { start: [90, 38], end: [90, 38], gate: [64, 64], task: [100, 40] };
  const FLOWCHART_LABELS = { start: 'Start', end: 'End', gate: 'Ya/Tidak', task: 'Task' };

  function drawFlowchartShape(ctx, shape, taskIndex) {
    const [w, h] = FLOWCHART_SHAPE_SIZES[shape.type] || [80, 40];
    const x = shape.x - w / 2;
    const y = shape.y - h / 2;
    const label = shape.label || (shape.type === 'task' ? (FLOWCHART_LABELS.task + (taskIndex != null ? ' ' + (taskIndex + 1) : '')) : FLOWCHART_LABELS[shape.type]);
    ctx.strokeStyle = '#64748b';
    ctx.fillStyle = '#f1f5f9';
    ctx.lineWidth = 2;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (shape.type === 'start' || shape.type === 'end') {
      roundRect(ctx, x, y, w, h, 20);
      ctx.fill();
      ctx.stroke();
    } else if (shape.type === 'gate') {
      diamond(ctx, shape.x, shape.y, w / 2, h / 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
    }
    ctx.fillStyle = '#334155';
    ctx.fillText(label, shape.x, shape.y);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function diamond(ctx, cx, cy, halfW, halfH) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - halfH);
    ctx.lineTo(cx + halfW, cy);
    ctx.lineTo(cx, cy + halfH);
    ctx.lineTo(cx - halfW, cy);
    ctx.closePath();
  }

  function drawFlowchart(canvas, shapes) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    let taskIdx = 0;
    shapes.forEach((s) => {
      drawFlowchartShape(ctx, s, s.type === 'task' ? taskIdx++ : null);
    });
  }

  function initFlowchartBlock(wrap) {
    if (!wrap || wrap.dataset.flowchartInited === '1') return;
    wrap.dataset.flowchartInited = '1';
    if (!wrap._flowchartShapes) wrap._flowchartShapes = [];
    const shapes = wrap._flowchartShapes;
    const canvas = wrap.querySelector('.editor-sketch-canvas');
    const toolbar = wrap.querySelector('.editor-flowchart-toolbar');
    if (!canvas || !toolbar) return;
    let selectedTool = 'task';
    toolbar.querySelectorAll('[data-shape]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        toolbar.querySelectorAll('[data-shape]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedTool = btn.dataset.shape || 'task';
      });
    });
    const firstBtn = toolbar.querySelector('[data-shape="task"]') || toolbar.querySelector('[data-shape]');
    if (firstBtn) firstBtn.classList.add('active');
    function getCoords(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
    }
    canvas.addEventListener('click', (e) => {
      e.preventDefault();
      const { x, y } = getCoords(e);
      shapes.push({ type: selectedTool, x, y, label: FLOWCHART_LABELS[selectedTool] });
      if (selectedTool === 'task') {
        const n = shapes.filter((s) => s.type === 'task').length;
        shapes[shapes.length - 1].label = FLOWCHART_LABELS.task + ' ' + n;
      }
      drawFlowchart(canvas, shapes);
    });
    drawFlowchart(canvas, shapes);
  }

  function initSketchCanvases() {
    if (!noteEditor) return;
    noteEditor.querySelectorAll('.editor-sketch-wrap').forEach((wrap) => {
      if (wrap.querySelector('.editor-flowchart-toolbar')) initFlowchartBlock(wrap);
    });
  }

  function insertSketchBlock() {
    if (!state.currentGroup) return;
    noteEditor.focus();
    const sel = window.getSelection();
    if (sel.rangeCount === 0 && noteEditor) {
      const r = document.createRange();
      r.selectNodeContents(noteEditor);
      r.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r);
    }
    const html = '<div class="editor-sketch-wrap" contenteditable="false">' +
      '<div class="editor-flowchart-toolbar">' +
      '<button type="button" class="flowchart-tool-btn" data-shape="start">Start</button>' +
      '<button type="button" class="flowchart-tool-btn" data-shape="end">End</button>' +
      '<button type="button" class="flowchart-tool-btn" data-shape="gate">Gate</button>' +
      '<button type="button" class="flowchart-tool-btn" data-shape="task">Task</button>' +
      '</div>' +
      '<canvas class="editor-sketch-canvas" width="500" height="320"></canvas>' +
      '<button type="button" class="editor-sketch-save">Simpan workflow</button></div>';
    document.execCommand('insertHTML', false, html);
    initSketchCanvases();
    noteEditor.dispatchEvent(new InputEvent('input', { bubbles: true }));
  }

  function handleSketchSave(btn) {
    const wrap = btn.closest('.editor-sketch-wrap');
    if (!wrap || !state.currentGroup) return;
    const canvas = wrap.querySelector('.editor-sketch-canvas');
    if (!canvas) return;
    if (wrap._flowchartShapes && wrap._flowchartShapes.length > 0) {
      drawFlowchart(canvas, wrap._flowchartShapes);
    }
    const dataUrl = canvas.toDataURL('image/png');
    const base64 = dataUrl.replace(/^data:image\/\w+;base64,/, '');
    window.notesAPI.savePastedImage(state.currentGroup, base64).then((res) => {
      if (!res.ok) return;
      const src = `note-asset://${encodeURIComponent(state.currentGroup)}/${res.relativePath}`;
      const img = document.createElement('img');
      img.src = src;
      img.alt = 'Sketch';
      img.className = 'editor-pasted-image';
      wrap.parentNode.replaceChild(img, wrap);
      noteEditor.dispatchEvent(new InputEvent('input', { bubbles: true }));
    });
  }

  function showLoading() {
    loadingCounter += 1;
    if (!globalLoading) return;
    globalLoading.classList.remove('hidden');
    globalLoading.classList.add('loading--visible');
  }

  function hideLoading() {
    loadingCounter = Math.max(loadingCounter - 1, 0);
    if (!globalLoading || loadingCounter > 0) return;
    globalLoading.classList.remove('loading--visible');
    globalLoading.classList.add('hidden');
  }

  async function withLoading(fn) {
    showLoading();
    try {
      return await fn();
    } finally {
      hideLoading();
    }
  }

  function getEditorPlainText() {
    const content = getEditorContent();
    const div = document.createElement('div');
    div.innerHTML = content;
    return (div.textContent || '').trim();
  }

  function openAIImproveDialog() {
    const plainText = getEditorPlainText();
    if (!plainText) {
      showToast('info', 'Tidak ada teks untuk diperbaiki.');
      return Promise.resolve(null);
    }
    const dialog = document.getElementById('ai-improve-dialog');
    const customEl = document.getElementById('ai-improve-custom');
    const presetsEl = document.getElementById('ai-improve-presets');
    const cancelBtn = document.getElementById('ai-improve-cancel');
    const submitBtn = document.getElementById('ai-improve-submit');
    const backdrop = dialog && dialog.querySelector('.ai-action-dialog__backdrop');
    if (!dialog || !customEl || !presetsEl || !submitBtn) return Promise.resolve(null);

    customEl.value = '';
    aiImproveSelectedInstruction = null;
    presetsEl.querySelectorAll('.ai-action-dialog__preset').forEach((b) => b.classList.remove('active'));

    return new Promise((resolve) => {
      function finish(result) {
        dialog.classList.add('hidden');
        submitBtn.removeEventListener('click', onSubmit);
        if (cancelBtn) cancelBtn.removeEventListener('click', onCancel);
        if (backdrop) backdrop.removeEventListener('click', onCancel);
        resolve(result);
      }
      function onSubmit() {
        const custom = customEl.value.trim();
        const instruction = custom || aiImproveSelectedInstruction || 'Perbaiki dan perbagus tulisan berikut (ejaan, tata bahasa, gaya). Jawab hanya dengan teks yang diperbaiki, tanpa penjelasan.';
        finish({ text: plainText, instruction });
      }
      function onCancel() {
        finish(null);
      }
      submitBtn.addEventListener('click', onSubmit);
      if (cancelBtn) cancelBtn.addEventListener('click', onCancel);
      if (backdrop) backdrop.addEventListener('click', onCancel);
      dialog.classList.remove('hidden');
    });
  }

  function openAIGenerateDialog() {
    const plainText = getEditorPlainText();
    const dialog = document.getElementById('ai-generate-dialog');
    const customEl = document.getElementById('ai-generate-custom');
    const presetsEl = document.getElementById('ai-generate-presets');
    const cancelBtn = document.getElementById('ai-generate-cancel');
    const submitBtn = document.getElementById('ai-generate-submit');
    const backdrop = dialog && dialog.querySelector('.ai-action-dialog__backdrop');
    if (!dialog || !customEl || !presetsEl || !submitBtn) return Promise.resolve(null);

    customEl.value = '';
    aiGenerateSelectedPrompt = null;
    presetsEl.querySelectorAll('.ai-action-dialog__preset').forEach((b) => b.classList.remove('active'));

    return new Promise((resolve) => {
      function finish(result) {
        dialog.classList.add('hidden');
        submitBtn.removeEventListener('click', onSubmit);
        if (cancelBtn) cancelBtn.removeEventListener('click', onCancel);
        if (backdrop) backdrop.removeEventListener('click', onCancel);
        resolve(result);
      }
      function onSubmit() {
        const custom = customEl.value.trim();
        const prompt = custom || aiGenerateSelectedPrompt;
        if (!prompt) {
          showToast('info', 'Pilih jenis konten atau tulis prompt sendiri.');
          return;
        }
        finish({ prompt, contextText: plainText });
      }
      function onCancel() {
        finish(null);
      }
      submitBtn.addEventListener('click', onSubmit);
      if (cancelBtn) cancelBtn.addEventListener('click', onCancel);
      if (backdrop) backdrop.addEventListener('click', onCancel);
      dialog.classList.remove('hidden');
    });
  }

  function openInputDialog({ title, placeholder, initialValue }) {
    if (!dialogEl || !dialogTitleEl || !dialogInputEl || !dialogOkEl || !dialogCancelEl) {
      // Fallback: do nothing
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      dialogTitleEl.textContent = title || '';
      dialogInputEl.value = initialValue || '';
      dialogInputEl.placeholder = placeholder || '';

      function cleanup(result) {
        dialogEl.classList.add('hidden');
        dialogInputEl.value = '';
        dialogInputEl.placeholder = '';
        dialogOkEl.removeEventListener('click', onOk);
        dialogCancelEl.removeEventListener('click', onCancel);
        dialogEl.removeEventListener('keydown', onKeyDown, true);
        resolve(result);
      }

      function onOk() {
        const value = dialogInputEl.value.trim();
        if (!value) {
          cleanup(null);
        } else {
          cleanup(value);
        }
      }

      function onCancel() {
        cleanup(null);
      }

      function onKeyDown(e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          onOk();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          onCancel();
        }
      }

      dialogOkEl.addEventListener('click', onOk);
      dialogCancelEl.addEventListener('click', onCancel);
      dialogEl.addEventListener('keydown', onKeyDown, true);

      dialogEl.classList.remove('hidden');
      setTimeout(() => {
        dialogInputEl.focus();
        dialogInputEl.select();
      }, 0);
    });
  }

  function showRootPrompt() {
    rootPrompt.classList.remove('hidden');
    appEl.classList.add('hidden');
  }

  function showApp() {
    rootPrompt.classList.add('hidden');
    appEl.classList.remove('hidden');
  }

  function setSaveStatus(text) {
    saveStatus.textContent = text;
  }

  let toastTimeoutIds = [];
  function showToast(type, message) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast toast--' + (type === 'success' ? 'success' : type === 'error' ? 'error' : 'info');
    el.setAttribute('role', 'alert');
    el.textContent = message;
    container.appendChild(el);
    const id = setTimeout(() => {
      el.remove();
      toastTimeoutIds = toastTimeoutIds.filter((i) => i !== id);
    }, 4000);
    toastTimeoutIds.push(id);
  }

  function renderGroupsFromMerged(merged) {
    if (!groupList) return;
    groupList.innerHTML = '';
    const mergedLocal = (merged && merged.local) || [];
    const mergedOnline = (merged && merged.online) || [];

    const allTasksLi = document.createElement('li');
    allTasksLi.className = 'list-item list-item--group' + (state.allTasksSelected ? ' active' : '');
    allTasksLi.dataset.allTasks = 'true';
    const allTasksInner = document.createElement('div');
    allTasksInner.className = 'list-item__inner';
    const allTasksIcon = document.createElement('span');
    allTasksIcon.className = 'item-icon';
    allTasksIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>';
    const allTasksContent = document.createElement('div');
    allTasksContent.className = 'list-item__content';
    const allTasksTitle = document.createElement('span');
    allTasksTitle.className = 'list-item__title';
    allTasksTitle.textContent = 'All Tasks';
    allTasksContent.appendChild(allTasksTitle);
    allTasksInner.appendChild(allTasksIcon);
    allTasksInner.appendChild(allTasksContent);
    allTasksLi.appendChild(allTasksInner);
    allTasksLi.addEventListener('click', (e) => {
      if (!e.target.closest('.item-menu')) openAllTasks();
    });
    groupList.appendChild(allTasksLi);

    mergedLocal.forEach((name) => {
      const li = document.createElement('li');
      li.className = 'list-item list-item--group' + (!state.allTasksSelected && !state.currentGroupIsOnline && state.currentGroup === name ? ' active' : '');
      li.dataset.group = name;
      li.dataset.online = 'false';

      const inner = document.createElement('div');
      inner.className = 'list-item__inner';

      inner.appendChild(iconFolder());

      const content = document.createElement('div');
      content.className = 'list-item__content';
      const titleSpan = document.createElement('span');
      titleSpan.className = 'list-item__title';
      titleSpan.textContent = name;
      content.appendChild(titleSpan);
      const badgeLocal = document.createElement('span');
      badgeLocal.className = 'list-item__type-badge list-item__type-badge--local';
      badgeLocal.textContent = 'Lokal';
      content.appendChild(badgeLocal);
      inner.appendChild(content);

      const menuWrapper = document.createElement('div');
      menuWrapper.className = 'item-menu__wrapper';
      const menuBtn = document.createElement('button');
      menuBtn.type = 'button';
      menuBtn.className = 'item-menu';
      menuBtn.setAttribute('aria-label', 'Menu');
      menuBtn.innerHTML = '<span class="item-menu__icon">⋯</span>';

      const dropdown = document.createElement('div');
      dropdown.className = 'item-menu__dropdown';
      const btnRename = document.createElement('button');
      btnRename.type = 'button';
      btnRename.setAttribute('data-action', 'rename');
      btnRename.textContent = 'Rename';
      btnRename.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllDropdowns();
        openInputDialog({ title: 'Rename group', placeholder: 'Nama group', initialValue: name }).then(
          (newName) => {
            if (!newName || newName.trim() === name) return;
            window.notesAPI.renameGroup(name, newName.trim()).then(async (res) => {
              if (res.ok) {
                if (state.currentGroup === name) state.currentGroup = res.name;
                const groupsNext = await loadMergedGroups();
                renderGroupsFromMerged(groupsNext);
                if (state.currentGroup) loadNotesForGroup(state.currentGroup);
              } else {
                showToast('error', res.error || 'Gagal mengganti nama grup.');
              }
            });
          }
        );
      });
      const btnFileTemplate = document.createElement('button');
      btnFileTemplate.type = 'button';
      btnFileTemplate.setAttribute('data-action', 'fileTemplate');
      btnFileTemplate.textContent = 'Setting nama file';
      btnFileTemplate.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllDropdowns();
        window.notesAPI.getGroupFileTemplate(name).then((current) => {
          openInputDialog({
            title: 'Nama file generated (kosongkan = default)',
            placeholder: 'Contoh: Rapat-{date}-{n}. Placeholder: {date} {time} {n} {title}',
            initialValue: current || '',
          }).then((value) => {
            window.notesAPI.setGroupFileTemplate(name, value == null ? '' : value);
          });
        });
      });
      const btnDelete = document.createElement('button');
      btnDelete.type = 'button';
      btnDelete.setAttribute('data-action', 'delete');
      btnDelete.textContent = 'Delete';
      btnDelete.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllDropdowns();
        openConfirmDialog('Hapus group "' + name + '" dan semua note di dalamnya?').then((yes) => {
          if (!yes) return;
          window.notesAPI.deleteGroup(name).then((res) => {
            if (res.ok) {
              if (state.currentGroup === name) {
                state.currentGroup = null;
                state.currentNoteFileName = null;
                setEditorContent('');
                noteTitle.value = '';
                setEditorEnabled(false);
                noteTitle.readOnly = true;
                btnNewNote.disabled = true;
                if (currentGroupLabel) currentGroupLabel.textContent = 'Select a group';
                if (crumbGroup) crumbGroup.textContent = '–';
                if (crumbNote) crumbNote.textContent = 'No note selected';
                setSaveStatus('');
              }
              loadMergedGroups().then((m) => renderGroupsFromMerged(m));
              if (state.currentGroup) loadNotesForGroup(state.currentGroup);
            } else {
              showToast('error', res.error || 'Gagal menghapus grup.');
            }
          });
        });
      });
      dropdown.appendChild(btnRename);
      dropdown.appendChild(btnFileTemplate);
      dropdown.appendChild(btnDelete);
      menuWrapper.appendChild(menuBtn);
      menuWrapper.appendChild(dropdown);
      inner.appendChild(menuWrapper);

      menuWrapper.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openGroupMenuFixed(dropdown, menuBtn);
      });
      menuWrapper.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
      });

      li.appendChild(inner);
      li.addEventListener('click', (e) => {
        if (e.target.closest('.item-menu__wrapper') || e.target.closest('.item-menu__dropdown')) return;
        openGroup(name);
      });
      groupList.appendChild(li);
    });

    mergedOnline.forEach(({ id, name }) => {
      const li = document.createElement('li');
      li.className = 'list-item list-item--group list-item--group-online' + (!state.allTasksSelected && state.currentGroupIsOnline && state.currentGroupId === id ? ' active' : '');
      li.dataset.group = name;
      li.dataset.groupId = id;
      li.dataset.online = 'true';
      const inner = document.createElement('div');
      inner.className = 'list-item__inner';
      inner.appendChild(iconFolder());
      const content = document.createElement('div');
      content.className = 'list-item__content';
      const titleSpan = document.createElement('span');
      titleSpan.className = 'list-item__title';
      titleSpan.textContent = name;
      content.appendChild(titleSpan);
      const badgeOnline = document.createElement('span');
      badgeOnline.className = 'list-item__type-badge list-item__type-badge--online';
      badgeOnline.textContent = 'Online';
      content.appendChild(badgeOnline);
      inner.appendChild(content);
      li.appendChild(inner);
      li.addEventListener('click', () => openOnlineGroup(id, name));
      groupList.appendChild(li);
    });
    applySidebarGroupFilter();
  }

  function getSidebarGroupFilter() {
    const active = document.querySelector('.sidebar__filter-btn.active');
    return (active && active.dataset.filter) || 'all';
  }

  function applySidebarGroupFilter() {
    const searchEl = document.getElementById('sidebar-group-search');
    const query = (searchEl && searchEl.value || '').trim().toLowerCase();
    const filter = getSidebarGroupFilter();
    if (!groupList) return;
    groupList.querySelectorAll('li').forEach((li) => {
      const titleEl = li.querySelector('.list-item__title');
      const title = (titleEl && titleEl.textContent || '').trim().toLowerCase();
      const matchText = !query || title.includes(query);
      const isAllTasks = li.dataset.allTasks === 'true';
      const isOnline = li.dataset.online === 'true';
      const matchType = isAllTasks || filter === 'all' || (filter === 'local' && !isOnline) || (filter === 'online' && isOnline);
      li.classList.toggle('list-item--filtered-hidden', !(matchText && matchType));
    });
  }

  function renderGroups(groups) {
    renderGroupsFromMerged({ local: Array.isArray(groups) ? groups : [], online: [] });
  }

  function renderNotes(notes) {
    noteList.innerHTML = '';
    notes.forEach((note) => {
      const { fileName, displayName, updatedAt } = note;
      const li = document.createElement('li');
      li.className = 'list-item list-item--note' + (state.currentNoteFileName === fileName ? ' active' : '');
      li.dataset.file = fileName;
      if (note.id) li.dataset.noteId = note.id;

      const inner = document.createElement('div');
      inner.className = 'list-item__inner';

      inner.appendChild(iconNote());

      const content = document.createElement('div');
      content.className = 'list-item__content';
      const titleEl = document.createElement('div');
      titleEl.className = 'list-item__title';
      titleEl.textContent = displayName;
      const metaEl = document.createElement('div');
      metaEl.className = 'list-item__meta';
      metaEl.textContent = updatedAt ? new Date(updatedAt).toLocaleString() : '';
      content.appendChild(titleEl);
      content.appendChild(metaEl);
      inner.appendChild(content);

      const menuWrapper = document.createElement('div');
      menuWrapper.className = 'item-menu__wrapper';
      const menuBtn = document.createElement('button');
      menuBtn.type = 'button';
      menuBtn.className = 'item-menu';
      menuBtn.setAttribute('aria-label', 'Menu');
      menuBtn.innerHTML = '<span class="item-menu__icon">⋯</span>';

      const dropdown = document.createElement('div');
      dropdown.className = 'item-menu__dropdown';
      const btnRename = document.createElement('button');
      btnRename.type = 'button';
      btnRename.setAttribute('data-action', 'rename');
      btnRename.textContent = 'Rename';
      btnRename.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllDropdowns();
        openInputDialog({
          title: 'Rename note',
          placeholder: 'Nama note',
          initialValue: displayName,
        }).then((newName) => {
          if (!newName || newName.trim() === displayName) return;
          if (state.currentGroupIsOnline && state.currentGroupId) {
            const noteId = note.id || fileName;
            const noteObj = state.notesInGroup.find((n) => (n.id || n.fileName) === noteId);
            const content = (noteObj && noteObj.content) != null ? noteObj.content : (state.currentNoteId === noteId ? getEditorContent() : '');
            saveNoteOnline(noteId, newName.trim(), content).then(() => {
              if (state.currentNoteFileName === fileName || state.currentNoteId === noteId) {
                if (noteTitle) noteTitle.value = newName.trim();
              }
              const idx = state.notesInGroup.findIndex((n) => (n.id || n.fileName) === noteId);
              if (idx >= 0) state.notesInGroup[idx].displayName = newName.trim();
              applySearchFilter();
            });
            return;
          }
          const newFileName =
            newName.trim().replace(/[/\\:*?"<>|]/g, '-').replace(/-+/g, '-') + '.md';
          window.notesAPI.renameNote(state.currentGroup, fileName, newFileName).then((res) => {
            if (res.ok) {
              if (state.currentNoteFileName === fileName) state.currentNoteFileName = res.fileName;
              loadNotesForGroup(state.currentGroup);
              if (noteTitle) noteTitle.value = res.fileName.replace(/\.md$/, '');
            } else {
              showToast('error', res.error || 'Gagal mengganti nama note.');
            }
          });
        });
      });
      const btnDelete = document.createElement('button');
      btnDelete.type = 'button';
      btnDelete.setAttribute('data-action', 'delete');
      btnDelete.textContent = 'Delete';
      btnDelete.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllDropdowns();
        openConfirmDialog('Hapus note "' + displayName + '"?').then((yes) => {
          if (!yes) return;
          if (state.currentGroupIsOnline && state.currentGroupId) {
            const noteId = note.id || fileName;
            deleteNoteOnline(noteId).then((ok) => {
              if (ok) {
                showToast('success', 'Note dihapus.');
                if (state.currentNoteFileName === fileName || state.currentNoteId === noteId) {
                  state.currentNoteFileName = null;
                  state.currentNoteId = null;
                  state.currentNoteContent = null;
                  setEditorContent('');
                  noteTitle.value = '';
                  setEditorEnabled(false);
                  noteTitle.readOnly = true;
                  if (crumbNote) crumbNote.textContent = 'No note selected';
                  setSaveStatus('');
                  updateEditorEmptyState();
                }
                state.notesInGroup = state.notesInGroup.filter((n) => (n.id || n.fileName) !== noteId);
                applySearchFilter();
              } else {
                showToast('error', 'Gagal menghapus note. Coba lagi.');
              }
            });
            return;
          }
          window.notesAPI.deleteNote(state.currentGroup, fileName).then((res) => {
            if (res.ok) {
              if (state.currentNoteFileName === fileName) {
                state.currentNoteFileName = null;
                state.currentNoteContent = null;
                setEditorContent('');
                noteTitle.value = '';
                setEditorEnabled(false);
                noteTitle.readOnly = true;
                if (crumbNote) crumbNote.textContent = 'No note selected';
                setSaveStatus('');
                updateEditorEmptyState();
              }
              loadNotesForGroup(state.currentGroup);
            } else {
              showToast('error', res.error || 'Gagal menghapus note.');
            }
          });
        });
      });
      dropdown.appendChild(btnRename);
      dropdown.appendChild(btnDelete);

      menuWrapper.appendChild(menuBtn);
      menuWrapper.appendChild(dropdown);
      inner.appendChild(menuWrapper);

      menuWrapper.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openNoteMenuFixed(dropdown, menuBtn, fileName, displayName);
      });
      menuWrapper.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
      });

      li.appendChild(inner);
      li.addEventListener('click', (e) => {
        if (e.target.closest('.item-menu__wrapper') || e.target.closest('.item-menu__dropdown')) return;
        openNote(fileName);
      });
      noteList.appendChild(li);
    });
  }

  function openGroup(name) {
    if (document.getElementById('app').classList.contains('settings-open')) closeSettingsPage();
    state.allTasksSelected = false;
    state.boardView = false;
    state.currentGroupIsOnline = false;
    state.currentGroupId = null;
    state.currentGroup = name;
    state.currentNoteFileName = null;
    state.currentNoteContent = null;
    state.currentNoteId = null;
    state.searchQuery = '';
    setEditorContent('');
    setEditorEnabled(false);
    noteTitle.value = '';
    noteTitle.readOnly = true;
    setSaveStatus('');
    updateEditorEmptyState();
    if (noteSearchInput) noteSearchInput.value = '';
    showNotesView();
    if (viewTabs) {
      viewTabs.style.display = '';
      viewTabs.querySelectorAll('.view-tab').forEach((t) => {
        t.classList.toggle('view-tab--active', t.dataset.view === 'notes');
      });
    }
    document.querySelectorAll('#group-list li').forEach((el) => {
      el.classList.toggle('active', el.dataset.allTasks === 'true' ? false : el.dataset.group === name);
    });
    btnNewNote.disabled = false;
    if (currentGroupLabel) currentGroupLabel.textContent = name;
    if (crumbGroup) crumbGroup.textContent = name;
    if (viewTabsBoard) viewTabsBoard.style.display = '';
    if (btnFlyingNote) btnFlyingNote.style.display = '';
    if (btnConvertToBoard) btnConvertToBoard.style.display = '';
    loadNotesForGroup(name);
  }

  function applySearchFilter() {
    const q = (state.searchQuery || '').trim().toLowerCase();
    const list = q
      ? state.notesInGroup.filter(
          (n) =>
            (n.displayName && n.displayName.toLowerCase().includes(q)) ||
            (n.fileName && n.fileName.toLowerCase().includes(q))
        )
      : state.notesInGroup;
    renderNotes(list);
  }

  function loadNotesForGroup(group) {
    if (state.currentGroupIsOnline && state.currentGroupId) {
      loadNotesForGroupOnline(state.currentGroupId);
      return Promise.resolve();
    }
    return withLoading(() =>
      window.notesAPI.listNotes(group).then((notes) => {
        state.notesInGroup = notes || [];
        applySearchFilter();
        const lastByGroup = getLastNoteByGroup();
        const lastFileName = lastByGroup[group];
        if (lastFileName && state.notesInGroup.some((n) => n.fileName === lastFileName)) {
          openNote(lastFileName);
        } else {
          updateEditorEmptyState();
        }
      })
    );
  }

  function openNote(fileName) {
    if (!state.currentGroup) return;
    state.currentNoteFileName = fileName;
    state.currentNoteContent = null;
    if (state.currentGroupIsOnline) {
      state.currentNoteId = fileName;
      const note = state.notesInGroup.find((n) => n.id === fileName || n.fileName === fileName);
      const displayName = (note && note.displayName) || fileName;
      setLastNoteByGroup(state.currentGroup, fileName);
      pushRecentNote(state.currentGroup, fileName, displayName);
      setEditorEnabled(true);
      noteTitle.readOnly = false;
      updateEditorEmptyState();
      document.querySelectorAll('#note-list li').forEach((el) => {
        el.classList.toggle('active', (el.dataset.file === fileName || el.dataset.noteId === fileName));
      });
      noteTitle.value = displayName;
      if (crumbNote) crumbNote.textContent = displayName;
      state.currentNoteContent = (note && note.content) || '';
      setEditorContent(state.currentNoteContent);
      return;
    }
    const displayName = fileName.replace(/\.md$/, '');
    setLastNoteByGroup(state.currentGroup, fileName);
    pushRecentNote(state.currentGroup, fileName, displayName);
    setEditorEnabled(true);
    noteTitle.readOnly = false;
    updateEditorEmptyState();
    document.querySelectorAll('#note-list li').forEach((el) => {
      el.classList.toggle('active', el.dataset.file === fileName);
    });
    noteTitle.value = displayName;
    if (crumbNote) crumbNote.textContent = displayName;
    withLoading(() =>
      window.notesAPI
        .readNote(state.currentGroup, fileName)
        .then((content) => {
          state.currentNoteContent = content;
          setEditorContent(content || '');
        })
        .catch(() => {
          setEditorContent('');
        })
    );
  }

  function debouncedSave() {
    if (state.saveTimeoutId) clearTimeout(state.saveTimeoutId);
    state.saveTimeoutId = setTimeout(() => {
      state.saveTimeoutId = null;
      if (!state.currentGroup || !state.currentNoteFileName) return;
      const content = getEditorContent();
      const title = noteTitle && noteTitle.value ? noteTitle.value.trim() : '';
      if (state.currentGroupIsOnline && state.currentNoteId) {
        setSaveStatus('Saving...');
        saveNoteOnline(state.currentNoteId, title, content);
        return;
      }
      setSaveStatus('Saving...');
      window.notesAPI
        .saveNote(state.currentGroup, state.currentNoteFileName, content)
        .then((ok) => {
          setSaveStatus(ok ? 'Saved' : 'Error saving');
          if (ok) setTimeout(() => setSaveStatus(''), 2000);
        });
    }, DEBOUNCE_MS);
  }

  async function saveNoteOnline(noteId, title, content) {
    const token = getOnlineToken();
    if (!token || !window.notesAPI.getSupabaseConfig) {
      setSaveStatus('Error saving');
      return;
    }
    const cfg = await window.notesAPI.getSupabaseConfig();
    const url = (cfg.supabaseUrl || '').replace(/\/$/, '');
    if (!url) {
      setSaveStatus('Error saving');
      return;
    }
    try {
      const res = await fetch(`${url}/functions/v1/raiho-notes`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: noteId, title: title || '(Untitled)', content: content || '' }),
      });
      if (res.status === 401) {
        clearOnlineSession();
        setSaveStatus('');
        showToast('error', 'Sesi habis. Silakan masuk lagi.');
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.note) {
        const idx = state.notesInGroup.findIndex((n) => n.id === noteId || n.fileName === noteId);
        if (idx >= 0) {
          state.notesInGroup[idx] = { ...state.notesInGroup[idx], title: data.note.title, content: data.note.content, displayName: (data.note.title || '').trim() || '(Untitled)' };
        }
        setSaveStatus('Saved');
        setTimeout(() => setSaveStatus(''), 2000);
      } else {
        setSaveStatus('');
        showToast('error', (data && data.error) || 'Gagal menyimpan. Coba lagi.');
      }
    } catch (e) {
      console.error('saveNoteOnline', e);
      setSaveStatus('');
      showToast('error', 'Koneksi gagal. Periksa jaringan.');
    }
  }

  async function deleteNoteOnline(noteId) {
    const token = getOnlineToken();
    if (!token || !window.notesAPI.getSupabaseConfig) return false;
    const cfg = await window.notesAPI.getSupabaseConfig();
    const url = (cfg.supabaseUrl || '').replace(/\/$/, '');
    if (!url) return false;
    try {
      const res = await fetch(`${url}/functions/v1/raiho-notes?id=${encodeURIComponent(noteId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        clearOnlineSession();
        showToast('error', 'Sesi habis. Silakan masuk lagi.');
        return false;
      }
      if (!res.ok) {
        showToast('error', 'Gagal menghapus note. Coba lagi.');
        return false;
      }
      return true;
    } catch (e) {
      console.error('deleteNoteOnline', e);
      showToast('error', 'Koneksi gagal. Periksa jaringan.');
      return false;
    }
  }

  function setupAutoSave() {
    noteEditor.addEventListener('input', () => debouncedSave());
  }

  const PASTE_IMAGE_MAX_WIDTH = 1200;

  function resizeAndCompressImage(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > PASTE_IMAGE_MAX_WIDTH || h > PASTE_IMAGE_MAX_WIDTH) {
          if (w > h) {
            h = Math.round((h * PASTE_IMAGE_MAX_WIDTH) / w);
            w = PASTE_IMAGE_MAX_WIDTH;
          } else {
            w = Math.round((w * PASTE_IMAGE_MAX_WIDTH) / h);
            h = PASTE_IMAGE_MAX_WIDTH;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(null); return; }
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(
          (blob) => {
            if (!blob) { resolve(null); return; }
            const reader = new FileReader();
            reader.onload = () => {
              const dataUrl = reader.result;
              const base64 = dataUrl.replace(/^data:image\/\w+;base64,/, '');
              resolve(base64);
            };
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
          },
          'image/png'
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Invalid image'));
      };
      img.src = url;
    });
  }

  function handleEditorPaste(e) {
    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        e.preventDefault();
        const file = items[i].getAsFile();
        if (!file || !state.currentGroup) return;
        resizeAndCompressImage(file).then((base64) => {
          if (!base64) return;
          window.notesAPI.savePastedImage(state.currentGroup, base64).then((res) => {
            if (res.ok) {
              const src = `note-asset://${encodeURIComponent(state.currentGroup)}/${res.relativePath}`;
              insertImageAtCursor(src);
            }
          });
        }).catch(() => {});
        return;
      }
    }
  }

  const BOARD_BLOCK_START = '[board]';
  const BOARD_BLOCK_END = '[/board]';

  /**
   * Mengambil daftar task hanya dari blok yang ditandai [board] ... [/board].
   * Satu baris = satu task. Mengabaikan teks di luar blok.
   */
  function parseNoteContentToTaskTitles() {
    const html = getEditorContent();
    if (!html || !html.trim()) return { titles: [], hasBlock: false };
    const div = document.createElement('div');
    div.innerHTML = html.replace(/<br\s*\/?>/gi, '\n');
    const text = (div.textContent || '').replace(/\r\n/g, '\n');
    const startTag = BOARD_BLOCK_START.toLowerCase();
    const endTag = BOARD_BLOCK_END.toLowerCase();
    const titles = [];
    let pos = 0;
    while (pos < text.length) {
      const startIdx = text.toLowerCase().indexOf(startTag, pos);
      if (startIdx === -1) break;
      const contentStart = startIdx + startTag.length;
      const endIdx = text.toLowerCase().indexOf(endTag, contentStart);
      if (endIdx === -1) break;
      const blockContent = text.slice(contentStart, endIdx).trim();
      blockContent.split(/\n/).forEach((line) => {
        const t = line.trim();
        if (t) titles.push(t);
      });
      pos = endIdx + endTag.length;
    }
    const hasBlock = text.toLowerCase().includes(startTag);
    return { titles, hasBlock };
  }

  let settingsCurrentPane = 'preference';
  let settingsCurrentAiProvider = 'openai';

  function openSettingsPage() {
    if (!panelSettings || !document.getElementById('app')) return;
    document.getElementById('app').classList.add('settings-open');
    panelSettings.classList.remove('hidden');
    panelSettings.setAttribute('aria-hidden', 'false');
    switchSettingsPane('preference');
    loadSettingsPage();
  }

  function closeSettingsPage() {
    if (!panelSettings || !document.getElementById('app')) return;
    saveSettingsAI();
    document.getElementById('app').classList.remove('settings-open');
    panelSettings.classList.add('hidden');
    panelSettings.setAttribute('aria-hidden', 'true');
  }

  function switchSettingsPane(pane) {
    settingsCurrentPane = pane;
    if (settingsPanePreference) settingsPanePreference.classList.toggle('hidden', pane !== 'preference');
    if (settingsPaneAi) settingsPaneAi.classList.toggle('hidden', pane !== 'ai');
    if (settingsPaneOnline) settingsPaneOnline.classList.toggle('hidden', pane !== 'online');
    [settingsNavPreference, settingsNavAi, settingsNavOnline].forEach((el) => {
      if (el) el.classList.toggle('active', el.dataset.pane === pane);
    });
    if (pane === 'ai') loadSettingsAIForm();
    if (pane === 'online') loadSettingsOnlinePane();
  }

  function loadSettingsPage() {
    window.notesAPI.getRootPath().then((p) => {
      if (settingsRootPath) settingsRootPath.value = p || '';
    });
    const theme = getTheme();
    [settingsThemeLight, settingsThemeDark].forEach((btn) => {
      if (!btn) return;
      btn.classList.toggle('active', btn.dataset.theme === theme);
    });
    if (settingsCurrentPane === 'ai') loadSettingsAIForm();
    if (settingsCurrentPane === 'online') loadSettingsOnlinePane();
  }

  function loadSettingsOnlinePane() {
    refreshSettingsOnlineUI();
  }

  function openAuthDialog(mode) {
    const dialog = document.getElementById('auth-dialog');
    if (!dialog) return;
    setAuthDialogMode(mode || 'login');
    dialog.classList.remove('hidden');
    document.body.addEventListener('keydown', onAuthDialogKeydown);
  }

  function closeAuthDialog() {
    const dialog = document.getElementById('auth-dialog');
    if (!dialog) return;
    dialog.classList.add('hidden');
    document.body.removeEventListener('keydown', onAuthDialogKeydown);
  }

  function onAuthDialogKeydown(e) {
    if (e.key === 'Escape') closeAuthDialog();
  }

  function setAuthDialogMode(mode) {
    const isLogin = mode === 'login';
    const loginBlock = document.getElementById('auth-dialog-login-block');
    const registerBlock = document.getElementById('auth-dialog-register-block');
    const tabLogin = document.getElementById('auth-dialog-tab-login');
    const tabRegister = document.getElementById('auth-dialog-tab-register');
    const switchText = document.getElementById('auth-dialog-switch-text');
    const switchBtn = document.getElementById('auth-dialog-switch-btn');
    if (loginBlock) loginBlock.classList.toggle('hidden', !isLogin);
    if (registerBlock) registerBlock.classList.toggle('hidden', isLogin);
    if (tabLogin) tabLogin.classList.toggle('active', isLogin);
    if (tabRegister) tabRegister.classList.toggle('active', !isLogin);
    if (switchText) switchText.textContent = isLogin ? 'Belum punya akun?' : 'Sudah punya akun?';
    if (switchBtn) switchBtn.textContent = isLogin ? 'Daftar' : 'Masuk';
    const errLogin = document.getElementById('auth-dialog-login-error');
    const errRegister = document.getElementById('auth-dialog-register-error');
    if (errLogin) errLogin.textContent = '';
    if (errRegister) errRegister.textContent = '';
  }

  function submitAuthDialogLogin() {
    const emailEl = document.getElementById('auth-dialog-login-email');
    const p = document.getElementById('auth-dialog-login-password');
    const errEl = document.getElementById('auth-dialog-login-error');
    if (!emailEl || !p || !errEl) return;
    errEl.textContent = '';
    const loadingText = document.getElementById('global-loading-text');
    if (loadingText) loadingText.textContent = 'Masuk…';
    showLoading();
    onlineLogin(emailEl.value, p.value)
      .then((res) => {
        if (res.ok) {
          const name = (res.user && (res.user.display_name || res.user.email)) ? (res.user.display_name || res.user.email) : '!';
          showToast('success', 'Berhasil masuk. Selamat datang, ' + name);
          closeAuthDialog();
          refreshSettingsOnlineUI();
          if (typeof loadMergedGroups === 'function') loadMergedGroups().then((merged) => renderGroupsFromMerged(merged));
        } else {
          errEl.textContent = res.error || 'Login gagal';
        }
      })
      .finally(() => {
        hideLoading();
        if (loadingText) loadingText.textContent = 'Working…';
      });
  }

  function submitAuthDialogRegister() {
    const emailEl = document.getElementById('auth-dialog-register-email');
    const p = document.getElementById('auth-dialog-register-password');
    const displayNameEl = document.getElementById('auth-dialog-register-display-name');
    const errEl = document.getElementById('auth-dialog-register-error');
    if (!emailEl || !p || !errEl) return;
    errEl.textContent = '';
    const loadingText = document.getElementById('global-loading-text');
    if (loadingText) loadingText.textContent = 'Mendaftar…';
    showLoading();
    onlineRegister({
      email: emailEl.value,
      password: p.value,
      display_name: displayNameEl && displayNameEl.value ? displayNameEl.value.trim() : undefined,
    })
      .then((res) => {
        if (res.ok) {
          const name = (res.user && (res.user.display_name || res.user.email)) ? (res.user.display_name || res.user.email) : '!';
          showToast('success', 'Akun berhasil dibuat. Selamat datang, ' + name);
          closeAuthDialog();
          refreshSettingsOnlineUI();
          if (typeof loadMergedGroups === 'function') loadMergedGroups().then((merged) => renderGroupsFromMerged(merged));
        } else {
          errEl.textContent = res.error || 'Daftar gagal';
        }
      })
      .finally(() => {
        hideLoading();
        if (loadingText) loadingText.textContent = 'Working…';
      });
  }

  function refreshSettingsOnlineUI() {
    const user = getOnlineUser();
    const userBlock = document.getElementById('settings-online-user');
    const emptyBlock = document.getElementById('settings-online-empty');
    const usernameEl = document.getElementById('settings-online-username');
    const emailEl = document.getElementById('settings-online-email');
    const initialEl = document.getElementById('settings-online-initial');
    if (userBlock && emptyBlock) {
      if (user && (user.email || user.id)) {
        userBlock.classList.remove('hidden');
        emptyBlock.classList.add('hidden');
        const displayName = user.display_name || user.email || user.username || '(user)';
        if (usernameEl) usernameEl.textContent = displayName;
        if (emailEl) {
          emailEl.textContent = user.email || '';
          emailEl.classList.toggle('hidden', !user.email);
        }
        if (initialEl) initialEl.textContent = (displayName.charAt(0) || '?').toUpperCase();
      } else {
        userBlock.classList.add('hidden');
        emptyBlock.classList.remove('hidden');
      }
    }
    updateSidebarOnlineIndicator();
  }

  function showLoginPromptDialog() {
    const dialog = document.getElementById('login-prompt-dialog');
    if (!dialog) return;
    const skipBtn = document.getElementById('login-prompt-skip');
    const loginBtn = document.getElementById('login-prompt-login');
    if (!skipBtn || !loginBtn) return;
    function closeDialog() {
      dialog.classList.add('hidden');
      skipBtn.removeEventListener('click', onSkip);
      loginBtn.removeEventListener('click', onLogin);
      const backdrop = dialog.querySelector('.dialog__backdrop');
      if (backdrop) backdrop.removeEventListener('click', onSkip);
    }
    function onSkip() {
      closeDialog();
    }
    function onLogin() {
      closeDialog();
      openAuthDialog('login');
    }
    skipBtn.addEventListener('click', onSkip);
    loginBtn.addEventListener('click', onLogin);
    const backdrop = dialog.querySelector('.dialog__backdrop');
    if (backdrop) backdrop.addEventListener('click', onSkip);
    dialog.classList.remove('hidden');
  }

  function updateSidebarOnlineIndicator() {
    const el = document.getElementById('sidebar-online-indicator');
    const guestEl = document.getElementById('sidebar-guest-card');
    const userEl = document.getElementById('sidebar-online-user');
    const initialEl = document.getElementById('sidebar-online-initial');
    if (!el || !userEl) return;
    const user = getOnlineUser();
    if (user && (user.email || user.id)) {
      el.classList.remove('hidden');
      if (guestEl) guestEl.classList.add('hidden');
      const displayName = user.display_name || user.email || user.username || '';
      userEl.textContent = displayName;
      if (initialEl) initialEl.textContent = (displayName.charAt(0) || '?').toUpperCase();
    } else {
      el.classList.add('hidden');
      if (guestEl) guestEl.classList.remove('hidden');
    }
  }

  function populateAiModelSelect(provider) {
    const select = document.getElementById('settings-ai-model-select');
    if (!select) return;
    const opts = AI_MODEL_OPTIONS[provider] || AI_MODEL_OPTIONS.openai;
    select.innerHTML = '';
    opts.forEach(({ value, label }) => {
      const opt = document.createElement('option');
      opt.value = value;
      opt.textContent = label;
      select.appendChild(opt);
    });
    const customOpt = document.createElement('option');
    customOpt.value = AI_MODEL_CUSTOM_VALUE;
    customOpt.textContent = 'Lainnya (ketik manual)';
    select.appendChild(customOpt);
  }

  function onAiModelSelectChange() {
    const select = document.getElementById('settings-ai-model-select');
    const customWrap = document.getElementById('settings-ai-model-custom-wrap');
    if (!select || !customWrap) return;
    customWrap.classList.toggle('hidden', select.value !== AI_MODEL_CUSTOM_VALUE);
  }

  async function fetchAIConfigFromCloud() {
    const token = getOnlineToken();
    if (!token || !window.notesAPI.getSupabaseConfig) return null;
    const cfg = await window.notesAPI.getSupabaseConfig();
    const url = (cfg.supabaseUrl || '').replace(/\/$/, '');
    if (!url) return null;
    try {
      const res = await fetch(`${url}/functions/v1/raiho-ai-config`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => ({}));
      return data.config || null;
    } catch {
      return null;
    }
  }

  async function saveAIConfigToCloud(fullConfig) {
    const token = getOnlineToken();
    if (!token || !window.notesAPI.getSupabaseConfig) return false;
    const cfg = await window.notesAPI.getSupabaseConfig();
    const url = (cfg.supabaseUrl || '').replace(/\/$/, '');
    if (!url) return false;
    try {
      const res = await fetch(`${url}/functions/v1/raiho-ai-config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ config: fullConfig }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  function loadSettingsAIForm() {
    if (!window.notesAPI.getAIConfig) return;
    (async () => {
      const user = getOnlineUser();
      const token = getOnlineToken();
      if (user && token) {
        const remote = await fetchAIConfigFromCloud();
        if (remote && typeof remote === 'object' && (remote.currentProvider || remote.providers)) {
          const local = await window.notesAPI.getAIConfig();
          const merged = {
            currentProvider: remote.currentProvider || (local && local.currentProvider) || 'openai',
            providers: {
              openai: { ...(local && local.providers && local.providers.openai), ...(remote.providers && remote.providers.openai) },
              gemini: { ...(local && local.providers && local.providers.gemini), ...(remote.providers && remote.providers.gemini) },
              claude: { ...(local && local.providers && local.providers.claude), ...(remote.providers && remote.providers.claude) },
            },
          };
          await window.notesAPI.setAIConfig({ fullConfig: true, ...merged });
        }
      }
      const cfg = await window.notesAPI.getAIConfig();
      if (!cfg || !cfg.providers) return;
      settingsCurrentAiProvider = cfg.currentProvider || 'openai';
      const p = cfg.providers[settingsCurrentAiProvider] || {};
      if (settingsAiKey) settingsAiKey.value = p.apiKey || '';
      const model = (p.model || '').trim();
      const select = document.getElementById('settings-ai-model-select');
      const customWrap = document.getElementById('settings-ai-model-custom-wrap');
      populateAiModelSelect(settingsCurrentAiProvider);
      if (select) {
        const opts = AI_MODEL_OPTIONS[settingsCurrentAiProvider] || AI_MODEL_OPTIONS.openai;
        const found = opts.some((o) => o.value === model);
        if (found) {
          select.value = model;
          if (customWrap) customWrap.classList.add('hidden');
        } else {
          select.value = AI_MODEL_CUSTOM_VALUE;
          if (settingsAiModel) settingsAiModel.value = model;
          if (customWrap) customWrap.classList.remove('hidden');
        }
      } else if (settingsAiModel) {
        settingsAiModel.value = model;
      }
      updateSettingsProviderTabs(settingsCurrentAiProvider);
    })();
  }

  function updateSettingsProviderTabs(provider) {
    if (!settingsAiProviders) return;
    settingsAiProviders.querySelectorAll('.settings__provider-tab').forEach((tab) => {
      tab.classList.toggle('active', (tab.dataset.provider || '') === provider);
    });
  }

  function getSelectedAiModel() {
    const select = document.getElementById('settings-ai-model-select');
    if (!select) return (settingsAiModel && settingsAiModel.value.trim()) || '';
    if (select.value === AI_MODEL_CUSTOM_VALUE) {
      return (settingsAiModel && settingsAiModel.value.trim()) || '';
    }
    return select.value || '';
  }

  function saveSettingsAI() {
    if (!window.notesAPI.setAIConfig) return;
    const apiKey = settingsAiKey ? settingsAiKey.value.trim() : '';
    const model = getSelectedAiModel();
    window.notesAPI.setAIConfig({
      provider: settingsCurrentAiProvider,
      apiKey,
      model: model || undefined,
    });
    window.notesAPI.getAIConfig().then((fullConfig) => {
      if (getOnlineToken() && fullConfig) saveAIConfigToCloud(fullConfig);
    });
  }

  function saveCurrentProviderAndSwitch(newProvider) {
    if (!window.notesAPI.setAIConfig) return;
    const apiKey = settingsAiKey ? settingsAiKey.value.trim() : '';
    const model = getSelectedAiModel();
    window.notesAPI.setAIConfig({
      provider: settingsCurrentAiProvider,
      apiKey,
      model: model || undefined,
    });
    window.notesAPI.setAIConfig({ currentProvider: newProvider });
    settingsCurrentAiProvider = newProvider;
    window.notesAPI.getAIConfig().then((fullConfig) => {
      if (getOnlineToken() && fullConfig) saveAIConfigToCloud(fullConfig);
    });
    loadSettingsAIForm();
  }

  function openAISettingsDialog() {
    openSettingsPage();
  }

  function closeAISettingsDialog() {
    if (aiSettingsDialog) aiSettingsDialog.classList.add('hidden');
  }

  function saveAISettings() {
    const apiKey = aiSettingsKey ? aiSettingsKey.value.trim() : '';
    const model = (aiSettingsModel && aiSettingsModel.value.trim()) || 'gpt-4o-mini';
    window.notesAPI.setAIConfig({ apiKey, model });
    closeAISettingsDialog();
  }

  const CONVERT_TO_BOARD_HELP =
    'Convert ke Board (manual):\n\n' +
    '1. Tandai bagian note yang mau jadi task dengan blok:\n\n' +
    '   [board]\n' +
    '   Task pertama\n' +
    '   Task kedua\n' +
    '   [/board]\n\n' +
    '2. Satu baris di dalam blok = satu task. Teks di luar blok tidak diubah.\n\n' +
    '3. Klik tombol "→ Board" di toolbar.\n\n' +
    '4. Task dari blok [board] akan masuk ke kolom Backlog. Bisa ada beberapa blok [board] dalam satu note.';

  function convertNoteToBoard(onSwitchedToBoard) {
    if (!state.currentGroup || !state.currentNoteFileName) return;
    const { titles, hasBlock } = parseNoteContentToTaskTitles();
    if (titles.length === 0) {
      const msg = hasBlock ? 'Blok [board] ditemukan tetapi tidak ada baris task. Tambahkan minimal satu baris di antara [board] dan [/board].' : CONVERT_TO_BOARD_HELP;
      showToast('info', msg);
      setTimeout(() => { if (noteEditor) noteEditor.focus(); }, 0);
      return;
    }
    window.notesAPI.loadBoard(state.currentGroup).then((data) => {
      const backlog = data.columns.find((c) => c.id === 'backlog');
      if (!backlog) return;
      const now = new Date().toISOString();
      titles.forEach((title) => {
        backlog.tasks.push({
          id: generateTaskId(),
          title,
          description: '',
          createdAt: now,
        });
      });
      return window.notesAPI.saveBoard(state.currentGroup, data);
    }).then(() => {
      if (typeof onSwitchedToBoard === 'function') onSwitchedToBoard();
    }).catch((err) => {
      showToast('error', 'Gagal convert ke board: ' + (err && err.message ? err.message : 'Unknown error'));
      setTimeout(() => { if (noteEditor) noteEditor.focus(); }, 0);
    });
  }

  function getCurrentBlock() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    let node = sel.anchorNode;
    if (!node || !noteEditor) return null;
    if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;
    while (node && node !== noteEditor) {
      const tag = (node.tagName || '').toUpperCase();
      if (['P', 'DIV', 'LI', 'H1', 'H2', 'H3'].includes(tag)) return node;
      node = node.parentElement;
    }
    return noteEditor;
  }

  function tryConvertToList() {
    const block = getCurrentBlock();
    if (!block) return;
    const text = (block.textContent || '').trim();
    if (text !== '1. ' && text !== '- ') return;
    if (block === noteEditor) {
      noteEditor.innerHTML = '';
      document.execCommand(text === '1. ' ? 'insertOrderedList' : 'insertUnorderedList', false, null);
    } else {
      block.textContent = '';
      block.innerHTML = '<br>';
      document.execCommand(text === '1. ' ? 'insertOrderedList' : 'insertUnorderedList', false, null);
    }
    noteEditor.dispatchEvent(new InputEvent('input', { bubbles: true }));
  }

  function handleFormatCommand(cmd) {
    if (cmd === 'highlight') return;
    document.execCommand(cmd, false, null);
    noteEditor.focus();
    noteEditor.dispatchEvent(new InputEvent('input', { bubbles: true }));
  }

  function applyHighlightColor(hex) {
    document.execCommand('backColor', false, hex);
    noteEditor.focus();
    noteEditor.dispatchEvent(new InputEvent('input', { bubbles: true }));
  }

  function wireFormatToolbar() {
    if (!formatToolbar) return;
    const highlightPalette = document.getElementById('highlight-palette');
    const cmdHighlight = document.getElementById('cmd-highlight');

    formatToolbar.querySelectorAll('.toolbar-btn[data-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        handleFormatCommand(btn.dataset.cmd);
      });
    });

    if (cmdHighlight && highlightPalette) {
      cmdHighlight.addEventListener('click', (e) => {
        if (cmdHighlight.disabled) return;
        e.stopPropagation();
        const isOpen = highlightPalette.classList.toggle('open');
        cmdHighlight.setAttribute('aria-expanded', isOpen);
      });
      highlightPalette.querySelectorAll('.highlight-swatch').forEach((swatch) => {
        swatch.addEventListener('click', (e) => {
          e.stopPropagation();
          const color = swatch.getAttribute('data-color');
          if (color) applyHighlightColor(color);
          highlightPalette.classList.remove('open');
          cmdHighlight.setAttribute('aria-expanded', 'false');
        });
      });
    }
  }

  function closeHighlightPalette() {
    const palette = document.getElementById('highlight-palette');
    const cmdHighlight = document.getElementById('cmd-highlight');
    if (palette) palette.classList.remove('open');
    if (cmdHighlight) cmdHighlight.setAttribute('aria-expanded', 'false');
  }

  function openNewGroupDialog() {
    return new Promise((resolve) => {
      const dialog = document.getElementById('new-group-dialog');
      const input = document.getElementById('new-group-name');
      const cancelBtn = document.getElementById('new-group-cancel');
      const okBtn = document.getElementById('new-group-ok');
      const localRadio = document.querySelector('input[name="new-group-type"][value="local"]');
      const onlineRadio = document.querySelector('input[name="new-group-type"][value="online"]');
      if (!dialog || !input || !okBtn || !cancelBtn) {
        resolve(null);
        return;
      }
      input.value = '';
      if (localRadio) localRadio.checked = true;
      function close(result) {
        dialog.classList.add('hidden');
        input.value = '';
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        if (dialog.querySelector('.dialog__backdrop')) dialog.querySelector('.dialog__backdrop').removeEventListener('click', onCancel);
        resolve(result);
      }
      function onOk() {
        const name = (input.value || '').trim();
        if (!name) return;
        const type = onlineRadio && onlineRadio.checked ? 'online' : 'local';
        close({ name, type });
      }
      function onCancel() {
        close(null);
      }
      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
      const backdrop = dialog.querySelector('.dialog__backdrop');
      if (backdrop) backdrop.addEventListener('click', onCancel);
      dialog.classList.remove('hidden');
      input.focus();
    });
  }

  async function handleNewGroup() {
    const result = await openNewGroupDialog();
    if (!result) return;
    const { name, type } = result;
    if (type === 'online') {
      const token = getOnlineToken();
      if (!token || !window.notesAPI.getSupabaseConfig) {
        showToast('error', 'Silakan masuk dulu (Pengaturan → Online).');
        return;
      }
      const cfg = await window.notesAPI.getSupabaseConfig();
      const url = (cfg.supabaseUrl || '').replace(/\/$/, '');
      if (!url) {
        showToast('error', 'Backend belum diatur. Hubungi pengembang.');
        return;
      }
      setSaveStatus('Membuat grup...');
      try {
        const res = await fetch(`${url}/functions/v1/raiho-groups`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ name }),
        });
        const data = await res.json().catch(() => ({}));
        setSaveStatus('');
        if (res.status === 401) {
          clearOnlineSession();
          showToast('error', 'Sesi habis. Silakan masuk lagi.');
          return;
        }
        if (res.ok && data.group) {
          showToast('success', 'Grup "' + (data.group.name || name) + '" berhasil dibuat.');
          const merged = await loadMergedGroups();
          renderGroupsFromMerged(merged);
          openOnlineGroup(data.group.id, data.group.name || name);
        } else {
          showToast('error', (data && data.error) || 'Gagal membuat grup. Coba lagi.');
        }
      } catch (e) {
        console.error('handleNewGroup online', e);
        setSaveStatus('');
        showToast('error', 'Koneksi gagal. Periksa jaringan.');
      }
      return;
    }
    await withLoading(() =>
      window.notesAPI.createGroup(name).then((res) => {
        if (res.ok) {
          loadMergedGroups().then((merged) => {
            renderGroupsFromMerged(merged);
            openGroup(res.name);
          });
        } else {
          showToast('error', res.error || 'Gagal membuat grup.');
        }
      })
    );
  }

  async function handleNewNote() {
    if (!state.currentGroup) return;
    if (state.currentGroupIsOnline && state.currentGroupId) {
      const token = getOnlineToken();
      if (!token || !window.notesAPI.getSupabaseConfig) {
        showToast('error', 'Silakan masuk dulu.');
        return;
      }
      const cfg = await window.notesAPI.getSupabaseConfig();
      const url = (cfg.supabaseUrl || '').replace(/\/$/, '');
      if (!url) {
        showToast('error', 'Backend belum diatur.');
        return;
      }
      setSaveStatus('Membuat...');
      try {
        const res = await fetch(`${url}/functions/v1/raiho-notes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ group_id: state.currentGroupId, title: 'New note', content: '' }),
        });
        const data = await res.json().catch(() => ({}));
        setSaveStatus('');
        if (res.status === 401) {
          clearOnlineSession();
          showToast('error', 'Sesi habis. Silakan masuk lagi.');
          return;
        }
        if (res.ok && data.note) {
          const n = data.note;
          state.notesInGroup.push({
            id: n.id,
            fileName: n.id,
            displayName: (n.title || '').trim() || '(Untitled)',
            updatedAt: n.updated_at,
            content: n.content,
          });
          applySearchFilter();
          openNote(n.id);
          showToast('success', 'Note baru dibuat.');
        } else {
          showToast('error', (data && data.error) || 'Gagal membuat note. Coba lagi.');
        }
      } catch (e) {
        console.error('handleNewNote online', e);
        showToast('error', 'Koneksi gagal. Periksa jaringan.');
      }
      return;
    }
    await withLoading(() =>
      window.notesAPI.createNote(state.currentGroup, null).then((res) => {
        if (res.ok) {
          loadNotesForGroup(state.currentGroup);
          openNote(res.fileName);
        } else {
          showToast('error', res.error || 'Gagal membuat note.');
        }
      })
    );
  }

  function wireEvents() {
    document.addEventListener('click', (e) => {
      if (e.target.closest('.item-menu__wrapper')) return;
      closeAllDropdowns();
      if (!e.target.closest('.highlight-wrap')) closeHighlightPalette();
    });


    if (window.windowAPI) {
      window.windowAPI.isMaximized().then(updateWindowButtonState);
      window.windowAPI.onMaximizeChange(updateWindowButtonState);
      windowMinimizeBtn?.addEventListener('click', () => window.windowAPI.minimize());
      windowToggleMaximizeBtn?.addEventListener('click', () => window.windowAPI.toggleMaximize());
      const windowCloseBtn = document.getElementById('window-close');
      windowCloseBtn?.addEventListener('click', () => window.windowAPI.close());
    }
    if (themeToggle) {
      themeToggle.addEventListener('click', () => {
        setTheme(getTheme() === 'light' ? 'dark' : 'light');
      });
    }
    if (btnNewGroup) btnNewGroup.addEventListener('click', handleNewGroup);
    if (btnNewNote) btnNewNote.addEventListener('click', handleNewNote);
    function performLogout() {
      clearOnlineSession();
      refreshSettingsOnlineUI();
      if (state.currentGroupIsOnline) {
        state.currentGroupIsOnline = false;
        state.currentGroupId = null;
        state.currentGroup = null;
        state.currentNoteFileName = null;
        state.currentNoteId = null;
        setEditorContent('');
        setEditorEnabled(false);
        if (currentGroupLabel) currentGroupLabel.textContent = 'Select a group';
        if (crumbGroup) crumbGroup.textContent = '–';
        if (crumbNote) crumbNote.textContent = 'No note selected';
      }
      loadMergedGroups().then((merged) => renderGroupsFromMerged(merged));
    }

    const sidebarOnlineLogout = document.getElementById('sidebar-online-logout');
    if (sidebarOnlineLogout) {
      sidebarOnlineLogout.addEventListener('click', () => {
        openConfirmDialog('Yakin ingin keluar dari akun?').then((yes) => {
          if (yes) performLogout();
        });
      });
    }
    if (sidebarToggle) {
      sidebarToggle.addEventListener('click', () => {
        appEl.classList.toggle('sidebar-hidden');
        sidebarToggle.setAttribute(
          'title',
          appEl.classList.contains('sidebar-hidden') ? 'Tampilkan sidebar' : 'Sembunyikan sidebar'
        );
      });
    }
    const sidebarGroupSearch = document.getElementById('sidebar-group-search');
    if (sidebarGroupSearch) {
      sidebarGroupSearch.addEventListener('input', () => applySidebarGroupFilter());
    }
    document.querySelectorAll('.sidebar__filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.sidebar__filter-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        applySidebarGroupFilter();
      });
    });
    if (noteSearchInput) {
      noteSearchInput.addEventListener('input', () => {
        state.searchQuery = noteSearchInput.value;
        applySearchFilter();
      });
    }
    if (noteEditor) {
      noteEditor.addEventListener('paste', handleEditorPaste);
      noteEditor.addEventListener('click', (e) => {
        const sketchSave = e.target.closest('.editor-sketch-save');
        if (sketchSave) {
          e.preventDefault();
          handleSketchSave(sketchSave);
          return;
        }
        const img = e.target.closest('.editor-pasted-image');
        if (img) {
          e.preventDefault();
          selectImage(img);
        } else {
          deselectImage();
        }
      });
      noteEditor.addEventListener('keyup', (e) => {
        if (e.key === ' ' || e.key === '.') tryConvertToList();
      });
    }
    if (imageResizeSmaller) {
      imageResizeSmaller.addEventListener('click', () => resizeSelectedImage(-IMAGE_RESIZE_STEP_PX));
    }
    if (imageResizeLarger) {
      imageResizeLarger.addEventListener('click', () => resizeSelectedImage(IMAGE_RESIZE_STEP_PX));
    }
    wireFormatToolbar();
    noteTitle.addEventListener('blur', () => {
      if (!state.currentGroup || !state.currentNoteFileName) return;
      const newTitle = noteTitle.value.trim();
      const displayName = state.currentNoteFileName.replace(/\.md$/, '');
      if (!newTitle || newTitle === displayName) return;
      const newFileName = newTitle.replace(/[/\\:*?"<>|]/g, '-').replace(/-+/g, '-').trim() + '.md';
      if (newFileName === state.currentNoteFileName) return;
      window.notesAPI
        .renameNote(state.currentGroup, state.currentNoteFileName, newFileName)
        .then((res) => {
          if (res.ok) {
            state.currentNoteFileName = res.fileName;
            loadNotesForGroup(state.currentGroup);
          } else {
            showToast('error', res.error || 'Gagal mengganti nama note.');
          }
        });
    });
    setupAutoSave();

    function setViewTabsActive(view) {
      viewTabs?.querySelectorAll('.view-tab').forEach((t) => t.classList.toggle('view-tab--active', t.dataset.view === view));
      viewTabsBoard?.querySelectorAll('.view-tab').forEach((t) => t.classList.toggle('view-tab--active', t.dataset.view === view));
    }

    function switchToNotesView() {
      state.boardView = false;
      destroyBoardSortables();
      state.boardData = null;
      setViewTabsActive('notes');
      showNotesView();
    }

    function switchToBoardView() {
      if (!state.currentGroup) return;
      state.boardView = true;
      setViewTabsActive('board');
      showBoardView();
      boardTitle.textContent = state.currentGroup + ' – Board';
      boardAddTaskBtn.disabled = false;
      loadSortableJS().then(() => {
        window.notesAPI.loadBoard(state.currentGroup).then((data) => {
          state.boardData = data;
          renderBoard(state.boardData, { showGroupBadge: false });
        });
      }).catch(() => {
        window.notesAPI.loadBoard(state.currentGroup).then((data) => {
          state.boardData = data;
          renderBoard(state.boardData, { showGroupBadge: false });
        });
      });
    }

    if (viewTabs) {
      viewTabs.querySelectorAll('.view-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          const view = tab.dataset.view;
          if (view === 'board') switchToBoardView();
          else if (view === 'notes') switchToNotesView();
        });
      });
    }

    if (viewTabsBoard) {
      viewTabsBoard.querySelectorAll('.view-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          const view = tab.dataset.view;
          if (view === 'notes') switchToNotesView();
          else if (view === 'board') switchToBoardView();
        });
      });
    }

    if (boardAddTaskBtn) {
      boardAddTaskBtn.addEventListener('click', () => {
        if (state.allTasksSelected) return;
        if (state.currentGroup && state.boardData) openTaskDialog('backlog');
      });
    }
    if (btnConvertToBoard) {
      btnConvertToBoard.addEventListener('click', () => convertNoteToBoard(switchToBoardView));
    }
    if (btnSettings) {
      btnSettings.addEventListener('click', openSettingsPage);
    }
    const settingsBack = document.getElementById('settings-back');
    if (settingsBack) settingsBack.addEventListener('click', closeSettingsPage);
    if (settingsNavPreference) settingsNavPreference.addEventListener('click', () => switchSettingsPane('preference'));
    if (settingsNavAi) settingsNavAi.addEventListener('click', () => switchSettingsPane('ai'));
    if (settingsNavOnline) settingsNavOnline.addEventListener('click', () => switchSettingsPane('online'));

    const sidebarAuthOpen = document.getElementById('sidebar-auth-open');
    if (sidebarAuthOpen) sidebarAuthOpen.addEventListener('click', () => openAuthDialog('login'));
    const settingsProfileOpenAuth = document.getElementById('settings-profile-open-auth');
    if (settingsProfileOpenAuth) settingsProfileOpenAuth.addEventListener('click', () => openAuthDialog('login'));

    const authDialog = document.getElementById('auth-dialog');
    const authDialogClose = document.getElementById('auth-dialog-close');
    const authDialogBackdrop = authDialog && authDialog.querySelector('.auth-dialog__backdrop');
    if (authDialogClose) authDialogClose.addEventListener('click', closeAuthDialog);
    if (authDialogBackdrop) authDialogBackdrop.addEventListener('click', closeAuthDialog);
    const authTabLogin = document.getElementById('auth-dialog-tab-login');
    const authTabRegister = document.getElementById('auth-dialog-tab-register');
    if (authTabLogin) authTabLogin.addEventListener('click', () => setAuthDialogMode('login'));
    if (authTabRegister) authTabRegister.addEventListener('click', () => setAuthDialogMode('register'));
    const authSwitchBtn = document.getElementById('auth-dialog-switch-btn');
    if (authSwitchBtn) {
      authSwitchBtn.addEventListener('click', () => {
        const registerBlock = document.getElementById('auth-dialog-register-block');
        setAuthDialogMode(registerBlock && !registerBlock.classList.contains('hidden') ? 'login' : 'register');
      });
    }
    const authDialogLoginBtn = document.getElementById('auth-dialog-login-btn');
    if (authDialogLoginBtn) authDialogLoginBtn.addEventListener('click', submitAuthDialogLogin);
    const authDialogRegisterBtn = document.getElementById('auth-dialog-register-btn');
    if (authDialogRegisterBtn) authDialogRegisterBtn.addEventListener('click', submitAuthDialogRegister);
    const settingsOnlineLogout = document.getElementById('settings-online-logout');
    if (settingsOnlineLogout) {
      settingsOnlineLogout.addEventListener('click', () => {
        openConfirmDialog('Yakin ingin keluar dari akun?').then((yes) => {
          if (yes) performLogout();
        });
      });
    }
    if (settingsAiProviders) {
      settingsAiProviders.querySelectorAll('.settings__provider-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          const provider = tab.dataset.provider;
          if (provider && provider !== settingsCurrentAiProvider) saveCurrentProviderAndSwitch(provider);
        });
      });
    }
    const settingsAiModelSelect = document.getElementById('settings-ai-model-select');
    if (settingsAiModelSelect) {
      settingsAiModelSelect.addEventListener('change', onAiModelSelectChange);
    }
    const settingsAiTestBtn = document.getElementById('settings-ai-test-btn');
    const settingsAiTestMessage = document.getElementById('settings-ai-test-message');
    if (settingsAiTestBtn) {
      settingsAiTestBtn.addEventListener('click', async () => {
        const apiKey = (settingsAiKey && settingsAiKey.value) ? settingsAiKey.value.trim() : '';
        if (!apiKey) {
          showToast('error', 'Masukkan API key terlebih dahulu.');
          if (settingsAiTestMessage) settingsAiTestMessage.textContent = '';
          return;
        }
        const model = getSelectedAiModel();
        if (settingsAiTestMessage) settingsAiTestMessage.textContent = 'Menguji…';
        settingsAiTestBtn.disabled = true;
        const loadingText = document.getElementById('global-loading-text');
        if (loadingText) loadingText.textContent = 'Menguji koneksi…';
        showLoading();
        try {
          const result = await window.notesAPI.testAIConnection({
            provider: settingsCurrentAiProvider,
            apiKey,
            model: model || undefined,
          });
          if (result && result.ok) {
            showToast('success', 'Koneksi berhasil. API key valid.');
            if (settingsAiTestMessage) settingsAiTestMessage.textContent = 'Koneksi berhasil.';
          } else {
            const err = (result && result.error) ? result.error : 'Koneksi gagal.';
            showToast('error', err);
            if (settingsAiTestMessage) settingsAiTestMessage.textContent = err;
          }
        } catch (e) {
          const err = (e && e.message) ? e.message : 'Gagal menguji koneksi.';
          showToast('error', err);
          if (settingsAiTestMessage) settingsAiTestMessage.textContent = err;
        } finally {
          hideLoading();
          if (loadingText) loadingText.textContent = 'Working…';
          settingsAiTestBtn.disabled = false;
          if (settingsAiTestMessage) setTimeout(() => { settingsAiTestMessage.textContent = ''; }, 5000);
        }
      });
    }
    if (settingsChangeRoot) {
      settingsChangeRoot.addEventListener('click', async () => {
        const folder = await window.notesAPI.selectFolder();
        if (!folder) return;
        const ok = await window.notesAPI.setRootPath(folder);
        if (ok) {
          if (settingsRootPath) settingsRootPath.value = folder;
          const merged = await loadMergedGroups();
          renderGroupsFromMerged(merged);
          showToast('success', 'Root folder berhasil diubah.');
        } else {
          showToast('error', 'Tidak bisa mengubah root folder.');
        }
      });
    }
    [settingsThemeLight, settingsThemeDark].forEach((btn) => {
      if (!btn) return;
      btn.addEventListener('click', () => {
        setTheme(btn.dataset.theme);
        [settingsThemeLight, settingsThemeDark].forEach((b) => b && b.classList.remove('active'));
        btn.classList.add('active');
      });
    });
    wireEmptyStateSettings();
    if (aiSettingsDialog) {
      const backdrop = aiSettingsDialog.querySelector('.dialog__backdrop');
      if (backdrop) backdrop.addEventListener('click', closeAISettingsDialog);
    }
    if (aiSettingsCancel) aiSettingsCancel.addEventListener('click', closeAISettingsDialog);
    if (aiSettingsSave) aiSettingsSave.addEventListener('click', saveAISettings);
    document.querySelectorAll('#ai-improve-presets .ai-action-dialog__preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#ai-improve-presets .ai-action-dialog__preset').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        aiImproveSelectedInstruction = btn.dataset.instruction || null;
      });
    });
    document.querySelectorAll('#ai-generate-presets .ai-action-dialog__preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#ai-generate-presets .ai-action-dialog__preset').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        aiGenerateSelectedPrompt = btn.dataset.prompt || null;
      });
    });

    if (btnAiImprove) {
      btnAiImprove.addEventListener('click', () => {
        if (!state.currentGroup || !state.currentNoteFileName) return;
        openAIImproveDialog().then((payload) => {
          if (!payload) return;
          setSaveStatus('Memperbaiki...');
          window.notesAPI.aiImprove(payload).then((res) => {
            setSaveStatus('');
            if (res.ok) {
              const html = '<div>' + aiResultToHtml(res.text) + '</div>';
              setEditorContent(html);
              showToast('success', 'Teks berhasil diperbaiki.');
            } else showToast('error', res.error || 'Gagal memperbaiki teks.');
          });
        });
      });
    }
    if (btnSketch) {
      btnSketch.addEventListener('click', insertSketchBlock);
    }
    if (btnFlyingNote) {
      btnFlyingNote.addEventListener('click', () => {
        if (!state.currentGroup || !state.currentNoteFileName) return;
        const content = getEditorContent();
        const theme = getTheme();
        if (window.flyingNoteAPI && window.flyingNoteAPI.openFlyingNote) {
          window.flyingNoteAPI.openFlyingNote(state.currentGroup, state.currentNoteFileName, content, theme);
        }
      });
    }
    if (btnAiGenerate) {
      btnAiGenerate.addEventListener('click', () => {
        if (!state.currentGroup || !state.currentNoteFileName) return;
        openAIGenerateDialog().then((payload) => {
          if (!payload) return;
          setSaveStatus('Generate...');
          window.notesAPI.aiGenerate(payload).then((res) => {
            setSaveStatus('');
            if (res.ok) {
              const html = '<div>' + aiResultToHtml(res.text) + '</div>';
              setEditorContent(html);
              showToast('success', 'Konten berhasil digenerate.');
            } else showToast('error', res.error || 'Gagal generate.');
          });
        });
      });
    }
  }

  async function init() {
    applySavedTheme();
    const rootPath = await window.notesAPI.getRootPath();
    if (!rootPath) {
      showRootPrompt();
      btnSelectRoot.addEventListener('click', async () => {
        await withLoading(async () => {
          const folder = await window.notesAPI.selectFolder();
          if (!folder) return;
          const ok = await window.notesAPI.setRootPath(folder);
          if (ok) {
            showApp();
            const merged = await loadMergedGroups();
            renderGroupsFromMerged(merged);
            updateSidebarOnlineIndicator();
            wireEvents();
            if (!getOnlineUser()) setTimeout(() => showLoginPromptDialog(), 600);
          } else {
            showToast('error', 'Tidak bisa mengatur root folder.');
          }
        });
      });
      return;
    }

    showApp();
    await withLoading(async () => {
      const merged = await loadMergedGroups();
      renderGroupsFromMerged(merged);
      updateSidebarOnlineIndicator();
    });

    wireEvents();
    setEditorEnabled(false);
    updateEditorEmptyState();

    if (!getOnlineUser()) {
      setTimeout(() => showLoginPromptDialog(), 600);
    }

    if (window.notesAPI.onOpenExternalFile) {
      window.notesAPI.onOpenExternalFile((data) => {
        if (!data || data.content === undefined) return;
        loadMergedGroups().then((merged) => {
          const group = state.currentGroup || (merged && merged.local && merged.local[0]);
          if (!group) {
            showToast('error', 'Pilih root folder dan buat group dulu.');
            return;
          }
          const suggestedTitle = (data.name || 'imported').replace(/\.[^.]+$/, '');
          window.notesAPI.createNote(group, suggestedTitle).then((res) => {
            if (!res || !res.ok) return;
            window.notesAPI.saveNote(group, res.fileName, data.content).then(() => {
              openGroup(group);
              openNote(res.fileName);
            });
          });
        });
      });
    }
    if (window.flyingNoteAPI && window.flyingNoteAPI.onFlyingNoteClosed) {
      window.flyingNoteAPI.onFlyingNoteClosed(() => {
        if (state.currentGroup && state.currentNoteFileName) {
          window.notesAPI.readNote(state.currentGroup, state.currentNoteFileName).then((content) => {
            if (content !== null) {
              state.currentNoteContent = content;
              setEditorContent(content);
            }
          });
        }
      });
    }
  }

  function setupLogoFallback() {
    [document.getElementById('sidebar-logo'), document.getElementById('root-prompt-logo'), document.getElementById('empty-state-logo')].forEach(
      (el) => {
        if (el) el.addEventListener('error', () => { el.style.display = 'none'; });
      }
    );
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupLogoFallback();
    init();
  });
})();
