// ============================================================
// app.js — App initialization, event wiring, topic switching, UI updates
// ============================================================
const app = (() => {
  const els = {};
  let isRendering = false;
  let openMenuTopicId = null;

  function init() {
    // cache DOM elements
    els.html = document.documentElement;
    els.editor = document.getElementById('editor');
    els.toolbar = document.getElementById('editor-toolbar');
    els.topicList = document.getElementById('topic-tree');
    els.btnListBullet = els.toolbar.querySelector('[data-cmd="insertUnorderedList"]');
    els.btnListNumber = els.toolbar.querySelector('[data-cmd="insertOrderedList"]');
    els.btnCodeBlock = els.toolbar.querySelector('[data-cmd="insertCodeBlock"]');
    els.emptyState = document.getElementById('empty-state');
    els.btnAddTopic = document.getElementById('btn-add-topic');
    els.btnExport = document.getElementById('btn-export');
    els.btnImport = document.getElementById('btn-import');
    els.fileInput = document.getElementById('file-import');
    els.selectTheme = document.getElementById('select-theme');
    els.selectLang = document.getElementById('select-lang');
    els.selectFont = document.getElementById('select-font');
    els.selectSize = document.getElementById('select-size');
    els.app = document.getElementById('app');
    els.btnToggleSidebar = document.getElementById('btn-toggle-sidebar');
    els.btnAnimatedBg = document.getElementById('btn-animated-bg');
    els.animatedBg = document.getElementById('animated-bg');

    // load persisted data or start fresh
    const saved = storage.load();
    if (saved) {
      state.init(saved);
    } else {
      state.init(null);
      if (state.getRootIds().length === 0) {
        const id = state.addTopic(i18n.getLang() === 'ar' ? 'موضوع أول' : 'First Topic', null);
        selectTopic(id);
      }
    }

    applySettings();
    editor.init(els.editor, els.toolbar);
    editor.setContent(state.getContent(state.getCurrentTopicId()));

    wireEvents();
    renderSidebar();
    updateTitle();
    updateToolbarLabels();

    window.addEventListener('langchange', () => {
      renderSidebar();
      updateTitle();
      updateToolbarLabels();
    });
  }

  function applySettings() {
    const s = state.getSettings();
    els.html.setAttribute('data-theme', s.theme);
    els.selectTheme.value = s.theme;
    i18n.setLang(s.language);
    els.selectLang.value = s.language;
    els.selectFont.value = s.font;
    els.selectSize.value = s.fontSize;
    applyEditorFontAndSize();
    applyAnimatedBgSetting();
  }

  function applyEditorFontAndSize() {
    const s = state.getSettings();
    els.editor.style.fontFamily = s.font === 'mono'
      ? 'Consolas, "Courier New", monospace'
      : 'var(--font-serif)';
    const sizeMap = { small: '1rem', normal: '1.15rem', medium: '1.35rem', large: '1.6rem' };
    els.editor.style.fontSize = sizeMap[s.fontSize] || '1.15rem';
  }

  function applyAnimatedBgSetting() {
    const s = state.getSettings();
    if (els.app && els.animatedBg) {
      if (s.animatedBg === false) {
        els.app.classList.add('animated-bg-off');
        if (els.btnAnimatedBg) els.btnAnimatedBg.title = i18n.t('animatedBgOn');
      } else {
        els.app.classList.remove('animated-bg-off');
        if (els.btnAnimatedBg) els.btnAnimatedBg.title = i18n.t('animatedBgOff');
      }
    }
  }

  function wireEvents() {
    // add topic
    els.btnAddTopic.addEventListener('click', () => {
      const title = prompt(i18n.t('newTopicName'), i18n.t('enterTopicName'));
      if (title === null) return;
      const trimmed = String(title).trim();
      if (!trimmed) return;
      const id = state.addTopic(trimmed, null);
      selectTopic(id);
    });

    // export / import
    els.btnExport.addEventListener('click', () => storage.exportJSON());
    els.btnImport.addEventListener('click', () => els.fileInput.click());
    els.fileInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const data = await storage.importJSON(file);
        state.init(data);
        applySettings();
        editor.setContent(state.getContent(state.getCurrentTopicId()));
        renderSidebar();
        updateTitle();
        storage.save(state);
        showSaveStatus(i18n.t('import'));
      } catch (err) {
        alert(err.message);
      }
      e.target.value = '';
    });

    // settings
    els.selectTheme.addEventListener('change', (e) => {
      state.setSetting('theme', e.target.value);
      els.html.setAttribute('data-theme', e.target.value);
      storage.save(state);
    });

    // animated background toggle
    if (els.btnAnimatedBg && els.app) {
      els.btnAnimatedBg.addEventListener('click', () => {
        state.setSetting('animatedBg', !state.getSettings().animatedBg);
        applyAnimatedBgSetting();
        showSaveStatus(i18n.t('saveStatus'));
      });
    }
    els.selectLang.addEventListener('change', (e) => {
      state.setSetting('language', e.target.value);
      i18n.setLang(e.target.value);
      storage.save(state);
    });
    els.selectFont.addEventListener('change', (e) => {
      state.setSetting('font', e.target.value);
      applyEditorFontAndSize();
      storage.save(state);
    });
    els.selectSize.addEventListener('change', (e) => {
      state.setSetting('fontSize', e.target.value);
      applyEditorFontAndSize();
      storage.save(state);
    });

    // Sidebar toggle — collapse/expand for max writing space
    if (els.btnToggleSidebar && els.app) {
      els.btnToggleSidebar.addEventListener('click', () => {
        els.app.classList.toggle('sidebar-collapsed');
        closeMenu();
      });
    }

    // Close menu on outside click
    document.addEventListener('click', (ev) => {
      const menu = document.getElementById('topic-menu-popover');
      if (menu && !menu.contains(ev.target) && !ev.target.closest('[data-menu-trigger]')) {
        closeMenu();
      }
    });

    // Close menu on Escape
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') closeMenu();
    });
  }

  function closeMenu() {
    openMenuTopicId = null;
    const menu = document.getElementById('topic-menu-popover');
    if (menu) menu.remove();
  }

  function positionMenu(menu, anchor) {
    const rect = anchor.getBoundingClientRect();
    const menuWidth = 220;
    const gap = 8;
    const isRtl = document.documentElement.dir === 'rtl';

    let top = rect.bottom + gap;
    let left;

    if (isRtl) {
      left = rect.right - menuWidth;
      if (left < 8) left = 8;
    } else {
      left = rect.left;
      const maxLeft = window.innerWidth - menuWidth - 8;
      if (left > maxLeft) left = maxLeft;
      if (left < 8) left = 8;
    }

    const maxTop = window.innerHeight - 40;
    if (top + 160 > maxTop) {
      top = rect.top - 160 - gap;
    }

    menu.style.top = top + 'px';
    menu.style.left = left + 'px';
    menu.style.width = menuWidth + 'px';
    menu.style.position = 'fixed';
    menu.style.zIndex = '1000';
  }

  function openMenu(topicId, anchorEl) {
    closeMenu();
    openMenuTopicId = topicId;

    const menu = document.createElement('div');
    menu.id = 'topic-menu-popover';
    menu.className = 'topic-menu';
    menu.dir = document.documentElement.dir;

    const items = [
      { label: i18n.t('rename'), action: () => handleRename(topicId) },
      { label: i18n.t('newSubtopic'), action: () => handleNewSubtopic(topicId) },
      { divider: true },
      { label: i18n.t('deleteTopic'), action: () => handleDelete(topicId), class: 'menu-delete' }
    ];

    items.forEach(item => {
      if (item.divider) {
        const div = document.createElement('div');
        div.className = 'topic-menu-divider';
        menu.appendChild(div);
        return;
      }
      const btn = document.createElement('button');
      btn.className = 'topic-menu-item' + (item.class ? ' ' + item.class : '');
      btn.textContent = item.label;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        item.action();
        closeMenu();
      });
      menu.appendChild(btn);
    });

    document.body.appendChild(menu);
    positionMenu(menu, anchorEl);
  }

  function handleRename(topicId) {
    const topic = state.getTopic(topicId);
    if (!topic) return;

    const newName = prompt(i18n.t('renameTopic'), topic.title);
    if (newName === null) return;
    const trimmed = String(newName).trim();
    if (!trimmed || trimmed === topic.title) return;

    editor.flush();
    state.renameTopic(topic.id, trimmed);
    storage.save(state);
    renderSidebar();
    showSaveStatus(i18n.t('saveStatus'));
  }

  function handleNewSubtopic(parentId) {
    const parent = state.getTopic(parentId);
    if (!parent) return;

    const title = prompt(i18n.t('newSubtopic'), i18n.t('enterTopicName'));
    if (title === null) return;
    const trimmed = String(title).trim();
    if (!trimmed) return;

    editor.flush();
    state.setExpanded(parentId, true); // auto-expand parent so children are visible
    const id = state.addTopic(trimmed, parentId);
    storage.save(state);
    renderSidebar();
    selectTopic(id);
    showSaveStatus(i18n.t('saveStatus'));
  }

  function handleDelete(topicId) {
    const topic = state.getTopic(topicId);
    if (!topic) return;

    if (confirm(i18n.t('confirmDelete'))) {
      editor.flush();
      state.deleteTopic(topic.id);
      storage.save(state);
      renderSidebar();
      updateTitle();
      editor.setContent(state.getContent(state.getCurrentTopicId()));
      showSaveStatus(i18n.t('saveStatus'));
    }
  }

  function selectTopic(id) {
    // persist current topic content before switching
    editor.flush();
    storage.save(state);
    state.selectTopic(id);
    editor.setContent(state.getContent(id) ? state.getContent(id) : '<p><br></p>');
    renderSidebar();
    updateTitle();
    showSaveStatus(i18n.t('saveStatus'));
  }

  function renderSidebar() {
    if (isRendering) return;
    isRendering = true;
    const tree = els.topicList;
    tree.innerHTML = '';
    const visible = state.getVisibleTree();

    if (visible.length === 0) {
      els.emptyState.style.display = 'flex';
      isRendering = false;
      return;
    }
    els.emptyState.style.display = 'none';

    const isRtl = document.documentElement.dir === 'rtl';
    const INDENT = 20;

    const frag = document.createDocumentFragment();
    visible.forEach(topic => {
      const div = document.createElement('div');
      div.className = 'topic-item' + (topic.id === state.getCurrentTopicId() ? ' active' : '');
      div.style.paddingInlineStart = (topic.depth * INDENT) + 'px';
      div.dataset.topicId = topic.id;
      div.dataset.depth = topic.depth;
      div.dataset.hasChildren = (topic.children && topic.children.length > 0) ? 'true' : 'false';
      div.dataset.isExpanded = state.isExpanded(topic.id) ? 'true' : 'false';

      // --- Tree guide column (visual indent lines + branch connectors) ---
      const guideCol = document.createElement('div');
      guideCol.className = 'tree-guide';
      guideCol.style.width = (topic.depth * INDENT) + 'px';
      guideCol.style.display = 'flex';
      guideCol.style.alignItems = 'center';

      // Draw ancestor vertical lines + branch for each level above current
      for (let level = 0; level < topic.depth; level++) {
        const anc = topic.ancestorPath[level];
        const isLastAncestor = anc && anc.isLast;
        const isParentLevel = level === topic.depth - 1;

        // Vertical line segment for this ancestor level (if ancestor is NOT last child)
        const vLine = document.createElement('div');
        vLine.className = 'tree-vline';
        if (!isRtl) vLine.style.left = (level * INDENT) + 'px';
        else vLine.style.right = (level * INDENT) + 'px';
        if (anc && !anc.isLast) {
          vLine.classList.add('tree-vline-active');
        }
        guideCol.appendChild(vLine);

        // Branch connector at parent level (├ or └ style)
        if (isParentLevel) {
          const branch = document.createElement('div');
          branch.className = 'tree-branch';
          branch.style.left = (level * INDENT) + 'px';
          if (isRtl) branch.style.right = (level * INDENT) + 'px';
          branch.textContent = anc && anc.isLast ? '└──' : '├──';
          branch.style.fontSize = '0.75rem';
          branch.style.lineHeight = '1';
          branch.style.color = 'var(--color-text-muted)';
          guideCol.appendChild(branch);
        }
      }

      // Chevron for topics with children
      if (topic.children && topic.children.length > 0) {
        const chevron = document.createElement('button');
        chevron.className = 'tree-chevon';
        chevron.setAttribute('aria-label', state.isExpanded(topic.id) ? 'طي الموضوع' : 'توسيع الموضوع');
        chevron.textContent = state.isExpanded(topic.id) ? '▾' : '▸';
        chevron.addEventListener('click', (ev) => {
          ev.stopPropagation();
          state.toggleExpand(topic.id);
          storage.save(state);
          renderSidebar();
        });
        guideCol.appendChild(chevron);
      }

      // Title span — clicking selects the topic and closes any open menu
      const titleSpan = document.createElement('span');
      titleSpan.className = 'topic-title';
      titleSpan.textContent = topic.title;
      titleSpan.title = topic.title;
      titleSpan.addEventListener('click', (ev) => {
        ev.stopPropagation();
        closeMenu();
        selectTopic(topic.id);
      });

      // Actions container (holds the three-dots trigger)
      const actions = document.createElement('div');
      actions.className = 'topic-actions';

      // Three-dots trigger button
      const menuBtn = document.createElement('button');
      menuBtn.className = 'btn-menu';
      menuBtn.setAttribute('data-menu-trigger', 'true');
      menuBtn.setAttribute('aria-label', i18n.t('menu'));
      menuBtn.textContent = '•••';
      menuBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        openMenu(topic.id, menuBtn);
      });

      actions.appendChild(menuBtn);

      div.appendChild(guideCol);
      // Expand/collapse toggle button for topics with subtopics
      const toggleBtn = document.createElement('button');
      toggleBtn.className = 'topic-toggle';
      toggleBtn.setAttribute('aria-label', state.isExpanded(topic.id) ? 'طي الموضوع' : 'توسيع الموضوع');
      toggleBtn.textContent = state.isExpanded(topic.id) ? '▾' : '▸';
      toggleBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        state.toggleExpand(topic.id);
        storage.save(state);
        renderSidebar();
      });

div.appendChild(titleSpan);
div.appendChild(toggleBtn);
      div.appendChild(actions);
      frag.appendChild(div);
    });
    tree.appendChild(frag);
    isRendering = false;
  }

  function updateTitle() {
    const topic = state.getCurrentTopic();
    const appTitle = i18n.t('appTitle');
    const brand = document.getElementById('brand-text');
    const htmlTitle = document.getElementById('html-title');
    if (brand) brand.textContent = topic ? `${appTitle} — ${escapeHtml(topic.title)}` : appTitle;
    if (htmlTitle) htmlTitle.textContent = topic ? `${topic.title} — ${i18n.t('brandTitle')}` : i18n.t('brandTitle');
  }

  function updateToolbarLabels() {
    const labels = {
      bold: i18n.t('bold'), italic: i18n.t('italic'), underline: i18n.t('underline'),
      'forecolor-red': i18n.t('colorRed'), removeFormat: i18n.t('clearFormatting'),
      insertUnorderedList: i18n.t('listBullet'), insertOrderedList: i18n.t('listNumber'),
      insertCodeBlock: i18n.t('codeBlock'), justifyLeft: i18n.t('alignLeft'),
      justifyCenter: i18n.t('alignCenter'), justifyRight: i18n.t('alignRight')
    };
    Object.entries(labels).forEach(([cmd, text]) => {
      const btn = els.toolbar.querySelector(`[data-cmd="${cmd}"]`);
      if (btn) btn.title = text;
    });

    // Bilingual icon + label for the three list/code buttons
    const lang = i18n.getLang();
    const setBtn = (btn, keyAr, keyEn) => {
      if (!btn) return;
      const label = lang === 'ar' ? i18n.t(keyAr) : i18n.t(keyEn);
      const title = lang === 'ar'
        ? btn.dataset.titleAr
        : btn.dataset.titleEn;
      const labelSpan = btn.querySelector('.btn-label');
      const iconSpan = btn.querySelector('.btn-icon');
      if (labelSpan) labelSpan.textContent = label;
      if (title) btn.title = title;
      // Keep icon inline (language-independent)
    };
    setBtn(els.btnListBullet, 'listBulletAr', 'listBulletEn');
    setBtn(els.btnListNumber, 'listNumberAr', 'listNumberEn');
    setBtn(els.btnCodeBlock, 'codeBlockAr', 'codeBlockEn');
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  return { init, selectTopic, renderSidebar, applySettings };
})();