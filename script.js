(() => {
  'use strict';
  const root = document.documentElement;
  const supported = ["en", "fa", "ru", "ar", "fr", "es", "zh", "hi", "pt", "bn", "de", "ja", "ko", "it", "tr", "ur", "id", "vi", "sw", "ms"];
  const rtl = new Set(['ar', 'fa', 'ur']);
  const ui = {"en": {"dark": "Dark", "light": "Light", "switchLight": "Switch to light theme", "switchDark": "Switch to dark theme", "menu": "Open navigation menu", "language": "Language"}, "fa": {"dark": "تیره", "light": "روشن", "switchLight": "تغییر به پوستهٔ روشن", "switchDark": "تغییر به پوستهٔ تیره", "menu": "باز کردن منوی پیمایش", "language": "زبان"}, "ru": {"dark": "Тёмная", "light": "Светлая", "switchLight": "Переключить на светлую тему", "switchDark": "Переключить на тёмную тему", "menu": "Открыть меню навигации", "language": "Язык"}, "ar": {"dark": "داكن", "light": "فاتح", "switchLight": "التبديل إلى المظهر الفاتح", "switchDark": "التبديل إلى المظهر الداكن", "menu": "فتح قائمة التنقل", "language": "اللغة"}, "fr": {"dark": "Sombre", "light": "Clair", "switchLight": "Passer au thème clair", "switchDark": "Passer au thème sombre", "menu": "Ouvrir le menu de navigation", "language": "Langue"}, "es": {"dark": "Oscuro", "light": "Claro", "switchLight": "Cambiar al tema claro", "switchDark": "Cambiar al tema oscuro", "menu": "Abrir menú de navegación", "language": "Idioma"}, "zh": {"dark": "深色", "light": "浅色", "switchLight": "切换到浅色主题", "switchDark": "切换到深色主题", "menu": "打开导航菜单", "language": "语言"}, "hi": {"dark": "डार्क", "light": "लाइट", "switchLight": "लाइट थीम पर जाएँ", "switchDark": "डार्क थीम पर जाएँ", "menu": "नेविगेशन मेनू खोलें", "language": "भाषा"}, "pt": {"dark": "Escuro", "light": "Claro", "switchLight": "Mudar para o tema claro", "switchDark": "Mudar para o tema escuro", "menu": "Abrir menu de navegação", "language": "Idioma"}, "bn": {"dark": "ডার্ক", "light": "লাইট", "switchLight": "লাইট থিমে যান", "switchDark": "ডার্ক থিমে যান", "menu": "নেভিগেশন মেনু খুলুন", "language": "ভাষা"}, "de": {"dark": "Dunkel", "light": "Hell", "switchLight": "Zum hellen Design wechseln", "switchDark": "Zum dunklen Design wechseln", "menu": "Navigationsmenü öffnen", "language": "Sprache"}, "ja": {"dark": "ダーク", "light": "ライト", "switchLight": "ライトテーマに切り替え", "switchDark": "ダークテーマに切り替え", "menu": "ナビゲーションメニューを開く", "language": "言語"}, "ko": {"dark": "다크", "light": "라이트", "switchLight": "라이트 테마로 전환", "switchDark": "다크 테마로 전환", "menu": "탐색 메뉴 열기", "language": "언어"}, "it": {"dark": "Scuro", "light": "Chiaro", "switchLight": "Passa al tema chiaro", "switchDark": "Passa al tema scuro", "menu": "Apri il menu di navigazione", "language": "Lingua"}, "tr": {"dark": "Koyu", "light": "Açık", "switchLight": "Açık temaya geç", "switchDark": "Koyu temaya geç", "menu": "Gezinme menüsünü aç", "language": "Dil"}, "ur": {"dark": "ڈارک", "light": "لائٹ", "switchLight": "لائٹ تھیم پر جائیں", "switchDark": "ڈارک تھیم پر جائیں", "menu": "نیویگیشن مینو کھولیں", "language": "زبان"}, "id": {"dark": "Gelap", "light": "Terang", "switchLight": "Beralih ke tema terang", "switchDark": "Beralih ke tema gelap", "menu": "Buka menu navigasi", "language": "Bahasa"}, "vi": {"dark": "Tối", "light": "Sáng", "switchLight": "Chuyển sang giao diện sáng", "switchDark": "Chuyển sang giao diện tối", "menu": "Mở menu điều hướng", "language": "Ngôn ngữ"}, "sw": {"dark": "Giza", "light": "Mwanga", "switchLight": "Badili hadi mandhari ya mwanga", "switchDark": "Badili hadi mandhari ya giza", "menu": "Fungua menyu ya urambazaji", "language": "Lugha"}, "ms": {"dark": "Gelap", "light": "Cerah", "switchLight": "Tukar kepada tema cerah", "switchDark": "Tukar kepada tema gelap", "menu": "Buka menu navigasi", "language": "Bahasa"}};
  const match = window.location.pathname.match(/(?:^|\/)index-([a-z]{2})\.html$/i);
  const locale = match ? match[1].toLowerCase() : (root.dataset.locale || 'en');
  const current = supported.includes(locale) ? locale : 'en';
  root.lang = current;
  root.dir = rtl.has(current) ? 'rtl' : 'ltr';
  root.dataset.locale = current;

  const labels = ui[current] || ui.en;
  document.querySelectorAll('.language-select').forEach((select) => {
    select.value = current;
    select.setAttribute('aria-label', labels.language);
    select.addEventListener('change', () => {
      const target = select.value;
      if (!supported.includes(target)) return;
      const file = target === 'en' ? 'index.html' : `index-${target}.html`;
      window.location.assign(new URL(file, window.location.href).href);
    });
  });

  const applyTheme = (light) => {
    root.classList.toggle('light', light);
    document.querySelectorAll('.theme-toggle').forEach((button) => {
      button.setAttribute('aria-pressed', String(light));
      button.setAttribute('aria-label', light ? labels.switchDark : labels.switchLight);
      const label = button.querySelector('.theme-label');
      if (label) label.textContent = light ? labels.light : labels.dark;
      const icon = button.querySelector('.theme-icon');
      if (icon) icon.textContent = light ? '☼' : '◐';
    });
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute('content', light ? '#F5F5F5' : '#070707');
    });
  };

  let theme = 'dark';
  try { theme = localStorage.getItem('munitos-theme') || 'dark'; } catch (_) {}
  applyTheme(theme === 'light');
  document.querySelectorAll('.theme-toggle').forEach((button) => {
    button.addEventListener('click', () => {
      const light = !root.classList.contains('light');
      applyTheme(light);
      try { localStorage.setItem('munitos-theme', light ? 'light' : 'dark'); } catch (_) {}
    });
  });

  const mobile = document.querySelector('.mobile-nav');
  if (mobile) {
    const summary = mobile.querySelector('summary');
    if (summary) summary.setAttribute('aria-label', labels.menu);
    mobile.querySelectorAll('.mobile-panel a').forEach((link) => {
      link.addEventListener('click', () => { mobile.open = false; });
    });
  }

  const header = document.querySelector('.site-header');
  if (header) {
    let last = null;
    const updateHeader = () => {
      const scrolled = window.scrollY > 8;
      if (scrolled !== last) {
        header.classList.toggle('is-scrolled', scrolled);
        last = scrolled;
      }
    };
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
    window.addEventListener('pageshow', updateHeader);
    window.addEventListener('resize', updateHeader, { passive: true });
  }
})();
