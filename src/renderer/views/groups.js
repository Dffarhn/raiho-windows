export function createGroupsView(refs, deps) {
  const { groupListEl } = refs;
  const COLLAPSED_GROUPS_KEY = 'raiho-collapsed-local-groups';
  const collapsedLocalGroups = new Set();
  let lastMerged = { local: [], online: [] };
  const {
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
    onResetAfterDeleteCurrentGroup,
    setSaveStatus,
  } = deps;

  function toSafeGroupSegment(value) {
    return (
      String(value || '')
        .trim()
        .replace(/[/\\:*?"<>|]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') || 'group'
    );
  }

  function getSidebarGroupFilter() {
    const active = document.querySelector('.sidebar__filter-btn.active');
    return (active && active.dataset.filter) || 'all';
  }

  function readCollapsedState() {
    try {
      const raw = localStorage.getItem(COLLAPSED_GROUPS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        parsed.forEach((item) => {
          if (typeof item === 'string' && item.trim()) collapsedLocalGroups.add(item);
        });
      }
    } catch {}
  }

  function saveCollapsedState() {
    try {
      localStorage.setItem(COLLAPSED_GROUPS_KEY, JSON.stringify(Array.from(collapsedLocalGroups)));
    } catch {}
  }

  function getSidebarGroupSearchQuery() {
    const searchEl = document.getElementById('sidebar-group-search');
    return (searchEl && searchEl.value || '').trim().toLowerCase();
  }

  function ensureExpandedForPath(pathValue) {
    const parts = String(pathValue || '').split('/').filter(Boolean);
    if (parts.length <= 1) return;
    let current = '';
    for (let i = 0; i < parts.length - 1; i += 1) {
      current = current ? current + '/' + parts[i] : parts[i];
      collapsedLocalGroups.delete(current);
    }
    saveCollapsedState();
  }

  function expandAllLocalGroups() {
    collapsedLocalGroups.clear();
    saveCollapsedState();
    renderGroupsFromMerged(lastMerged);
  }

  function collapseAllLocalGroups() {
    const mergedLocal = (lastMerged && lastMerged.local) || [];
    const parentSet = new Set();
    mergedLocal.forEach((pathValue) => {
      const parts = String(pathValue || '').split('/').filter(Boolean);
      if (parts.length > 1) parentSet.add(parts.slice(0, -1).join('/'));
    });
    collapsedLocalGroups.clear();
    parentSet.forEach((p) => collapsedLocalGroups.add(p));
    if (!state.currentGroupIsOnline && state.currentGroup) ensureExpandedForPath(state.currentGroup);
    saveCollapsedState();
    renderGroupsFromMerged(lastMerged);
  }

  function applySidebarGroupFilter() {
    const query = getSidebarGroupSearchQuery();
    const filter = getSidebarGroupFilter();
    if (!groupListEl) return;
    groupListEl.querySelectorAll('li').forEach((li) => {
      const titleEl = li.querySelector('.list-item__title');
      const title = (titleEl && titleEl.textContent || '').trim().toLowerCase();
      const matchText = !query || title.includes(query);
      const isAllTasks = li.dataset.allTasks === 'true';
      const isDashboard = li.dataset.dashboard === 'true';
      const isOnline = li.dataset.online === 'true';
      const matchType =
        isDashboard ||
        isAllTasks ||
        filter === 'all' ||
        (filter === 'local' && !isOnline) ||
        (filter === 'online' && isOnline);
      li.classList.toggle('list-item--filtered-hidden', !(matchText && matchType));
    });
  }

  function renderGroupsFromMerged(merged) {
    if (!groupListEl) return;
    lastMerged = merged || { local: [], online: [] };
    groupListEl.innerHTML = '';
    const mergedLocal = (lastMerged && lastMerged.local) || [];
    const mergedOnline = (lastMerged && lastMerged.online) || [];
    const hasActiveSearch = Boolean(getSidebarGroupSearchQuery());

    const dashboardLi = document.createElement('li');
    dashboardLi.className = 'list-item list-item--group' + (state.dashboardSelected ? ' active' : '');
    dashboardLi.dataset.dashboard = 'true';
    const dashboardInner = document.createElement('div');
    dashboardInner.className = 'list-item__inner';
    const dashIcon = document.createElement('span');
    dashIcon.className = 'item-icon';
    dashIcon.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 13h8V3H3v10z"/><path d="M13 21h8V11h-8v10z"/><path d="M13 3h8v6h-8V3z"/><path d="M3 21h8v-6H3v6z"/></svg>';
    const dashContent = document.createElement('div');
    dashContent.className = 'list-item__content';
    const dashTitle = document.createElement('span');
    dashTitle.className = 'list-item__title';
    dashTitle.textContent = 'Dashboard';
    dashContent.appendChild(dashTitle);
    dashboardInner.appendChild(dashIcon);
    dashboardInner.appendChild(dashContent);
    dashboardLi.appendChild(dashboardInner);
    dashboardLi.addEventListener('click', (e) => {
      if (!e.target.closest('.item-menu')) openDashboard();
    });
    groupListEl.appendChild(dashboardLi);

    const childrenByParent = new Map();
    mergedLocal.forEach((pathValue) => {
      const parts = String(pathValue || '').split('/').filter(Boolean);
      const parent = parts.slice(0, -1).join('/');
      if (!childrenByParent.has(parent)) childrenByParent.set(parent, []);
      childrenByParent.get(parent).push(pathValue);
    });
    childrenByParent.forEach((arr) => arr.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' })));

    if (!state.currentGroupIsOnline && state.currentGroup) ensureExpandedForPath(state.currentGroup);

    function renderLocalGroupItem(name, depth) {
      const li = document.createElement('li');
      li.className =
        'list-item list-item--group' +
        (!state.allTasksSelected && !state.currentGroupIsOnline && state.currentGroup === name ? ' active' : '');
      li.dataset.group = name;
      li.dataset.online = 'false';

      const inner = document.createElement('div');
      inner.className = 'list-item__inner';
      inner.style.paddingLeft = String(2 + depth * 12) + 'px';

      const childGroups = childrenByParent.get(name) || [];
      const hasChildren = childGroups.length > 0;
      if (hasChildren) {
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'group-tree-toggle';
        toggleBtn.setAttribute('aria-label', collapsedLocalGroups.has(name) ? 'Expand group' : 'Collapse group');
        toggleBtn.textContent = collapsedLocalGroups.has(name) ? '▸' : '▾';
        toggleBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (collapsedLocalGroups.has(name)) {
            collapsedLocalGroups.delete(name);
          } else {
            collapsedLocalGroups.add(name);
          }
          saveCollapsedState();
          renderGroupsFromMerged(lastMerged);
        });
        inner.appendChild(toggleBtn);
      } else {
        const toggleSpacer = document.createElement('span');
        toggleSpacer.className = 'group-tree-toggle group-tree-toggle--spacer';
        toggleSpacer.textContent = ' ';
        inner.appendChild(toggleSpacer);
      }

      inner.appendChild(iconFolder());

      const content = document.createElement('div');
      content.className = 'list-item__content';
      const titleSpan = document.createElement('span');
      titleSpan.className = 'list-item__title';
      const parts = String(name || '').split('/').filter(Boolean);
      titleSpan.textContent = parts.length ? parts[parts.length - 1] : name;
      content.appendChild(titleSpan);
      if (depth > 0) {
        const sub = document.createElement('span');
        sub.className = 'list-item__subtitle';
        sub.textContent = parts.slice(0, -1).join(' / ');
        content.appendChild(sub);
      }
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
      const btnNewSubfolder = document.createElement('button');
      btnNewSubfolder.type = 'button';
      btnNewSubfolder.setAttribute('data-action', 'new-subfolder');
      btnNewSubfolder.textContent = 'Buat subfolder';
      btnNewSubfolder.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllDropdowns();
        openInputDialog({
          title: 'Buat subfolder di "' + name + '"',
          placeholder: 'Nama subfolder',
        }).then((subName) => {
          if (!subName) return;
          const safeName = toSafeGroupSegment(subName);
          api.createGroup(safeName, name).then(async (res) => {
            if (res.ok) {
              const groupsNext = await loadMergedGroups();
              renderGroupsFromMerged(groupsNext);
              openGroup(res.path || (name + '/' + safeName));
              showToast('success', 'Subfolder berhasil dibuat.');
            } else {
              showToast('error', res.error || 'Gagal membuat subfolder.');
            }
          });
        });
      });

      const btnRename = document.createElement('button');
      btnRename.type = 'button';
      btnRename.setAttribute('data-action', 'rename');
      btnRename.textContent = 'Rename';
      btnRename.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllDropdowns();
        openInputDialog({ title: 'Rename group', placeholder: 'Nama group', initialValue: name }).then((newName) => {
          if (!newName || newName.trim() === name) return;
          const oldPath = name;
          const seg = toSafeGroupSegment(newName);
          const parent = String(oldPath).replace(/\\/g, '/').split('/').slice(0, -1).filter(Boolean).join('/');
          const newPath = parent ? parent + '/' + seg : seg;
          api.renameGroup(oldPath, newPath).then(async (res) => {
            if (res.ok) {
              if (state.currentGroup === oldPath) state.currentGroup = res.path || newPath;
              const groupsNext = await loadMergedGroups();
              renderGroupsFromMerged(groupsNext);
              if (state.currentGroup) openGroup(state.currentGroup);
            } else {
              showToast('error', res.error || 'Gagal mengganti nama grup.');
            }
          });
        });
      });

      const btnFileTemplate = document.createElement('button');
      btnFileTemplate.type = 'button';
      btnFileTemplate.setAttribute('data-action', 'fileTemplate');
      btnFileTemplate.textContent = 'Setting nama file';
      btnFileTemplate.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllDropdowns();
        api.getGroupFileTemplate(name).then((current) => {
          openInputDialog({
            title: 'Nama file generated (kosongkan = default)',
            placeholder: 'Contoh: Rapat-{date}-{n}. Placeholder: {date} {time} {n} {title}',
            initialValue: current || '',
          }).then((value) => {
            api.setGroupFileTemplate(name, value == null ? '' : value);
          });
        });
      });

      const btnVault = document.createElement('button');
      btnVault.type = 'button';
      btnVault.setAttribute('data-action', 'vault');
      btnVault.textContent = 'Vault';
      btnVault.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllDropdowns();
        openVaultForGroup(name);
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
          api.deleteGroup(name).then((res) => {
            if (res.ok) {
              if (state.currentGroup === name) {
                onResetAfterDeleteCurrentGroup();
                setSaveStatus('');
              }
              loadMergedGroups().then((m) => renderGroupsFromMerged(m));
            } else {
              showToast('error', res.error || 'Gagal menghapus grup.');
            }
          });
        });
      });
      dropdown.appendChild(btnNewSubfolder);
      dropdown.appendChild(btnRename);
      dropdown.appendChild(btnFileTemplate);
      dropdown.appendChild(btnVault);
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
      groupListEl.appendChild(li);
      return { hasChildren };
    }

    function renderLocalTree(parentPath, depth) {
      const children = childrenByParent.get(parentPath) || [];
      children.forEach((name) => {
        const { hasChildren } = renderLocalGroupItem(name, depth);
        const isCollapsed = collapsedLocalGroups.has(name);
        if (hasChildren && (hasActiveSearch || !isCollapsed)) renderLocalTree(name, depth + 1);
      });
    }

    renderLocalTree('', 0);

    mergedOnline.forEach(({ id, name }) => {
      const li = document.createElement('li');
      li.className =
        'list-item list-item--group list-item--group-online' +
        (!state.allTasksSelected && state.currentGroupIsOnline && state.currentGroupId === id ? ' active' : '');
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
      groupListEl.appendChild(li);
    });
    applySidebarGroupFilter();
  }

  function renderGroups(groups) {
    renderGroupsFromMerged({ local: Array.isArray(groups) ? groups : [], online: [] });
  }

  function bind() {
    readCollapsedState();
    const sidebarGroupSearch = document.getElementById('sidebar-group-search');
    if (sidebarGroupSearch) sidebarGroupSearch.addEventListener('input', () => applySidebarGroupFilter());
    const expandAllBtn = document.getElementById('groups-expand-all');
    const collapseAllBtn = document.getElementById('groups-collapse-all');
    if (expandAllBtn) expandAllBtn.addEventListener('click', () => expandAllLocalGroups());
    if (collapseAllBtn) collapseAllBtn.addEventListener('click', () => collapseAllLocalGroups());
    document.querySelectorAll('.sidebar__filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.sidebar__filter-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        applySidebarGroupFilter();
      });
    });
  }

  return { renderGroupsFromMerged, renderGroups, applySidebarGroupFilter, bind };
}

