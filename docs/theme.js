// Runs before the stylesheet on both entry points so the first paint uses the saved palette.
(() => {
  const key = 'objectif-jap-theme';
  const root = document.documentElement;
  const chrome = document.querySelector('meta[name="theme-color"]');
  const sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>';
  const moon = '<path d="M20.9 13A9 9 0 0 1 11 3.1a9 9 0 1 0 9.9 9.9Z"/>';

  function apply(value) {
    const light = value === 'light';
    root.dataset.theme = light ? 'light' : 'dark';
    chrome.content = light ? '#fafafa' : '#101012';
    const button = document.querySelector('[data-theme-toggle]');
    if (!button) return;
    const label = light ? 'Activer le thème sombre' : 'Activer le thème clair';
    button.setAttribute('aria-label', label);
    button.title = label;
    button.innerHTML = '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      (light ? moon : sun) + '</svg>';
  }

  function restore() {
    try { apply(localStorage.getItem(key)); }
    catch { apply('dark'); }
  }

  restore();
  document.addEventListener('DOMContentLoaded', () => {
    apply(root.dataset.theme);
    document.querySelector('[data-theme-toggle]').addEventListener('click', () => {
      const next = root.dataset.theme === 'light' ? 'dark' : 'light';
      apply(next);
      try { localStorage.setItem(key, next); } catch { /* The theme still works for this page. */ }
    });
  });
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) restore();
  });
  window.addEventListener('pageshow', e => { if (e.persisted) restore(); });
})();
