// ============================================================
// editor.js — Word-like rich text editor, formatting, paste handling
// ============================================================
const editor = (() => {
  let container = null;
  let toolbar = null;
  let isUpdating = false;
  let saveTimer = null;

  function init(editorEl, toolbarEl) {
    container = editorEl;
    toolbar = toolbarEl;
    container.dir = 'auto';
    const html = state.getContent(state.getCurrentTopicId()) || '<p><br></p>';
    container.innerHTML = html;
    normalizeDirections(container);

    container.addEventListener('input', () => {
      normalizeDirections(container);
      scheduleSave();
    });
    container.addEventListener('paste', handlePaste);
    container.addEventListener('selectionchange', () => requestUpdateToolbar());
    container.addEventListener('keyup', () => requestUpdateToolbar());
    container.addEventListener('mouseup', () => requestUpdateToolbar());
    container.addEventListener('touchend', () => requestUpdateToolbar());

    toolbar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cmd]');
      if (!btn) return;
      e.preventDefault();
      exec(btn.dataset.cmd, btn.dataset.value || null);
      container.focus();
    });

    toolbar.addEventListener('change', (e) => {
      const select = e.target.closest('select[data-cmd]');
      if (!select) return;
      exec(select.dataset.cmd, select.value);
      container.focus();
    });

    requestUpdateToolbar();
    container.focus();
  }

  function exec(cmd, value) {
    if (cmd === 'forecolor-red') { setRed(); return; }
    if (cmd === 'insertCodeBlock') { insertCodeBlock(); return; }
    if (cmd === 'removeFormat') { clearFormatting(); return; }
    if (cmd === 'fontFamily') { setFontFamily(value); return; }
    if (cmd === 'fontSize') { setFontSize(value); return; }
    document.execCommand(cmd, false, value);
    normalizeDirections(container);
    scheduleSave();
    requestUpdateToolbar();
  }

  function setContent(html) {
    if (!container) return;
    isUpdating = true;
    container.innerHTML = html || '<p><br></p>';
    normalizeDirections(container);
    isUpdating = false;
    requestUpdateToolbar();
  }

  function getContent() {
    return container ? container.innerHTML : '';
  }

  function handlePaste(e) {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    if (!text) return;
    const parts = text.split(/\r\n|\r|\n/);
    let html = '';
    parts.forEach(part => {
      const escaped = escapeHtml(part);
      html += escaped === '' ? '<p dir="auto"><br></p>' : `<p dir="auto">${escaped}</p>`;
    });
    insertHTML(html);
  }

  function insertHTML(html) {
    document.execCommand('insertHTML', false, html);
    normalizeDirections(container);
    scheduleSave();
    requestUpdateToolbar();
  }
  function insertCodeBlock() {
    const pre = document.createElement('pre');
    pre.dir = 'ltr';
    pre.textContent = '';
    const wrapper = document.createElement('div');
    wrapper.dir = 'auto';
    wrapper.appendChild(pre);
    insertHTML(wrapper.outerHTML);
  }

  function clearFormatting() {
    document.execCommand('removeFormat', false, null);
    container.querySelectorAll('[style]').forEach(el => el.removeAttribute('style'));
    normalizeDirections(container);
    scheduleSave();
    requestUpdateToolbar();
  }

  function setRed() {
    document.execCommand('styleWithCSS', false, true);
    document.execCommand('foreColor', false, '#f87171');
    document.execCommand('styleWithCSS', false, false);
    normalizeDirections(container);
    scheduleSave();
    requestUpdateToolbar();
  }

  function setFontSize(size) {
    const map = { small: '1', normal: '3', medium: '4', large: '5' };
    document.execCommand('fontSize', false, map[size] || '3');
    normalizeDirections(container);
    scheduleSave();
    requestUpdateToolbar();
  }

  function setFontFamily(family) {
    const name = family === 'mono'
      ? 'Consolas,"Courier New",Courier,monospace'
      : '"Times New Roman","Traditional Arabic",Times,serif';
    document.execCommand('fontName', false, name);
    normalizeDirections(container);
    scheduleSave();
    requestUpdateToolbar();
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function normalizeDirections(root) {
    root.querySelectorAll('p, div, h1, h2, h3, h4, h5, h6, li, pre, blockquote').forEach(el => {
      el.dir = 'auto';
    });
    root.querySelectorAll('pre').forEach(el => {
      el.dir = 'ltr';
      el.style.textAlign = 'left';
    });
  }

  function flush() {
    if (container && state.getCurrentTopicId()) {
      state.setContent(state.getCurrentTopicId(), container.innerHTML);
    }
  }

  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      flush();
      storage.save(state);
      showSaveStatus(i18n.t('saveStatus'));
    }, 300);
  }

  let toolbarTimer = null;
  function requestUpdateToolbar() {
    if (toolbarTimer) clearTimeout(toolbarTimer);
    toolbarTimer = setTimeout(updateToolbarState, 60);
  }

  function updateToolbarState() {
    if (!toolbar || isUpdating) return;
    const stateCmds = ['bold', 'italic', 'underline',
      'insertUnorderedList', 'insertOrderedList'];
    stateCmds.forEach(cmd => {
      try {
        const active = document.queryCommandState(cmd);
        const btn = toolbar.querySelector(`[data-cmd="${cmd}"]`);
        if (btn) btn.classList.toggle('active', active);
      } catch (err) { /* queryCommandState may throw for unsupported cmds */ }
    });

    // Code block active state: check if selection ancestor is a <pre>
    try {
      const sel = window.getSelection();
      let activePre = false;
      if (sel && sel.rangeCount > 0) {
        let node = sel.anchorNode;
        while (node && node.nodeType === Node.TEXT_NODE) {
          node = node.parentElement;
        }
        while (node && node !== container) {
          if (node.tagName === 'PRE') { activePre = true; break; }
          node = node.parentElement;
        }
      }
      const codeBtn = toolbar.querySelector('[data-cmd="insertCodeBlock"]');
      if (codeBtn) codeBtn.classList.toggle('active', activePre);
    } catch (err) { /* ignore */ }
  }

  return {
    init, setContent, getContent, flush, insertCodeBlock,
    clearFormatting, setRed, setFontSize, setFontFamily,
    handlePaste, exec
  };
})();

function showSaveStatus(msg) {
  const el = document.getElementById('save-status');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 1500);
}