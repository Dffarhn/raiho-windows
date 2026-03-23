export function createBoardView(refs, deps) {
  const {
    boardColumnsEl,
    boardTitleEl,
    taskDialog,
    taskDialogTitleEl,
    taskTitleInput,
    taskDescInput,
    taskDialogOk,
    taskDialogCancel,
  } = refs;

  const {
    state,
    api,
    escapeHtml,
    closeAllDropdowns,
    openConfirmDialog,
    showToast,
    mergeBoards,
    generateTaskId,
    showBoardView,
  } = deps;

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

  function createTaskCard(task, showGroupBadge, currentGroup, isAllTasks) {
    const div = document.createElement('div');
    div.className = 'board-task';
    div.dataset.taskId = task.id;
    if (task.group) div.dataset.taskGroup = task.group;
    const dateStr = task.createdAt ? new Date(task.createdAt).toLocaleDateString() : '';
    const badge =
      showGroupBadge && task.group ? `<span class="task-badge">${escapeHtml(task.group)}</span>` : '';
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
        document.addEventListener(
          'click',
          function closeMenu() {
            dd.remove();
            document.removeEventListener('click', closeMenu);
          },
          { once: true }
        );
      });
    }
    return div;
  }

  function renderBoard(data, options = {}) {
    const { showGroupBadge = false } = options;
    if (!boardColumnsEl || !data || !data.columns) return;
    destroyBoardSortables();
    boardColumnsEl.innerHTML = '';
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
      boardColumnsEl.appendChild(colEl);

      const addBtn = colEl.querySelector('.board-add-task-btn');
      if (addBtn) {
        addBtn.addEventListener('click', () => openTaskDialog(col.id));
      }
    });

    if (typeof window.Sortable !== 'undefined') {
      const groupNameForSortable = isAllTasks ? 'all-tasks-board' : 'group-board';
      data.columns.forEach((col) => {
        const listEl = boardColumnsEl.querySelector(`.board-column__list[data-column-id="${col.id}"]`);
        if (!listEl) return;
        const sortable = new window.Sortable(listEl, {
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

  function openTaskDialog(columnId, existingTask, groupName) {
    const group = groupName || state.currentGroup;
    if (!group && !state.allTasksSelected) return;
    const isEdit = !!existingTask;
    taskDialogTitleEl.textContent = isEdit ? 'Edit Task' : 'New Task';
    taskTitleInput.value = isEdit ? existingTask.title : '';
    taskDescInput.value = isEdit ? existingTask.description || '' : '';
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

  function persistBoard(groupName) {
    if (!groupName || !state.boardData) return;
    api.saveBoard(groupName, state.boardData);
  }

  function addTaskToColumn(groupName, columnId, task) {
    const board = state.boardData;
    if (!board) return;
    const col = board.columns.find((c) => c.id === columnId);
    if (!col) return;
    col.tasks.push(task);
    persistBoard(groupName);
    renderBoard(state.boardData, { showGroupBadge: false });
  }

  function updateTask(taskId, groupName, patch) {
    const board = state.boardData;
    if (!board) return;
    for (const col of board.columns) {
      const idx = col.tasks.findIndex((t) => t.id === taskId);
      if (idx !== -1) {
        col.tasks[idx] = { ...col.tasks[idx], ...patch };
        persistBoard(groupName);
        renderBoard(state.boardData, { showGroupBadge: false });
        return;
      }
    }
  }

  function deleteTask(taskId, groupName) {
    if (state.allTasksSelected) {
      openConfirmDialog('Hapus task ini?').then((yes) => {
        if (!yes) return;
        api.loadBoard(groupName).then((boardData) => {
          if (!boardData) return;
          for (const col of boardData.columns) {
            const idx = col.tasks.findIndex((t) => t.id === taskId);
            if (idx !== -1) {
              col.tasks.splice(idx, 1);
              api.saveBoard(groupName, boardData).then(() => loadAllTasksBoard());
              return;
            }
          }
        });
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
    api.loadBoard(groupName).then((boardData) => {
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
      api.saveBoard(groupName, boardData).then(() => loadAllTasksBoard());
    });
  }

  function loadAllTasksBoard() {
    api.loadAllBoards().then((groupsWithBoards) => {
      const merged = mergeBoards(groupsWithBoards);
      state.boardData = merged;
      if (boardTitleEl) boardTitleEl.textContent = 'All Tasks';
      renderBoard(merged, { showGroupBadge: true });
      showBoardView();
    });
  }

  async function ensureSortableReady() {
    try {
      await loadSortableJS();
    } catch {
      showToast('error', 'Gagal memuat drag & drop (SortableJS).');
    }
  }

  return {
    renderBoard,
    openTaskDialog,
    loadAllTasksBoard,
    persistBoard,
    ensureSortableReady,
  };
}

