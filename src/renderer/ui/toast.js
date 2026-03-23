export function createToast(containerEl) {
  const container = containerEl || document.getElementById('toast-container');
  let toastTimeoutIds = [];

  function showToast(type, message) {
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

  function clearAllToasts() {
    toastTimeoutIds.forEach((id) => clearTimeout(id));
    toastTimeoutIds = [];
    if (container) container.innerHTML = '';
  }

  return { showToast, clearAllToasts };
}

