export function createLoadingController(opts = {}) {
  const globalLoadingEl = opts.globalLoadingEl || document.getElementById('global-loading');

  let loadingCounter = 0;

  function showLoading() {
    loadingCounter += 1;
    if (!globalLoadingEl) return;
    globalLoadingEl.classList.remove('hidden');
    globalLoadingEl.classList.add('loading--visible');
  }

  function hideLoading() {
    loadingCounter = Math.max(loadingCounter - 1, 0);
    if (!globalLoadingEl || loadingCounter > 0) return;
    globalLoadingEl.classList.remove('loading--visible');
    globalLoadingEl.classList.add('hidden');
  }

  async function withLoading(fn) {
    // Avoid annoying flicker for fast operations
    let shown = false;
    const t = setTimeout(() => {
      shown = true;
      showLoading();
    }, 220);
    try {
      return await fn();
    } finally {
      clearTimeout(t);
      if (shown) hideLoading();
    }
  }

  return { showLoading, hideLoading, withLoading };
}

