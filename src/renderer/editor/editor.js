export function createEditor(refs, deps) {
  const noteEditor = refs.noteEditor;
  const noteTitle = refs.noteTitle;
  const setSaveStatus = refs.setSaveStatus;
  const DEBOUNCE_MS = refs.DEBOUNCE_MS || 600;

  const api = deps.api;
  const store = deps.store;

  function getEditorContent() {
    if (!noteEditor) return '';
    return noteEditor.innerHTML || '';
  }

  function setEditorContent(html) {
    if (!noteEditor) return;
    noteEditor.innerHTML = html || '';
  }

  function enable(enabled) {
    if (!noteEditor) return;
    noteEditor.contentEditable = enabled ? 'true' : 'false';
  }

  function normalizeEditorHtml(html) {
    if (!html || typeof html !== 'string') return '';
    const div = document.createElement('div');
    div.innerHTML = html;
    div.querySelectorAll('em,strong,b,i').forEach((el) => {
      const frag = document.createDocumentFragment();
      while (el.firstChild) frag.appendChild(el.firstChild);
      el.replaceWith(frag);
    });
    div.querySelectorAll('div').forEach((el) => {
      if (el.childNodes.length === 0) el.remove();
    });
    return div.innerHTML;
  }

  function debouncedSave() {
    const state = store.getState();
    if (state.saveTimeoutId) clearTimeout(state.saveTimeoutId);
    const id = setTimeout(() => {
      store.setState({ saveTimeoutId: null });
      const s = store.getState();
      if (!s.currentGroup || !s.currentNoteFileName) return;
      const content = normalizeEditorHtml(getEditorContent());
      const title = noteTitle && noteTitle.value ? noteTitle.value.trim() : '';
      if (s.currentGroupIsOnline && s.currentNoteId) {
        setSaveStatus('Saving…');
        // online save handled in renderer (for now) — keep compatibility
        return;
      }
      setSaveStatus('Saving…');
      api.saveNote(s.currentGroup, s.currentNoteFileName, content).then((ok) => {
        setSaveStatus(ok ? 'Saved' : 'Error saving');
        if (ok) setTimeout(() => setSaveStatus(''), 1500);
      });
    }, DEBOUNCE_MS);
    store.setState({ saveTimeoutId: id });
  }

  function flushSaveNow() {
    const state = store.getState();
    if (state.saveTimeoutId) {
      clearTimeout(state.saveTimeoutId);
      store.setState({ saveTimeoutId: null });
    }
    const s = store.getState();
    if (!s.currentGroup || !s.currentNoteFileName) return Promise.resolve(false);
    const content = normalizeEditorHtml(getEditorContent());
    const title = noteTitle && noteTitle.value ? noteTitle.value.trim() : '';
    if (s.currentGroupIsOnline && s.currentNoteId) {
      // online save still handled outside for now
      return Promise.resolve(true);
    }
    setSaveStatus('Saving…');
    return api.saveNote(s.currentGroup, s.currentNoteFileName, content).then((ok) => {
      setSaveStatus(ok ? 'Saved' : 'Error saving');
      if (ok) setTimeout(() => setSaveStatus(''), 1500);
      return !!ok;
    });
  }

  function setupAutosave() {
    if (!noteEditor) return;
    noteEditor.addEventListener('input', () => debouncedSave());
  }

  const PASTE_IMAGE_MAX_WIDTH = 1200;

  function insertImageAtCursor(src) {
    if (!noteEditor) return;
    noteEditor.focus();
    const sel = window.getSelection();
    if (sel && sel.rangeCount === 0) {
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
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(null);
              return;
            }
            const reader = new FileReader();
            reader.onload = () => {
              const dataUrl = reader.result;
              const base64 = String(dataUrl || '').replace(/^data:image\/\w+;base64,/, '');
              resolve(base64 || null);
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
    const s = store.getState();
    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        e.preventDefault();
        const file = items[i].getAsFile();
        if (!file || !s.currentGroup) return;
        resizeAndCompressImage(file)
          .then((base64) => {
            if (!base64) return;
            return api.savePastedImage(s.currentGroup, base64).then((res) => {
              if (!res || !res.ok) return;
              const groupHost = encodeURIComponent(String(s.currentGroup || '').replace(/\//g, '~'));
              const src = `note-asset://${groupHost}/${res.relativePath}`;
              insertImageAtCursor(src);
            });
          })
          .catch(() => {});
        return;
      }
    }
  }

  const FLOWCHART_SHAPE_SIZES = { start: [90, 38], end: [90, 38], gate: [64, 64], task: [100, 40] };
  const FLOWCHART_LABELS = { start: 'Start', end: 'End', gate: 'Ya/Tidak', task: 'Task' };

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

  function drawFlowchartShape(ctx, shape, taskIndex) {
    const [w, h] = FLOWCHART_SHAPE_SIZES[shape.type] || [80, 40];
    const x = shape.x - w / 2;
    const y = shape.y - h / 2;
    const label =
      shape.label ||
      (shape.type === 'task'
        ? FLOWCHART_LABELS.task + (taskIndex != null ? ' ' + (taskIndex + 1) : '')
        : FLOWCHART_LABELS[shape.type]);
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

  function drawFlowchart(canvas, shapes) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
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
    const s = store.getState();
    if (!s.currentGroup || !noteEditor) return;
    noteEditor.focus();
    const sel = window.getSelection();
    if (sel && sel.rangeCount === 0) {
      const r = document.createRange();
      r.selectNodeContents(noteEditor);
      r.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r);
    }
    const html =
      '<div class="editor-sketch-wrap" contenteditable="false">' +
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
    const s = store.getState();
    const wrap = btn && btn.closest ? btn.closest('.editor-sketch-wrap') : null;
    if (!wrap || !s.currentGroup || !noteEditor) return;
    const canvas = wrap.querySelector('.editor-sketch-canvas');
    if (!canvas) return;
    if (wrap._flowchartShapes && wrap._flowchartShapes.length > 0) {
      drawFlowchart(canvas, wrap._flowchartShapes);
    }
    const dataUrl = canvas.toDataURL('image/png');
    const base64 = dataUrl.replace(/^data:image\/\w+;base64,/, '');
    api.savePastedImage(s.currentGroup, base64).then((res) => {
      if (!res || !res.ok) return;
      const groupHost = encodeURIComponent(String(s.currentGroup || '').replace(/\//g, '~'));
      const src = `note-asset://${groupHost}/${res.relativePath}`;
      const img = document.createElement('img');
      img.src = src;
      img.alt = 'Sketch';
      img.className = 'editor-pasted-image';
      wrap.parentNode.replaceChild(img, wrap);
      noteEditor.dispatchEvent(new InputEvent('input', { bubbles: true }));
    });
  }

  return {
    getEditorContent,
    setEditorContent,
    enable,
    normalizeEditorHtml,
    debouncedSave,
    flushSaveNow,
    setupAutosave,
    handleEditorPaste,
    initSketchCanvases,
    insertSketchBlock,
    handleSketchSave,
  };
}

