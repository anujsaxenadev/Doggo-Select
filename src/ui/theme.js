export const THEME_STORAGE_KEY = 'doggo-select-theme';
export const THEME_COLORS = Object.freeze({
  light: '#00a862',
  dark: '#121917',
});

function normalizeTheme(value) {
  return value === 'light' || value === 'dark' ? value : null;
}

export function createThemeToggle({
  document = globalThis.document,
  storage = globalThis.localStorage,
  matchMedia = globalThis.matchMedia?.bind(globalThis),
} = {}) {
  const root = document.documentElement;
  const button = document.querySelector('#theme-toggle');
  const meta = document.querySelector('meta[name="theme-color"]');
  const media =
    typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;

  function readStoredTheme() {
    try {
      return normalizeTheme(storage?.getItem(THEME_STORAGE_KEY));
    } catch {
      return null;
    }
  }

  function writeStoredTheme(theme) {
    try {
      storage?.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures, for example in private browsing mode.
    }
  }

  function getSystemTheme() {
    return media?.matches ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    const nextTheme = normalizeTheme(theme) ?? 'light';
    const otherTheme = nextTheme === 'dark' ? 'light' : 'dark';
    const label = `Switch to ${otherTheme} mode`;

    root.dataset.theme = nextTheme;

    if (button) {
      button.setAttribute('aria-label', label);
      button.title = label;
    }

    meta?.setAttribute('content', THEME_COLORS[nextTheme]);

    return nextTheme;
  }

  let storedTheme = readStoredTheme();
  applyTheme(storedTheme ?? getSystemTheme());

  const handleToggle = () => {
    const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    storedTheme = nextTheme;
    writeStoredTheme(nextTheme);
    applyTheme(nextTheme);
  };

  const handleSystemChange = (event) => {
    if (storedTheme) {
      return;
    }

    applyTheme(event.matches ? 'dark' : 'light');
  };

  button?.addEventListener('click', handleToggle);
  media?.addEventListener?.('change', handleSystemChange);

  return {
    get current() {
      return root.dataset.theme === 'dark' ? 'dark' : 'light';
    },
    set(theme) {
      const nextTheme = normalizeTheme(theme) ?? getSystemTheme();
      storedTheme = nextTheme;
      writeStoredTheme(nextTheme);
      return applyTheme(nextTheme);
    },
    destroy() {
      button?.removeEventListener('click', handleToggle);
      media?.removeEventListener?.('change', handleSystemChange);
    },
  };
}
