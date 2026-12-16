// ============================================================
// state.js — Hierarchical topics tree, per-topic rich content, settings
// ============================================================
const state = (() => {
  const defaultSettings = {
    theme: 'dark',      // 'dark' | 'light'
    language: 'ar',     // 'ar' | 'en'
    font: 'serif',      // 'serif' | 'mono'
    fontSize: 'normal', // 'small' | 'normal' | 'medium' | 'large'
    animatedBg: true    // boolean — calm animated background on/off
  };

  let topics = {};      // id -> topic object
  let rootIds = [];     // ordered root topic ids
  let currentTopicId = null;
  let settings = { ...defaultSettings };
  let expandedTopicIds = new Set(); // ids of expanded parent topics

  function init(initialData) {
    if (initialData && initialData.topics) {
      topics = initialData.topics;
      rootIds = Array.isArray(initialData.rootIds)
        ? initialData.rootIds
        : Object.keys(topics).filter(id => !topics[id].parentId);
    } else {
      topics = {};
      rootIds = [];
    }
    if (initialData && initialData.settings) {
      settings = { ...defaultSettings, ...initialData.settings };
    }
    if (!currentTopicId && rootIds.length > 0) {
      currentTopicId = rootIds[0];
    }
  }

  function getTopic(id) { return topics[id]; }
  function getTopics() { return topics; }
  function getRootIds() { return rootIds; }
  function getCurrentTopicId() { return currentTopicId; }
  function getCurrentTopic() { return currentTopicId ? topics[currentTopicId] : null; }
  function getSettings() { return settings; }

  function setSetting(key, value) {
    settings[key] = value;
  }

  function generateId() {
    return 't_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
  }

  function addTopic(title, parentId = null) {
    const id = generateId();
    const now = Date.now();
    topics[id] = {
      id,
      title: title || (i18n.getLang() === 'ar' ? 'موضوع جديد' : 'New Topic'),
      parentId: parentId || null,
      content: '<p><br></p>',
      createdAt: now,
      updatedAt: now
    };
    if (parentId && topics[parentId]) {
      if (!topics[parentId].children) topics[parentId].children = [];
      topics[parentId].children.push(id);
    } else {
      rootIds.push(id);
    }
    return id;
  }

  function updateTopic(id, fields) {
    const topic = topics[id];
    if (!topic) return false;
    Object.assign(topic, fields, { updatedAt: Date.now() });
    return true;
  }

  function renameTopic(id, newTitle) {
    return updateTopic(id, { title: newTitle });
  }

  function deleteTopic(id) {
    const topic = topics[id];
    if (!topic) return false;
    if (topic.parentId && topics[topic.parentId]) {
      const sib = topics[topic.parentId].children || [];
      const idx = sib.indexOf(id);
      if (idx > -1) sib.splice(idx, 1);
    } else {
      const idx = rootIds.indexOf(id);
      if (idx > -1) rootIds.splice(idx, 1);
    }
    // delete descendants recursively
    const children = topic.children || [];
    children.forEach(childId => deleteTopic(childId));
    delete topics[id];
    if (currentTopicId === id) {
      currentTopicId = rootIds.length > 0 ? rootIds[0] : null;
    }
    return true;
  }

  function toggleExpand(id) {
    if (expandedTopicIds.has(id)) {
      expandedTopicIds.delete(id);
    } else {
      expandedTopicIds.add(id);
    }
  }

  function isExpanded(id) {
    return expandedTopicIds.has(id);
  }

  function setExpanded(id, expanded) {
    if (expanded) {
      expandedTopicIds.add(id);
    } else {
      expandedTopicIds.delete(id);
    }
  }

  function selectTopic(id) {
    currentTopicId = id;
  }

  function setContent(id, html) {
    if (topics[id]) {
      topics[id].content = html;
      topics[id].updatedAt = Date.now();
    }
  }

  function getContent(id) {
    return topics[id] ? topics[id].content : '<p><br></p>';
  }

  function getTreeFlattened() {
    const result = [];
    function walk(id, depth) {
      const topic = topics[id];
      if (!topic) return;
      result.push({ ...topic, depth });
      (topic.children || []).forEach(childId => walk(childId, depth + 1));
    }
    rootIds.forEach(id => walk(id, 0));
    return result;
  }

  // Returns only visible topics based on expand/collapse state, with tree-guide path info
  function getVisibleTree() {
    const result = [];
    function walk(id, depth, ancestorPath) {
      const topic = topics[id];
      if (!topic) return;
      result.push({ ...topic, depth, ancestorPath: [...ancestorPath] });
      const children = topic.children || [];
      if (expandedTopicIds.has(id)) {
        children.forEach((childId, idx) => {
          const isLast = idx === children.length - 1;
          walk(childId, depth + 1, [...ancestorPath, { parentId: id, isLast }]);
        });
      }
    }
    rootIds.forEach((id, idx) => {
      const isLast = idx === rootIds.length - 1;
      walk(id, 0, [{ parentId: null, isLast }]);
    });
    return result;
  }

  return {
    init, getTopic, getTopics, getRootIds, getCurrentTopicId, getCurrentTopic,
    getSettings, setSetting, addTopic, updateTopic, renameTopic, deleteTopic,
    toggleExpand, isExpanded, setExpanded,
    selectTopic, setContent, getContent, getTreeFlattened, getVisibleTree, generateId
  };
})();