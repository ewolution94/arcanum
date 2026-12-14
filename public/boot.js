// Before the first paint: this device's theme and language, so the page never flashes the wrong
// one. Mirrors src/lib/theme.svelte.ts and src/lib/i18n.svelte.ts; keep them in step.
(function () {
  try {
    var theme = localStorage.getItem('arcanum:theme');
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
  } catch (e) {}
  try {
    var lang = localStorage.getItem('ewo:lang');
    if (lang === 'de' || lang === 'en') document.documentElement.lang = lang;
    else if ((navigator.language || '').toLowerCase().indexOf('de') === 0) document.documentElement.lang = 'de';
  } catch (e) {}
})();
