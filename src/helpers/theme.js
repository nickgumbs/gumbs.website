// theme.js — light/dark toggle, persisted in localStorage, OS preference as default.
// A tiny inline script in each page's <head> applies the theme before paint to
// avoid a flash; this module keeps the toggle buttons in sync.

const STORAGE_KEY = 'theme';

function systemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function currentTheme() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return systemTheme();
}

function apply(theme) {
  document.documentElement.setAttribute('data-theme', theme);
}

function wireToggles() {
  document.querySelectorAll('.theme-toggle').forEach((btn) => {
    if (btn.dataset.wired) return;
    btn.dataset.wired = 'true';
    btn.addEventListener('click', () => {
      const next =
        document.documentElement.getAttribute('data-theme') === 'dark'
          ? 'light'
          : 'dark';
      localStorage.setItem(STORAGE_KEY, next);
      apply(next);
    });
  });
}

export function initTheme() {
  apply(currentTheme());
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireToggles);
  } else {
    wireToggles();
  }
}
