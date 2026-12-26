/* Theme toggle + footer year for standalone policy pages. */
(() => {
  const KEY = 'tce.theme';
  const root = document.documentElement;
  function apply(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    root.dataset.theme = next;
    try { localStorage.setItem(KEY, next); } catch (e) {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'dark' ? '#0e171e' : '#f5eee2');
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      const label = next === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      btn.setAttribute('aria-pressed', next === 'dark' ? 'true' : 'false');
      const icon = btn.querySelector('.theme-icon');
      if (icon) icon.textContent = next === 'dark' ? '☀' : '◐';
    }
  }
  apply(root.dataset.theme || 'light');
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.addEventListener('click', () => apply(root.dataset.theme === 'dark' ? 'light' : 'dark'));
  const year = document.getElementById('footer-year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
