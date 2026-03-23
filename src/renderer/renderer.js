import { createToast } from './ui/toast.js';
import { createLoadingController } from './ui/loading.js';
import { createDialogs } from './ui/dialogs.js';
import { createStore } from './state/store.js';
import { createNotesApi } from './ipc/notesApi.js';
import { createEditor } from './editor/editor.js';
import { createDashboardView } from './views/dashboard.js';
import { createVaultView } from './views/vault.js';
import { createGroupsView } from './views/groups.js';
import { createNotesView } from './views/notes.js';
import { createBoardView } from './views/board.js';

export function initRenderer() {
  const store = createStore({
    currentGroup: null,
    currentNoteFileName: null,
    currentNoteContent: null,
    saveTimeoutId: null,
    notesInGroup: [],
    searchQuery: '',
    allTasksSelected: false,
    dashboardSelected: true,
    boardView: false,
    boardData: null,
    boardSortables: [],
    currentGroupIsOnline: false,
    currentGroupId: null,
    currentNoteId: null,
    currentVaultGroup: null,
  });
  const state = store.getState();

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
  const splitterLeft = document.getElementById('splitter-left');
  const splitterRight = document.getElementById('splitter-right');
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
  const panelDashboard = document.getElementById('panel-dashboard');
  const dashboardSearchInput = document.getElementById('dashboard-search');
  const dashboardResultsEl = document.getElementById('dashboard-results');
  const dashboardResultsTitleEl = document.getElementById('dashboard-results-title');
  const dashboardResultsMetaEl = document.getElementById('dashboard-results-meta');
  const dashboardStatGroupsEl = document.getElementById('dashboard-stat-groups');
  const dashboardStatNotesEl = document.getElementById('dashboard-stat-notes');
  const dashboardStatTasksEl = document.getElementById('dashboard-stat-tasks');
  const dashboardOpenSettingsBtn = document.getElementById('dashboard-open-settings');
  const panelVault = document.getElementById('panel-vault');
  const vaultSubtitleEl = document.getElementById('vault-subtitle');
  const vaultBackDashboardBtn = document.getElementById('vault-back-dashboard');
  const vaultAddBtn = document.getElementById('vault-add');
  const vaultSearchInput = document.getElementById('vault-search');
  const vaultListEl = document.getElementById('vault-list');
  const vaultUnlockDialog = document.getElementById('vault-unlock-dialog');
  const vaultUnlockPassword = document.getElementById('vault-unlock-password');
  const vaultUnlockCancel = document.getElementById('vault-unlock-cancel');
  const vaultUnlockOk = document.getElementById('vault-unlock-ok');
  const vaultEntryDialog = document.getElementById('vault-entry-dialog');
  const vaultEntryTitle = document.getElementById('vault-entry-title');
  const vaultEntryFieldTitle = document.getElementById('vault-entry-field-title');
  const vaultEntryFieldUsername = document.getElementById('vault-entry-field-username');
  const vaultEntryFieldEmail = document.getElementById('vault-entry-field-email');
  const vaultEntryFieldPassword = document.getElementById('vault-entry-field-password');
  const vaultEntryFieldUrl = document.getElementById('vault-entry-field-url');
  const vaultEntryFieldNotes = document.getElementById('vault-entry-field-notes');
  const vaultEntryCancel = document.getElementById('vault-entry-cancel');
  const vaultEntrySave = document.getElementById('vault-entry-save');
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

  const { showToast } = createToast(document.getElementById('toast-container'));
  const { showLoading, hideLoading, withLoading } = createLoadingController({ globalLoadingEl: globalLoading });
  const { openConfirmDialog, openInputDialog } = createDialogs({
    dialogEl,
    dialogTitleEl,
    dialogInputEl,
    dialogOkEl,
    dialogCancelEl,
    confirmDialogEl,
    confirmMessageEl,
    confirmOkEl,
    confirmCancelEl,
  });

  const api = createNotesApi(window);
  const editor = createEditor(
    {
      noteEditor,
      noteTitle,
      setSaveStatus: (t) => setSaveStatus(t),
      DEBOUNCE_MS,
    },
    { api, store }
  );

  const dashboardView = createDashboardView(
    {
      dashboardSearchInput,
      dashboardResultsEl,
      dashboardResultsTitleEl,
      dashboardResultsMetaEl,
      dashboardStatGroupsEl,
      dashboardStatNotesEl,
      dashboardStatTasksEl,
    },
    {
      api,
      getRecentNotes,
      escapeHtml,
      loadMergedGroups,
      showDashboardView,
      hideDashboardView,
      openGroup,
      openNote,
    }
  );

  const vaultView = createVaultView(
    {
      vaultSubtitleEl,
      vaultSearchInput,
      vaultListEl,
      vaultBackDashboardBtn,
      vaultAddBtn,
      vaultUnlockDialog,
      vaultUnlockPassword,
      vaultUnlockOk,
      vaultUnlockCancel,
      vaultEntryDialog,
      vaultEntryTitle,
      vaultEntryFieldTitle,
      vaultEntryFieldUsername,
      vaultEntryFieldEmail,
      vaultEntryFieldPassword,
      vaultEntryFieldUrl,
      vaultEntryFieldNotes,
      vaultEntrySave,
      vaultEntryCancel,
    },
    {
      api,
      store,
      showToast,
      openConfirmDialog,
      hideDashboardView,
      showVaultView,
      hideVaultView,
      openDashboard,
      iconNote,
      closeAllDropdowns,
      openGroupMenuFixed,
    }
  );

  function resetAfterDeleteCurrentGroup() {
    state.currentGroup = null;
    state.currentNoteFileName = null;
    state.currentNoteContent = null;
    state.currentNoteId = null;
    setEditorContent('');
    noteTitle.value = '';
    setEditorEnabled(false);
    noteTitle.readOnly = true;
    btnNewNote.disabled = true;
    if (currentGroupLabel) currentGroupLabel.textContent = 'Select a group';
    if (crumbGroup) crumbGroup.textContent = '–';
    if (crumbNote) crumbNote.textContent = 'No note selected';
    updateEditorEmptyState();
  }

  const groupsView = createGroupsView(
    { groupListEl: groupList },
    {
      state,
      api,
      iconFolder,
      openGroupMenuFixed,
      closeAllDropdowns,
      openInputDialog,
      openConfirmDialog,
      showToast,
      loadMergedGroups,
      openDashboard,
      openGroup,
      openOnlineGroup,
      openVaultForGroup,
      onResetAfterDeleteCurrentGroup: resetAfterDeleteCurrentGroup,
      setSaveStatus,
    }
  );

  function openGroupListActivate(name, isOnline, groupId) {
    document.querySelectorAll('#group-list li').forEach((el) => {
      if (el.dataset.dashboard === 'true') return el.classList.toggle('active', false);
      if (isOnline) {
        const isActive = el.dataset.online === 'true' && el.dataset.groupId === String(groupId || '');
        el.classList.toggle('active', isActive);
      } else {
        el.classList.toggle('active', el.dataset.allTasks === 'true' ? false : el.dataset.group === name);
      }
    });
  }

  const notesView = createNotesView(
    {
      noteListEl: noteList,
      noteTitleEl: noteTitle,
      noteSearchInput,
      currentGroupLabel,
      crumbGroup,
      crumbNote,
      btnNewNote,
      viewTabs,
      viewTabsBoard,
      btnFlyingNote,
      btnConvertToBoard,
    },
    {
      state,
      api,
      store,
      withLoading,
      showToast,
      openConfirmDialog,
      openInputDialog,
      closeAllDropdowns,
      iconNote,
      openNoteMenuFixed,
      hideDashboardView,
      showNotesView,
      hideVaultView,
      setEditorContent,
      setEditorEnabled,
      updateEditorEmptyState,
      setSaveStatus,
      flushSaveNow,
      getEditorContent,
      setLastNoteByGroup,
      getLastNoteByGroup,
      pushRecentNote,
      saveNoteOnline,
      deleteNoteOnline,
      loadNotesForGroupOnline,
      closeSettingsPage,
      openGroupListActivate,
    }
  );

  const boardView = createBoardView(
    {
      boardColumnsEl: boardColumns,
      boardTitleEl: boardTitle,
      taskDialog,
      taskDialogTitleEl,
      taskTitleInput,
      taskDescInput,
      taskDialogOk,
      taskDialogCancel,
    },
    {
      state,
      api,
      escapeHtml,
      closeAllDropdowns,
      openConfirmDialog,
      showToast,
      mergeBoards,
      generateTaskId,
      showBoardView,
    }
  );

  const THEME_KEY = 'notes-app-theme';
  const IMAGE_RESIZE_MIN_PX = 50;
  const IMAGE_RESIZE_STEP_PX = 40;
  const LAST_NOTE_BY_GROUP_KEY = 'raiho-lastNoteByGroup';
  const RECENT_NOTES_KEY = 'raiho-recentNotes';
  const RECENT_NOTES_MAX = 10;
  const RAIHO_ONLINE_TOKEN_KEY = 'raiho_online_token';
  const RAIHO_ONLINE_USER_KEY = 'raiho_online_user';
  const LAYOUT_WIDTHS_KEY = 'raiho-layout-widths';
  const SIDEBAR_MIN_PX = 180;
  const SIDEBAR_MAX_PX = 420;
  const NOTES_MIN_PX = 220;
  const NOTES_MAX_PX = 560;

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function readCurrentLayoutWidths() {
    const styles = getComputedStyle(appEl);
    const sidebarWidth = Number.parseInt(styles.getPropertyValue('--sidebar-width'), 10) || 220;
    const notesWidth = Number.parseInt(styles.getPropertyValue('--notes-width'), 10) || 260;
    return { sidebarWidth, notesWidth };
  }

  function applyLayoutWidths(widths) {
    if (!appEl || !widths) return;
    if (Number.isFinite(widths.sidebarWidth)) appEl.style.setProperty('--sidebar-width', `${Math.round(widths.sidebarWidth)}px`);
    if (Number.isFinite(widths.notesWidth)) appEl.style.setProperty('--notes-width', `${Math.round(widths.notesWidth)}px`);
  }

  function saveLayoutWidths(widths) {
    try {
      localStorage.setItem(
        LAYOUT_WIDTHS_KEY,
        JSON.stringify({
          sidebarWidth: Math.round(widths.sidebarWidth),
          notesWidth: Math.round(widths.notesWidth),
        })
      );
    } catch {}
  }

  function loadLayoutWidths() {
    try {
      const raw = localStorage.getItem(LAYOUT_WIDTHS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      const sidebarWidth = Number(parsed.sidebarWidth);
      const notesWidth = Number(parsed.notesWidth);
      if (!Number.isFinite(sidebarWidth) || !Number.isFinite(notesWidth)) return null;
      return {
        sidebarWidth: clamp(sidebarWidth, SIDEBAR_MIN_PX, SIDEBAR_MAX_PX),
        notesWidth: clamp(notesWidth, NOTES_MIN_PX, NOTES_MAX_PX),
      };
    } catch {
      return null;
    }
  }

  function initPanelResizers() {
    const saved = loadLayoutWidths();
    if (saved) applyLayoutWidths(saved);
    if (!appEl) return;

    function startResize(kind, startX) {
      const appRect = appEl.getBoundingClientRect();
      const initial = readCurrentLayoutWidths();
      const splitterEl = kind === 'left' ? splitterLeft : splitterRight;
      if (splitterEl) splitterEl.classList.add('is-dragging');

      function onMove(e) {
        const dx = e.clientX - startX;
        if (kind === 'left') {
          if (appEl.classList.contains('sidebar-hidden')) return;
          const maxByViewport = Math.max(SIDEBAR_MIN_PX, appRect.width - initial.notesWidth - 260);
          const nextSidebar = clamp(initial.sidebarWidth + dx, SIDEBAR_MIN_PX, Math.min(SIDEBAR_MAX_PX, maxByViewport));
          applyLayoutWidths({ sidebarWidth: nextSidebar, notesWidth: initial.notesWidth });
        } else {
          const sidebarVisible = appEl.classList.contains('sidebar-hidden') ? 44 : initial.sidebarWidth;
          const maxByViewport = Math.max(NOTES_MIN_PX, appRect.width - sidebarVisible - 220);
          const nextNotes = clamp(initial.notesWidth + dx, NOTES_MIN_PX, Math.min(NOTES_MAX_PX, maxByViewport));
          applyLayoutWidths({ sidebarWidth: initial.sidebarWidth, notesWidth: nextNotes });
        }
      }

      function onUp() {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        if (splitterEl) splitterEl.classList.remove('is-dragging');
        saveLayoutWidths(readCurrentLayoutWidths());
      }

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    }

    if (splitterLeft) {
      splitterLeft.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        startResize('left', e.clientX);
      });
    }
    if (splitterRight) {
      splitterRight.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        startResize('right', e.clientX);
      });
    }
  }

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
    return notesView.openOnlineGroup(groupId, name);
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

  // loadingCounter handled in ui/loading.js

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

  // openConfirmDialog provided by ui/dialogs.js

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

  function showDashboardView() {
    state.dashboardSelected = true;
    state.allTasksSelected = false;
    state.boardView = false;
    appEl.classList.add('dashboard-visible');
    appEl.classList.remove('board-visible');
    if (panelDashboard) panelDashboard.setAttribute('aria-hidden', 'false');
    if (panelBoard) panelBoard.setAttribute('aria-hidden', 'true');
  }

  function hideDashboardView() {
    state.dashboardSelected = false;
    appEl.classList.remove('dashboard-visible');
    if (panelDashboard) panelDashboard.setAttribute('aria-hidden', 'true');
  }

  function showVaultView() {
    appEl.classList.add('vault-visible');
    appEl.classList.remove('dashboard-visible');
    appEl.classList.remove('board-visible');
    if (panelVault) panelVault.setAttribute('aria-hidden', 'false');
    if (panelDashboard) panelDashboard.setAttribute('aria-hidden', 'true');
    if (panelBoard) panelBoard.setAttribute('aria-hidden', 'true');
  }

  function hideVaultView() {
    appEl.classList.remove('vault-visible');
    if (panelVault) panelVault.setAttribute('aria-hidden', 'true');
  }

  // board/kanban UI extracted to views/board.js
  function destroyBoardSortables() {
    // kept for call sites; actual teardown handled inside boardView
    state.boardSortables.forEach((s) => s.destroy());
    state.boardSortables = [];
  }

  function loadSortableJS() {
    return boardView.ensureSortableReady();
  }

  function renderBoard(data, options = {}) {
    return boardView.renderBoard(data, options);
  }

  function openTaskDialog(columnId, existingTask, groupName) {
    return boardView.openTaskDialog(columnId, existingTask, groupName);
  }

  function persistBoard(groupName) {
    return boardView.persistBoard(groupName);
  }

  function loadAllTasksBoard() {
    return boardView.loadAllTasksBoard();
  }

  function openAllTasks() {
    // legacy: UI entry diganti Dashboard, jadi diarahkan ke sana
    openDashboard();
  }

  function openDashboard() {
    hideVaultView();
    state.currentGroup = null;
    state.currentNoteFileName = null;
    state.currentNoteContent = null;
    state.currentNoteId = null;
    state.currentGroupIsOnline = false;
    state.currentGroupId = null;
    state.boardView = false;
    state.allTasksSelected = false;
    setSaveStatus('');
    noteList.innerHTML = '';
    noteTitle.value = '';
    setEditorContent('');
    setEditorEnabled(false);
    noteTitle.readOnly = true;
    btnNewNote.disabled = true;
    if (currentGroupLabel) currentGroupLabel.textContent = 'Dashboard';
    if (crumbGroup) crumbGroup.textContent = '–';
    if (crumbNote) crumbNote.textContent = 'No note selected';
    if (viewTabs) viewTabs.style.display = 'none';
    showDashboardView();
    document.querySelectorAll('#group-list li').forEach((el) => {
      el.classList.toggle('active', el.dataset.dashboard === 'true');
    });
    dashboardView.open();
  }

  // Dashboard & Vault view logic extracted to views/*
  async function openVaultForGroup(groupPath) {
    return vaultView.openForGroup(groupPath);
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Mengonversi hasil AI ke HTML editor Raiho: escape, newline -> <br>,
   * Buang marker markdown sederhana agar tidak memunculkan tag <em>/<strong>.
   */
  function aiResultToHtml(rawText) {
    if (rawText == null || typeof rawText !== 'string') return '';
    let s = escapeHtml(rawText);
    s = s.replace(/\n/g, '<br>');
    s = s.replace(/\*\*([\s\S]*?)\*\*/g, '$1');
    s = s.replace(/\*([^*<]+?)\*/g, '$1');
    return s;
  }

  // normalizeEditorHtml handled by editor module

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
      const groupHost = encodeURIComponent(String(state.currentGroup || '').replace(/\//g, '~'));
      const src = `note-asset://${groupHost}/${res.relativePath}`;
      const img = document.createElement('img');
      img.src = src;
      img.alt = 'Sketch';
      img.className = 'editor-pasted-image';
      wrap.parentNode.replaceChild(img, wrap);
      noteEditor.dispatchEvent(new InputEvent('input', { bubbles: true }));
    });
  }

  // showLoading/hideLoading/withLoading provided by ui/loading.js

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

  // openInputDialog provided by ui/dialogs.js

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

  // showToast provided by ui/toast.js

  // groups sidebar UI extracted to views/groups.js

  function renderNotes(notes) {
    return notesView.renderNotes(notes);
  }

  function openGroup(name) {
    return notesView.openGroup(name);
  }

  function applySearchFilter() {
    return notesView.applySearchFilter();
  }

  function loadNotesForGroup(group) {
    return notesView.loadNotesForGroup(group);
  }

  function openNote(fileName) {
    return notesView.openNote(fileName);
  }

  function debouncedSave() {
    const s = store.getState();
    const title = noteTitle && noteTitle.value ? noteTitle.value.trim() : '';
    if (s.currentGroupIsOnline && s.currentNoteId) {
      // keep existing online behavior using existing saveNoteOnline
      const content = editor.normalizeEditorHtml(editor.getEditorContent());
      setSaveStatus('Saving…');
      if (s.currentNoteId) saveNoteOnline(s.currentNoteId, title, content);
      return;
    }
    editor.debouncedSave();
  }

  function flushSaveNow() {
    const s = store.getState();
    const title = noteTitle && noteTitle.value ? noteTitle.value.trim() : '';
    if (s.currentGroupIsOnline && s.currentNoteId) {
      const content = editor.normalizeEditorHtml(editor.getEditorContent());
      setSaveStatus('Saving…');
      return Promise.resolve(saveNoteOnline(s.currentNoteId, title, content)).then(() => true);
    }
    return editor.flushSaveNow();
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
    if (!noteEditor) return;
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
              const groupHost = encodeURIComponent(String(state.currentGroup || '').replace(/\//g, '~'));
              const src = `note-asset://${groupHost}/${res.relativePath}`;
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
          if (typeof loadMergedGroups === 'function') loadMergedGroups().then((merged) => groupsView.renderGroupsFromMerged(merged));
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
          if (typeof loadMergedGroups === 'function') loadMergedGroups().then((merged) => groupsView.renderGroupsFromMerged(merged));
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
    api.loadBoard(state.currentGroup).then((data) => {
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
      return api.saveBoard(state.currentGroup, data);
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
          groupsView.renderGroupsFromMerged(merged);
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
      window.notesAPI.createGroup(name, (!state.currentGroupIsOnline && state.currentGroup) ? state.currentGroup : null).then((res) => {
        if (res.ok) {
          loadMergedGroups().then((merged) => {
            groupsView.renderGroupsFromMerged(merged);
            openGroup(res.path || res.name);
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
      api.createNote(state.currentGroup, null).then((res) => {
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
      loadMergedGroups().then((merged) => groupsView.renderGroupsFromMerged(merged));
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
    initPanelResizers();
    groupsView.bind();
    notesView.bind();

    dashboardView.bind();

    if (dashboardOpenSettingsBtn) {
      dashboardOpenSettingsBtn.addEventListener('click', () => {
        openSettingsPage();
      });
    }

    vaultView.bind();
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
      loadSortableJS().finally(() => {
        api.loadBoard(state.currentGroup).then((data) => {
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
          groupsView.renderGroupsFromMerged(merged);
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
              flushSaveNow();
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
              flushSaveNow();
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
            groupsView.renderGroupsFromMerged(merged);
            updateSidebarOnlineIndicator();
            wireEvents();
            openDashboard();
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
      groupsView.renderGroupsFromMerged(merged);
      updateSidebarOnlineIndicator();
    });

    wireEvents();
    setEditorEnabled(false);
    updateEditorEmptyState();
    openDashboard();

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
          api.createNote(group, suggestedTitle).then((res) => {
            if (!res || !res.ok) return;
            api.saveNote(group, res.fileName, data.content).then(() => {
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
          api.readNote(state.currentGroup, state.currentNoteFileName).then((content) => {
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
}
