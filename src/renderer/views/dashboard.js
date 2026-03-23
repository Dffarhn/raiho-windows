export function createDashboardView(refs, deps) {
  const {
    dashboardSearchInput,
    dashboardResultsEl,
    dashboardResultsTitleEl,
    dashboardResultsMetaEl,
    dashboardStatGroupsEl,
    dashboardStatNotesEl,
    dashboardStatTasksEl,
  } = refs;

  const { api, getRecentNotes, escapeHtml, loadMergedGroups, showDashboardView, hideDashboardView, openGroup, openNote } = deps;

  let dashboardIndexBuilt = false;
  let dashboardIndex = [];
  let dashboardIndexBuildPromise = null;

  function renderDashboardResults(items, opts = {}) {
    const { title = 'Quick results', meta = '' } = opts;
    if (dashboardResultsTitleEl) dashboardResultsTitleEl.textContent = title;
    if (dashboardResultsMetaEl) dashboardResultsMetaEl.textContent = meta || '';
    if (!dashboardResultsEl) return;
    dashboardResultsEl.innerHTML = '';
    if (!items || items.length === 0) {
      const li = document.createElement('li');
      li.innerHTML = '<div style="padding:10px 12px;color:var(--text-muted);font-size:12px">Tidak ada hasil.</div>';
      dashboardResultsEl.appendChild(li);
      return;
    }
    items.slice(0, 30).forEach((it) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dashboard__result';
      const name = it.displayName || (it.fileName || '').replace(/\\.md$/i, '') || '(Untitled)';
      const group = it.groupName || it.group || '';
      const date = typeof it.updatedAt === 'number' ? new Date(it.updatedAt) : null;
      const dateStr = date ? date.toLocaleString() : '';
      btn.innerHTML = `<div class="dashboard__result-title">${escapeHtml(name)}</div><div class="dashboard__result-meta"><span>Grup: ${escapeHtml(group)}</span>${dateStr ? `<span>• ${escapeHtml(dateStr)}</span>` : ''}</div>`;
      btn.addEventListener('click', () => {
        if (!group || !it.fileName) return;
        hideDashboardView();
        openGroup(group);
        setTimeout(() => openNote(it.fileName), 0);
      });
      li.appendChild(btn);
      dashboardResultsEl.appendChild(li);
    });
  }

  function getDashboardRecentItems() {
    const recent = getRecentNotes();
    return recent.map((r) => ({
      groupName: r.groupName,
      fileName: r.fileName,
      displayName: r.displayName,
      updatedAt: r.updatedAt,
    }));
  }

  async function buildDashboardIndexIfNeeded() {
    if (dashboardIndexBuilt) return dashboardIndex;
    if (dashboardIndexBuildPromise) return dashboardIndexBuildPromise;
    dashboardIndexBuildPromise = (async () => {
      const merged = await loadMergedGroups();
      const groups = ((merged && merged.local) || []).slice();
      const all = [];
      for (const g of groups) {
        const notes = await api.listNotes(g).catch(() => []);
        (notes || []).forEach((n) => {
          all.push({ groupName: g, fileName: n.fileName, displayName: n.displayName, updatedAt: n.updatedAt });
        });
      }
      all.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      dashboardIndex = all;
      dashboardIndexBuilt = true;
      return dashboardIndex;
    })().finally(() => {
      dashboardIndexBuildPromise = null;
    });
    return dashboardIndexBuildPromise;
  }

  async function refreshDashboardStats() {
    try {
      const merged = await loadMergedGroups();
      const localCount = ((merged && merged.local) || []).length;
      const onlineCount = ((merged && merged.online) || []).length;
      if (dashboardStatGroupsEl) dashboardStatGroupsEl.textContent = String(localCount + onlineCount);
    } catch {
      if (dashboardStatGroupsEl) dashboardStatGroupsEl.textContent = '–';
    }

    try {
      const idx = await buildDashboardIndexIfNeeded();
      if (dashboardStatNotesEl) dashboardStatNotesEl.textContent = String((idx && idx.length) || 0);
    } catch {
      if (dashboardStatNotesEl) dashboardStatNotesEl.textContent = '–';
    }

    try {
      const groupsWithBoards = await api.loadAllBoards().catch(() => []);
      let taskCount = 0;
      (groupsWithBoards || []).forEach(({ board }) => {
        (board && board.columns || []).forEach((c) => {
          taskCount += (c.tasks || []).length;
        });
      });
      if (dashboardStatTasksEl) dashboardStatTasksEl.textContent = String(taskCount);
    } catch {
      if (dashboardStatTasksEl) dashboardStatTasksEl.textContent = '–';
    }
  }

  function open() {
    showDashboardView();
    renderDashboardResults(getDashboardRecentItems(), { title: 'Recent' });
    refreshDashboardStats();
    buildDashboardIndexIfNeeded().catch(() => {});
    if (dashboardSearchInput) setTimeout(() => dashboardSearchInput.focus(), 0);
  }

  function bind() {
    let dashboardSearchTimer = null;
    if (dashboardSearchInput) {
      dashboardSearchInput.addEventListener('input', () => {
        if (dashboardSearchTimer) clearTimeout(dashboardSearchTimer);
        dashboardSearchTimer = setTimeout(async () => {
          dashboardSearchTimer = null;
          const q = (dashboardSearchInput.value || '').trim().toLowerCase();
          if (!q) {
            renderDashboardResults(getDashboardRecentItems(), { title: 'Recent' });
            return;
          }
          if (!dashboardIndexBuilt) {
            buildDashboardIndexIfNeeded().catch(() => {});
            const recent = getDashboardRecentItems().filter((it) => {
              const name = (it.displayName || '').toLowerCase();
              const grp = (it.groupName || '').toLowerCase();
              return name.includes(q) || grp.includes(q);
            });
            renderDashboardResults(recent, { title: 'Results (recent)', meta: recent.length ? '' : 'Indexing…' });
            return;
          }
          const filtered = dashboardIndex.filter((it) => {
            const name = (it.displayName || '').toLowerCase();
            const file = (it.fileName || '').toLowerCase();
            const grp = (it.groupName || '').toLowerCase();
            return name.includes(q) || file.includes(q) || grp.includes(q);
          });
          renderDashboardResults(filtered, { title: 'Results', meta: filtered.length + ' item' });
        }, 180);
      });
    }
  }

  return { open, bind, refreshDashboardStats };
}

