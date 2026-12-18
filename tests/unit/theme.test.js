import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createThemeToggle, THEME_STORAGE_KEY, THEME_COLORS } from '../../src/ui/theme.js';

function setupDom() {
  document.documentElement.removeAttribute('data-theme');
  document.head.innerHTML = '<meta name="theme-color" content="#00a862" />';
  document.body.innerHTML =
    '<button type="button" id="theme-toggle" aria-label="Switch to dark mode"></button>';
}

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((key) => values.get(key) ?? null),
    setItem: vi.fn((key, value) => values.set(key, String(value))),
  };
}

function createMedia(initialMatches = false) {
  const listeners = new Set();
  const media = {
    matches: initialMatches,
    addEventListener: vi.fn((event, listener) => {
      if (event === 'change') {
        listeners.add(listener);
      }
    }),
    removeEventListener: vi.fn((event, listener) => {
      if (event === 'change') {
        listeners.delete(listener);
      }
    }),
    emit(matches) {
      media.matches = matches;
      for (const listener of listeners) {
        listener({ matches });
      }
    },
  };
  return media;
}

describe('theme toggle', () => {
  beforeEach(setupDom);

  it('uses light mode when there is no saved choice and the system prefers light', () => {
    const theme = createThemeToggle({
      document,
      storage: createStorage(),
      matchMedia: () => createMedia(false),
    });

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.querySelector('#theme-toggle').getAttribute('aria-label')).toBe(
      'Switch to dark mode',
    );
    expect(document.querySelector('meta[name="theme-color"]').content).toBe(THEME_COLORS.light);
    theme.destroy();
  });

  it('uses dark mode when the system prefers dark', () => {
    const theme = createThemeToggle({
      document,
      storage: createStorage(),
      matchMedia: () => createMedia(true),
    });

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.querySelector('#theme-toggle').getAttribute('aria-label')).toBe(
      'Switch to light mode',
    );
    expect(document.querySelector('meta[name="theme-color"]').content).toBe(THEME_COLORS.dark);
    theme.destroy();
  });

  it('uses the saved choice before the system preference', () => {
    const theme = createThemeToggle({
      document,
      storage: createStorage({ [THEME_STORAGE_KEY]: 'light' }),
      matchMedia: () => createMedia(true),
    });

    expect(document.documentElement.dataset.theme).toBe('light');
    theme.destroy();
  });

  it('ignores unknown saved values', () => {
    const theme = createThemeToggle({
      document,
      storage: createStorage({ [THEME_STORAGE_KEY]: 'purple' }),
      matchMedia: () => createMedia(false),
    });

    expect(document.documentElement.dataset.theme).toBe('light');
    theme.destroy();
  });

  it('toggles the theme, updates the label, and saves the choice', () => {
    const storage = createStorage();
    const theme = createThemeToggle({
      document,
      storage,
      matchMedia: () => createMedia(false),
    });
    const button = document.querySelector('#theme-toggle');

    button.click();

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(theme.current).toBe('dark');
    expect(storage.setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, 'dark');
    expect(button.getAttribute('aria-label')).toBe('Switch to light mode');
    expect(document.querySelector('meta[name="theme-color"]').content).toBe(THEME_COLORS.dark);

    button.click();

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(storage.setItem).toHaveBeenLastCalledWith(THEME_STORAGE_KEY, 'light');
    theme.destroy();
  });

  it('follows system changes until the user picks a theme', () => {
    const media = createMedia(false);
    const theme = createThemeToggle({
      document,
      storage: createStorage(),
      matchMedia: () => media,
    });

    media.emit(true);
    expect(document.documentElement.dataset.theme).toBe('dark');

    document.querySelector('#theme-toggle').click();
    expect(document.documentElement.dataset.theme).toBe('light');

    media.emit(true);
    expect(document.documentElement.dataset.theme).toBe('light');
    theme.destroy();
  });

  it('stops listening for system changes after destroy', () => {
    const media = createMedia(false);
    const theme = createThemeToggle({
      document,
      storage: createStorage(),
      matchMedia: () => media,
    });

    theme.destroy();
    media.emit(true);

    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('still works when storage throws', () => {
    const storage = {
      getItem: vi.fn(() => {
        throw new Error('Storage blocked');
      }),
      setItem: vi.fn(() => {
        throw new Error('Storage blocked');
      }),
    };
    const theme = createThemeToggle({
      document,
      storage,
      matchMedia: () => createMedia(false),
    });

    expect(() => document.querySelector('#theme-toggle').click()).not.toThrow();
    expect(document.documentElement.dataset.theme).toBe('dark');
    theme.destroy();
  });

  it('sets an explicit theme and saves it', () => {
    const storage = createStorage();
    const theme = createThemeToggle({
      document,
      storage,
      matchMedia: () => createMedia(false),
    });

    expect(theme.set('dark')).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(storage.setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, 'dark');
    theme.destroy();
  });
});
