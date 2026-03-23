export function createVaultView(refs, deps) {
  const {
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
  } = refs;

  const {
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
  } = deps;

  let vaultEntries = [];
  let vaultSearchQuery = '';

  function renderVaultList() {
    if (!vaultListEl) return;
    const q = (vaultSearchQuery || '').trim().toLowerCase();
    const items = q
      ? (vaultEntries || []).filter((e) => {
          const t = (e.title || '').toLowerCase();
          const u = (e.username || '').toLowerCase();
          const em = (e.email || '').toLowerCase();
          const url = (e.url || '').toLowerCase();
          return t.includes(q) || u.includes(q) || em.includes(q) || url.includes(q);
        })
      : (vaultEntries || []);
    vaultListEl.innerHTML = '';
    if (!items || items.length === 0) {
      const li = document.createElement('li');
      li.innerHTML = '<div style="padding:12px 10px;color:var(--text-muted);font-size:12px">Belum ada credential.</div>';
      vaultListEl.appendChild(li);
      return;
    }
    items
      .slice()
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
      .forEach((e) => {
        const li = document.createElement('li');
        li.className = 'list-item list-item--note';
        const inner = document.createElement('div');
        inner.className = 'list-item__inner';
        inner.appendChild(iconNote());
        const content = document.createElement('div');
        content.className = 'list-item__content';
        const title = document.createElement('div');
        title.className = 'list-item__title';
        title.textContent = e.title || e.url || '(Untitled)';
        const meta = document.createElement('div');
        meta.className = 'list-item__meta';
        meta.textContent = [e.username || '', e.email || '', e.url || ''].filter(Boolean).join(' • ');
        content.appendChild(title);
        content.appendChild(meta);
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

        const btnCopyUser = document.createElement('button');
        btnCopyUser.type = 'button';
        btnCopyUser.textContent = 'Copy username';
        btnCopyUser.addEventListener('click', (ev) => {
          ev.stopPropagation();
          closeAllDropdowns();
          if (!e.username) return showToast('info', 'Username kosong.');
          navigator.clipboard?.writeText(e.username).then(() => showToast('success', 'Username disalin.'));
        });

        const btnCopyPass = document.createElement('button');
        btnCopyPass.type = 'button';
        btnCopyPass.textContent = 'Copy password';
        btnCopyPass.addEventListener('click', (ev) => {
          ev.stopPropagation();
          closeAllDropdowns();
          if (!e.password) return showToast('info', 'Password kosong.');
          navigator.clipboard?.writeText(e.password).then(() => showToast('success', 'Password disalin.'));
        });

        const btnEdit = document.createElement('button');
        btnEdit.type = 'button';
        btnEdit.textContent = 'Edit';
        btnEdit.addEventListener('click', (ev) => {
          ev.stopPropagation();
          closeAllDropdowns();
          openVaultEntryDialog(e).then((payload) => {
            if (!payload) return;
            saveVaultEntry(payload);
          });
        });

        const btnDel = document.createElement('button');
        btnDel.type = 'button';
        btnDel.setAttribute('data-action', 'delete');
        btnDel.textContent = 'Delete';
        btnDel.addEventListener('click', (ev) => {
          ev.stopPropagation();
          closeAllDropdowns();
          openConfirmDialog('Hapus credential ini?').then((yes) => {
            if (!yes) return;
            deleteVaultEntry(e.id);
          });
        });

        dropdown.appendChild(btnCopyUser);
        dropdown.appendChild(btnCopyPass);
        dropdown.appendChild(btnEdit);
        dropdown.appendChild(btnDel);
        menuWrapper.appendChild(menuBtn);
        menuWrapper.appendChild(dropdown);
        inner.appendChild(menuWrapper);

        menuWrapper.addEventListener('mousedown', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          openGroupMenuFixed(dropdown, menuBtn);
        });
        menuWrapper.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
        });

        li.appendChild(inner);
        li.addEventListener('click', (ev) => {
          if (ev.target.closest('.item-menu__wrapper') || ev.target.closest('.item-menu__dropdown')) return;
          openVaultEntryDialog(e).then((payload) => {
            if (!payload) return;
            saveVaultEntry(payload);
          });
        });
        vaultListEl.appendChild(li);
      });
  }

  function openVaultUnlockDialog() {
    if (!vaultUnlockDialog || !vaultUnlockPassword || !vaultUnlockOk || !vaultUnlockCancel) return Promise.resolve(null);
    return new Promise((resolve) => {
      vaultUnlockPassword.value = '';
      function cleanup(result) {
        vaultUnlockDialog.classList.add('hidden');
        vaultUnlockOk.removeEventListener('click', onOk);
        vaultUnlockCancel.removeEventListener('click', onCancel);
        const backdrop = vaultUnlockDialog.querySelector('.dialog__backdrop');
        if (backdrop) backdrop.removeEventListener('click', onCancel);
        resolve(result);
      }
      function onOk() {
        cleanup(vaultUnlockPassword.value || '');
      }
      function onCancel() {
        cleanup(null);
      }
      vaultUnlockOk.addEventListener('click', onOk);
      vaultUnlockCancel.addEventListener('click', onCancel);
      const backdrop = vaultUnlockDialog.querySelector('.dialog__backdrop');
      if (backdrop) backdrop.addEventListener('click', onCancel);
      vaultUnlockDialog.classList.remove('hidden');
      setTimeout(() => vaultUnlockPassword.focus(), 0);
    });
  }

  function openVaultEntryDialog(existing) {
    if (!vaultEntryDialog || !vaultEntrySave || !vaultEntryCancel) return Promise.resolve(null);
    const isEdit = !!existing;
    return new Promise((resolve) => {
      if (vaultEntryTitle) vaultEntryTitle.textContent = isEdit ? 'Edit Credential' : 'New Credential';
      if (vaultEntryFieldTitle) vaultEntryFieldTitle.value = (existing && existing.title) || '';
      if (vaultEntryFieldUsername) vaultEntryFieldUsername.value = (existing && existing.username) || '';
      if (vaultEntryFieldEmail) vaultEntryFieldEmail.value = (existing && existing.email) || '';
      if (vaultEntryFieldPassword) vaultEntryFieldPassword.value = (existing && existing.password) || '';
      if (vaultEntryFieldUrl) vaultEntryFieldUrl.value = (existing && existing.url) || '';
      if (vaultEntryFieldNotes) vaultEntryFieldNotes.value = (existing && existing.notes) || '';

      function cleanup(result) {
        vaultEntryDialog.classList.add('hidden');
        vaultEntrySave.removeEventListener('click', onSave);
        vaultEntryCancel.removeEventListener('click', onCancel);
        const backdrop = vaultEntryDialog.querySelector('.dialog__backdrop');
        if (backdrop) backdrop.removeEventListener('click', onCancel);
        resolve(result);
      }
      function onSave() {
        const payload = {
          id: existing && existing.id,
          createdAt: existing && existing.createdAt,
          title: (vaultEntryFieldTitle?.value || '').trim(),
          username: (vaultEntryFieldUsername?.value || '').trim(),
          email: (vaultEntryFieldEmail?.value || '').trim(),
          password: vaultEntryFieldPassword?.value || '',
          url: (vaultEntryFieldUrl?.value || '').trim(),
          notes: (vaultEntryFieldNotes?.value || '').trim(),
        };
        cleanup(payload);
      }
      function onCancel() {
        cleanup(null);
      }
      vaultEntrySave.addEventListener('click', onSave);
      vaultEntryCancel.addEventListener('click', onCancel);
      const backdrop = vaultEntryDialog.querySelector('.dialog__backdrop');
      if (backdrop) backdrop.addEventListener('click', onCancel);
      vaultEntryDialog.classList.remove('hidden');
      setTimeout(() => vaultEntryFieldTitle?.focus(), 0);
    });
  }

  async function ensureVaultUnlocked() {
    const unlocked = await api.vaultIsUnlocked();
    if (unlocked) return true;
    const p = await openVaultUnlockDialog();
    if (!p) return false;
    const res = await api.vaultUnlock(p);
    if (res && res.ok) return true;
    showToast('error', (res && res.error) || 'Gagal unlock vault.');
    return false;
  }

  async function loadVaultEntries() {
    const s = store.getState();
    if (!s.currentVaultGroup) return;
    const res = await api.vaultListEntries(s.currentVaultGroup);
    if (!res || !res.ok) {
      if (res && res.error === 'Locked') {
        const ok = await ensureVaultUnlocked();
        if (!ok) return;
        return loadVaultEntries();
      }
      showToast('error', (res && res.error) || 'Gagal memuat vault.');
      return;
    }
    vaultEntries = res.entries || [];
    renderVaultList();
  }

  async function saveVaultEntry(entry) {
    const s = store.getState();
    if (!s.currentVaultGroup) return;
    const ok = await ensureVaultUnlocked();
    if (!ok) return;
    const res = await api.vaultUpsertEntry(s.currentVaultGroup, entry);
    if (res && res.ok) {
      const idx = vaultEntries.findIndex((e) => e.id === res.entry.id);
      if (idx >= 0) vaultEntries[idx] = res.entry;
      else vaultEntries.push(res.entry);
      renderVaultList();
      showToast('success', 'Tersimpan.');
    } else {
      showToast('error', (res && res.error) || 'Gagal menyimpan.');
    }
  }

  async function deleteVaultEntry(entryId) {
    const s = store.getState();
    if (!s.currentVaultGroup) return;
    const ok = await ensureVaultUnlocked();
    if (!ok) return;
    const res = await api.vaultDeleteEntry(s.currentVaultGroup, entryId);
    if (res && res.ok) {
      vaultEntries = vaultEntries.filter((e) => e.id !== entryId);
      renderVaultList();
      showToast('success', 'Dihapus.');
    } else {
      showToast('error', (res && res.error) || 'Gagal menghapus.');
    }
  }

  async function openForGroup(groupPath) {
    const s = store.getState();
    if (!groupPath || s.currentGroupIsOnline) {
      showToast('info', 'Vault saat ini hanya untuk group lokal.');
      return;
    }
    store.setState({ currentVaultGroup: groupPath });
    if (vaultSubtitleEl) vaultSubtitleEl.textContent = groupPath;
    hideDashboardView();
    showVaultView();
    if (vaultSearchInput) vaultSearchInput.value = '';
    vaultSearchQuery = '';
    vaultEntries = [];
    renderVaultList();
    const unlocked = await ensureVaultUnlocked();
    if (unlocked) await loadVaultEntries();
  }

  function bind() {
    if (vaultBackDashboardBtn) {
      vaultBackDashboardBtn.addEventListener('click', () => {
        store.setState({ currentVaultGroup: null });
        hideVaultView();
        openDashboard();
      });
    }
    if (vaultAddBtn) {
      vaultAddBtn.addEventListener('click', () => {
        const s = store.getState();
        if (!s.currentVaultGroup) return;
        openVaultEntryDialog(null).then((payload) => {
          if (!payload) return;
          saveVaultEntry(payload);
        });
      });
    }
    if (vaultSearchInput) {
      vaultSearchInput.addEventListener('input', () => {
        vaultSearchQuery = vaultSearchInput.value || '';
        renderVaultList();
      });
    }
  }

  return { bind, openForGroup, loadVaultEntries };
}

