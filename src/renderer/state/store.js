export function createStore(initialState = {}) {
  const state = initialState;
  const listeners = new Set();

  function getState() {
    return state;
  }

  function setState(patchOrFn) {
    const prev = { ...state };
    const patch = typeof patchOrFn === 'function' ? patchOrFn(state) : patchOrFn;
    if (patch && typeof patch === 'object') {
      Object.assign(state, patch);
    }
    listeners.forEach((fn) => {
      try {
        fn(state, prev);
      } catch (e) {
        console.error('store subscriber error', e);
      }
    });
    return state;
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  return { getState, setState, subscribe };
}

