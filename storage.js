// ============================================================
// storage.js — Automatic local persistence + JSON export/import
// ============================================================
const STORAGE_KEY = 'mysteak_notes_v1';

const storage = (() => {
  function save(stateObj) {
    const payload = {
      version: 1,
      savedAt: Date.now(),
      topics: stateObj.getTopics(),
      rootIds: stateObj.getRootIds(),
      settings: stateObj.getSettings(),
      currentTopicId: stateObj.getCurrentTopicId()
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (e) {
      console.error('localStorage save failed:', e);
      return false;
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !data.topics || !Array.isArray(data.rootIds)) return null;
      return data;
    } catch (e) {
      console.error('localStorage load failed:', e);
      return null;
    }
  }

  function exportJSON() {
    const payload = {
      version: 1,
      exportedAt: Date.now(),
      topics: state.getTopics(),
      rootIds: state.getRootIds(),
      settings: state.getSettings(),
      currentTopicId: state.getCurrentTopicId()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-notes-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function importJSON(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result);
          if (!data || !data.topics || !Array.isArray(data.rootIds)) {
            throw new Error('Invalid JSON structure');
          }
          resolve(data);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  function clear() {
    localStorage.removeItem(STORAGE_KEY);
  }

  return { save, load, exportJSON, importJSON, clear };
})();