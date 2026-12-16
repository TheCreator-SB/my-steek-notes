// ============================================================
// i18n.js — Arabic & English UI strings, RTL/LTR switching, bidi helpers
// ============================================================
const i18n = (() => {
  const strings = {
    ar: {
      appTitle: "دفتر ملاحظاتي",
      brandTitle: "دفتر ملاحظاتي - My steek Notes",
      sidebarTitle: "المواضيع",
      addTopic: "إضافة موضوع",
      newTopicName: "اسم الموضوع الجديد:",
      enterTopicName: "أدخل اسم الموضوع",
      deleteTopic: "حذف الموضوع",
      confirmDelete: "هل أنت متأكد أنك تريد حذف هذا الموضوع وكل الفروع الفرعية التابعة له؟",
      noTopics: "لا توجد مواضيع بعد. أضف موضوعًا لبدء الكتابة.",
      editorPlaceholder: "ابدأ الكتابة هنا...",
      settings: "الإعدادات",
      theme: "السمة",
      themeDark: "داكن (مريح للعين)",
      themeLight: "فاتح (ورق دافئ)",
      language: "اللغة",
      langAr: "العربية",
      langEn: "English",
      export: "تصدير JSON",
      import: "استيراد JSON",
      font: "الخط",
      fontSerif: "رسومي كلاسيكي (Serif)",
      fontMono: "مسافات متساوية (كود)",
      size: "الحجم",
      sizeSmall: "صغير",
      sizeNormal: "طبيعي",
      sizeMedium: "متوسط",
      sizeLarge: "كبير",
      bold: "عريض",
      italic: "مائل",
      underline: "تسطير",
      colorRed: "لون أحمر (مهم)",
      clearFormatting: "مسح التنسيق",
      listBullet: "قائمة نقطية",
      listBulletAr: "• قائمة نقطية",
      listBulletEn: "• Bullets",
      listNumber: "قائمة مرقمة",
      listNumberAr: "1. قائمة مرقمة",
      listNumberEn: "1. Numbered",
      codeBlock: "كتلة كود",
      codeBlockAr: "كود",
      codeBlockEn: "Code",
      alignLeft: "محاذاة لليسار",
      alignRight: "محاذاة لليمين",
      alignCenter: "توسيط",
      saveStatus: "تم الحفظ تلقائيًا",
      unsaved: "جاري الحفظ...",
      menu: "القائمة",
      rename: "إعادة التسمية",
      newSubtopic: "موضوع فرعي جديد",
      deleteTopic: "حذف الموضوع",
      renameTopic: "إعادة تسمية الموضوع",
      enterNewName: "أدخل الاسم الجديد:",
      confirmDelete: "هل أنت متأكد أنك تريد حذف هذا الموضوع وكل الفروع الفرعية التابعة له؟",
      animatedBgOn: "تشغيل الخلفية المتحركة",
      animatedBgOff: "إيقاف الخلفية المتحركة",
      animatedBg: "الخلفية المتحركة"
    },
    en: {
      appTitle: "My Notes",
      brandTitle: "My Notes - My steek Notes",
      sidebarTitle: "Topics",
      addTopic: "Add Topic",
      newTopicName: "New topic name:",
      enterTopicName: "Enter topic name",
      deleteTopic: "Delete Topic",
      confirmDelete: "Are you sure you want to delete this topic and all its sub-topics?",
      noTopics: "No topics yet. Add a topic to start writing.",
      editorPlaceholder: "Start writing here...",
      settings: "Settings",
      theme: "Theme",
      themeDark: "Dark (eye comfort)",
      themeLight: "Light (warm paper)",
      language: "Language",
      langAr: "العربية",
      langEn: "English",
      export: "Export JSON",
      import: "Import JSON",
      font: "Font",
      fontSerif: "Roman / Serif",
      fontMono: "Monospace (Code)",
      size: "Size",
      sizeSmall: "Small",
      sizeNormal: "Normal",
      sizeMedium: "Medium",
      sizeLarge: "Large",
      bold: "Bold",
      italic: "Italic",
      underline: "Underline",
      colorRed: "Red (Important)",
      clearFormatting: "Clear Formatting",
      listBullet: "Bulleted List",
      listBulletAr: "• قائمة نقطية",
      listBulletEn: "• Bullets",
      listNumber: "Numbered List",
      listNumberAr: "1. قائمة مرقمة",
      listNumberEn: "1. Numbered",
      codeBlock: "Code Block",
      codeBlockAr: "كود",
      codeBlockEn: "Code",
      alignLeft: "Align Left",
      alignRight: "Align Right",
      alignCenter: "Center",
      saveStatus: "Saved automatically",
      unsaved: "Saving...",
      menu: "Menu",
      rename: "Rename",
      newSubtopic: "New Subtopic",
      deleteTopic: "Delete Topic",
      renameTopic: "Rename Topic",
      enterNewName: "Enter new name:",
      confirmDelete: "Are you sure you want to delete this topic and all its sub-topics?",
      animatedBgOn: "Enable animated background",
      animatedBgOff: "Disable animated background",
      animatedBg: "Animated background"
    }
  };

  let current = 'ar';

  function t(key) {
    return strings[current][key] || key;
  }

  function setLang(lang) {
    if (strings[lang]) {
      current = lang;
      const html = document.documentElement;
      html.dir = lang === 'ar' ? 'rtl' : 'ltr';
      html.lang = lang;
      if (document.body) document.body.dir = lang === 'ar' ? 'rtl' : 'ltr';
      window.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
    }
  }

  function getLang() { return current; }

  return { t, setLang, getLang, strings };
})();