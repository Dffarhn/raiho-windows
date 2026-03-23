export function createDialogs(refs = {}) {
  const dialogEl = refs.dialogEl || document.getElementById('input-dialog');
  const dialogTitleEl = refs.dialogTitleEl || document.getElementById('dialog-title');
  const dialogInputEl = refs.dialogInputEl || document.getElementById('dialog-input');
  const dialogOkEl = refs.dialogOkEl || document.getElementById('dialog-ok');
  const dialogCancelEl = refs.dialogCancelEl || document.getElementById('dialog-cancel');

  const confirmDialogEl = refs.confirmDialogEl || document.getElementById('confirm-dialog');
  const confirmMessageEl = refs.confirmMessageEl || document.getElementById('confirm-message');
  const confirmOkEl = refs.confirmOkEl || document.getElementById('confirm-ok');
  const confirmCancelEl = refs.confirmCancelEl || document.getElementById('confirm-cancel');

  function openConfirmDialog(message) {
    if (!confirmDialogEl || !confirmMessageEl || !confirmOkEl || !confirmCancelEl) return Promise.resolve(false);
    confirmMessageEl.textContent = message || 'Hapus?';
    confirmDialogEl.classList.remove('hidden');

    return new Promise((resolve) => {
      function cleanup(result) {
        confirmDialogEl.classList.add('hidden');
        confirmOkEl.removeEventListener('click', onOk);
        confirmCancelEl.removeEventListener('click', onCancel);
        confirmDialogEl.removeEventListener('keydown', onKeyDown, true);
        const backdrop = confirmDialogEl.querySelector('.dialog__backdrop');
        if (backdrop) backdrop.removeEventListener('click', onCancel);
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
      const backdrop = confirmDialogEl.querySelector('.dialog__backdrop');
      if (backdrop) backdrop.addEventListener('click', onCancel);
    });
  }

  function openInputDialog({ title, placeholder, initialValue }) {
    if (!dialogEl || !dialogTitleEl || !dialogInputEl || !dialogOkEl || !dialogCancelEl) {
      return Promise.resolve(null);
    }

    dialogTitleEl.textContent = title || 'Input';
    dialogInputEl.value = initialValue || '';
    dialogInputEl.placeholder = placeholder || '';

    dialogEl.classList.remove('hidden');

    return new Promise((resolve) => {
      function cleanup(result) {
        dialogEl.classList.add('hidden');
        dialogInputEl.value = '';
        dialogInputEl.placeholder = '';
        dialogOkEl.removeEventListener('click', onOk);
        dialogCancelEl.removeEventListener('click', onCancel);
        dialogEl.removeEventListener('keydown', onKeyDown, true);
        const backdrop = dialogEl.querySelector('.dialog__backdrop');
        if (backdrop) backdrop.removeEventListener('click', onCancel);
        resolve(result);
      }
      function onOk() {
        cleanup(dialogInputEl.value);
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
      const backdrop = dialogEl.querySelector('.dialog__backdrop');
      if (backdrop) backdrop.addEventListener('click', onCancel);
      setTimeout(() => {
        dialogInputEl.focus();
        dialogInputEl.select();
      }, 0);
    });
  }

  return { openConfirmDialog, openInputDialog };
}

