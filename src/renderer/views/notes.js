export function createNotesView(refs, deps) {
  const {
    noteListEl,
    noteTitleEl,
    noteSearchInput,
    currentGroupLabel,
    crumbGroup,
    crumbNote,
    btnNewNote,
    viewTabs,
    viewTabsBoard,
    btnFlyingNote,
    btnConvertToBoard,
  } = refs;

  const {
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
  } = deps;

  function renderNotes(notes) {
    if (!noteListEl) return;
    noteListEl.innerHTML = '';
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
            const content =
              (noteObj && noteObj.content) != null ? noteObj.content : state.currentNoteId === noteId ? getEditorContent() : '';
            saveNoteOnline(noteId, newName.trim(), content).then(() => {
              if (state.currentNoteFileName === fileName || state.currentNoteId === noteId) {
                if (noteTitleEl) noteTitleEl.value = newName.trim();
              }
              const idx = state.notesInGroup.findIndex((n) => (n.id || n.fileName) === noteId);
              if (idx >= 0) state.notesInGroup[idx].displayName = newName.trim();
              applySearchFilter();
            });
            return;
          }
          const newFileName = newName.trim().replace(/[/\\:*?"<>|]/g, '-').replace(/-+/g, '-') + '.md';
          api.renameNote(state.currentGroup, fileName, newFileName).then((res) => {
            if (res.ok) {
              if (state.currentNoteFileName === fileName) state.currentNoteFileName = res.fileName;
              loadNotesForGroup(state.currentGroup);
              if (noteTitleEl) noteTitleEl.value = res.fileName.replace(/\\.md$/, '');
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
        openConfirmDialog('Hapus note \"' + displayName + '\"?').then((yes) => {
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
                  if (noteTitleEl) noteTitleEl.value = '';
                  setEditorEnabled(false);
                  if (noteTitleEl) noteTitleEl.readOnly = true;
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
          api.deleteNote(state.currentGroup, fileName).then((res) => {
            if (res.ok) {
              if (state.currentNoteFileName === fileName) {
                state.currentNoteFileName = null;
                state.currentNoteContent = null;
                setEditorContent('');
                if (noteTitleEl) noteTitleEl.value = '';
                setEditorEnabled(false);
                if (noteTitleEl) noteTitleEl.readOnly = true;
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
        flushSaveNow().finally(() => openNote(fileName));
      });
      noteListEl.appendChild(li);
    });
  }

  function applySearchFilter() {
    const q = (state.searchQuery || '').trim().toLowerCase();
    const list = q
      ? state.notesInGroup.filter(
          (n) =>
            (n.displayName && n.displayName.toLowerCase().includes(q)) || (n.fileName && n.fileName.toLowerCase().includes(q))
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
      api.listNotes(group).then((notes) => {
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

  function openGroup(name) {
    if (document.getElementById('app').classList.contains('settings-open')) closeSettingsPage();
    hideVaultView();
    state.allTasksSelected = false;
    state.dashboardSelected = false;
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
    if (noteTitleEl) noteTitleEl.value = '';
    if (noteTitleEl) noteTitleEl.readOnly = true;
    setSaveStatus('');
    updateEditorEmptyState();
    if (noteSearchInput) noteSearchInput.value = '';
    hideDashboardView();
    showNotesView();
    if (viewTabs) {
      viewTabs.style.display = '';
      viewTabs.querySelectorAll('.view-tab').forEach((t) => {
        t.classList.toggle('view-tab--active', t.dataset.view === 'notes');
      });
    }
    openGroupListActivate(name, false);
    if (btnNewNote) btnNewNote.disabled = false;
    if (currentGroupLabel) currentGroupLabel.textContent = name;
    if (crumbGroup) crumbGroup.textContent = name;
    if (viewTabsBoard) viewTabsBoard.style.display = '';
    if (btnFlyingNote) btnFlyingNote.style.display = '';
    if (btnConvertToBoard) btnConvertToBoard.style.display = '';
    loadNotesForGroup(name);
  }

  function openOnlineGroup(groupId, name) {
    if (document.getElementById('app').classList.contains('settings-open')) closeSettingsPage();
    hideVaultView();
    state.allTasksSelected = false;
    state.dashboardSelected = false;
    state.boardView = false;
    state.currentGroupIsOnline = true;
    state.currentGroupId = groupId;
    state.currentGroup = name;
    state.currentNoteFileName = null;
    state.currentNoteContent = null;
    state.currentNoteId = null;
    state.searchQuery = '';
    setEditorContent('');
    setEditorEnabled(false);
    if (noteTitleEl) noteTitleEl.value = '';
    if (noteTitleEl) noteTitleEl.readOnly = true;
    setSaveStatus('');
    updateEditorEmptyState();
    if (noteSearchInput) noteSearchInput.value = '';
    hideDashboardView();
    showNotesView();
    if (viewTabs) {
      viewTabs.style.display = '';
      viewTabs.querySelectorAll('.view-tab').forEach((t) => {
        t.classList.toggle('view-tab--active', t.dataset.view === 'notes');
      });
    }
    openGroupListActivate(name, true, groupId);
    if (btnNewNote) btnNewNote.disabled = false;
    if (currentGroupLabel) currentGroupLabel.textContent = name;
    if (crumbGroup) crumbGroup.textContent = name;
    if (viewTabsBoard) viewTabsBoard.style.display = '';
    if (btnFlyingNote) btnFlyingNote.style.display = '';
    if (btnConvertToBoard) btnConvertToBoard.style.display = '';
    loadNotesForGroupOnline(groupId);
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
      if (noteTitleEl) noteTitleEl.readOnly = false;
      updateEditorEmptyState();
      document.querySelectorAll('#note-list li').forEach((el) => {
        el.classList.toggle('active', el.dataset.file === fileName || el.dataset.noteId === fileName);
      });
      if (noteTitleEl) noteTitleEl.value = displayName;
      if (crumbNote) crumbNote.textContent = displayName;
      state.currentNoteContent = (note && note.content) || '';
      setEditorContent(state.currentNoteContent);
      return;
    }
    const displayName = fileName.replace(/\\.md$/, '');
    setLastNoteByGroup(state.currentGroup, fileName);
    pushRecentNote(state.currentGroup, fileName, displayName);
    setEditorEnabled(true);
    if (noteTitleEl) noteTitleEl.readOnly = false;
    updateEditorEmptyState();
    document.querySelectorAll('#note-list li').forEach((el) => {
      el.classList.toggle('active', el.dataset.file === fileName);
    });
    if (noteTitleEl) noteTitleEl.value = displayName;
    if (crumbNote) crumbNote.textContent = displayName;
    withLoading(() =>
      api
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

  function bind() {
    if (noteSearchInput) {
      noteSearchInput.addEventListener('input', () => {
        state.searchQuery = noteSearchInput.value;
        applySearchFilter();
      });
    }
  }

  return { bind, renderNotes, applySearchFilter, loadNotesForGroup, openNote, openGroup, openOnlineGroup };
}

