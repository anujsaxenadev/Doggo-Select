import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { HttpError } from '../../src/lib/http.js';

const indexHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');

function loadPage() {
  const body = indexHtml.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? '';
  document.body.innerHTML = body.replace(/<script[\s\S]*?<\/script>/gi, '');
}

function createBreedMocks() {
  const dogApi = {
    getBreeds: vi.fn().mockResolvedValue([
      { value: 'beagle', label: 'Beagle' },
      { value: 'hound/afghan', label: 'Hound — Afghan' },
    ]),
    getRandomImage: vi.fn(async (breed) => `https://images.test/${breed.replace('/', '-')}-1.jpg`),
    getRandomImages: vi.fn(async (breed) =>
      [2, 3, 4].map((number) => `https://images.test/${breed.replace('/', '-')}-${number}.jpg`),
    ),
  };

  const commentApi = {
    postComment: vi.fn().mockResolvedValue({ id: 1 }),
  };

  return { dogApi, commentApi };
}

async function waitForImageSource(expected) {
  await vi.waitFor(() => {
    expect(document.querySelector('#dog-card .card__image')?.getAttribute('src')).toBe(expected);
  });
}

describe('Doggo Select app integration', () => {
  let app;
  let mocks;

  beforeEach(() => {
    loadPage();
    document.body.className = '';
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    mocks = createBreedMocks();
  });

  afterEach(() => {
    app?.destroy();
    app = null;
    document.body.innerHTML = '';
    document.body.className = '';
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('loads breeds and renders the featured photo and gallery', async () => {
    app = createApp({ root: document, ...mocks });
    await app.ready;

    const select = document.querySelector('#breeds');
    const options = Array.from(select.options).map((option) => option.textContent);

    expect(options).toEqual(['Beagle', 'Hound — Afghan']);
    expect(select.disabled).toBe(false);
    expect(select.value).toBe('beagle');
    expect(mocks.dogApi.getBreeds).toHaveBeenCalledOnce();
    expect(mocks.dogApi.getRandomImage).toHaveBeenCalledWith(
      'beagle',
      expect.objectContaining({ signal: expect.anything() }),
    );
    expect(mocks.dogApi.getRandomImages).toHaveBeenCalledWith(
      'beagle',
      8,
      expect.objectContaining({ signal: expect.anything() }),
    );

    const image = document.querySelector('#dog-card .card__image');
    expect(image.src).toBe('https://images.test/beagle-1.jpg');
    expect(image.alt).toBe('Random photo of a Beagle');

    const galleryButtons = document.querySelectorAll('#gallery .gallery__item');
    expect(galleryButtons).toHaveLength(3);
    expect(galleryButtons[0].getAttribute('aria-label')).toContain('View photo 1');
    expect(galleryButtons[0].querySelector('img').src).toBe('https://images.test/beagle-2.jpg');
    expect(document.querySelector('#gallery').getAttribute('aria-busy')).toBe('false');
  });

  it('loads photos for a different breed when the select changes', async () => {
    app = createApp({ root: document, ...mocks });
    await app.ready;

    const select = document.querySelector('#breeds');
    select.value = 'hound/afghan';
    select.dispatchEvent(new Event('change'));

    await waitForImageSource('https://images.test/hound-afghan-1.jpg');

    expect(document.querySelector('#dog-card .card__image').alt).toBe(
      'Random photo of a Hound — Afghan',
    );
    expect(document.querySelector('#gallery .gallery__item img').src).toBe(
      'https://images.test/hound-afghan-2.jpg',
    );
  });

  it('refreshes the current breed when the featured card is clicked', async () => {
    app = createApp({ root: document, ...mocks });
    await app.ready;

    const card = document.querySelector('#dog-card');
    card.click();

    await vi.waitFor(() => {
      expect(mocks.dogApi.getRandomImage).toHaveBeenCalledTimes(2);
    });
    await waitForImageSource('https://images.test/beagle-1.jpg');
  });

  it('opens the lightbox from the gallery and moves between photos', async () => {
    app = createApp({ root: document, ...mocks });
    await app.ready;

    const galleryButtons = document.querySelectorAll('#gallery .gallery__item');
    galleryButtons[1].click();

    const dialog = document.querySelector('#lightbox');
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(document.querySelector('[data-lightbox-image]').src).toBe(
      'https://images.test/beagle-3.jpg',
    );
    expect(document.querySelector('[data-lightbox-counter]').textContent).toBe('2 / 3');

    document.querySelector('[data-lightbox-next]').click();
    expect(document.querySelector('[data-lightbox-image]').src).toBe(
      'https://images.test/beagle-4.jpg',
    );

    document.querySelector('[data-lightbox-close]').click();
    expect(dialog.hasAttribute('open')).toBe(false);
  });

  it('posts a comment and shows a success message', async () => {
    app = createApp({ root: document, ...mocks });
    await app.ready;

    document.querySelector('#name').value = '  Ada  ';
    document.querySelector('#comment').value = '  Nice dog!  ';
    document
      .querySelector('#comment-form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await vi.waitFor(() => {
      expect(mocks.commentApi.postComment).toHaveBeenCalledWith({
        name: 'Ada',
        comment: 'Nice dog!',
      });
    });

    await vi.waitFor(() => {
      const message = document.querySelector('#message');
      expect(message.hidden).toBe(false);
      expect(message.textContent).toContain('Thanks for your comment!');
      expect(message.classList.contains('message--success')).toBe(true);
    });

    expect(document.querySelector('#name').value).toBe('');
    expect(document.querySelector('#comment').value).toBe('');
    expect(document.querySelector('#submit').disabled).toBe(false);
  });

  it('shows an error message when posting a comment fails', async () => {
    mocks.commentApi.postComment.mockRejectedValue(
      new HttpError('Request failed', { code: 'NETWORK' }),
    );
    app = createApp({ root: document, ...mocks });
    await app.ready;

    document.querySelector('#name').value = 'Ada';
    document.querySelector('#comment').value = 'Hello';
    document
      .querySelector('#comment-form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await vi.waitFor(() => {
      const message = document.querySelector('#message');
      expect(message.hidden).toBe(false);
      expect(message.textContent).toContain('Network error');
      expect(message.classList.contains('message--error')).toBe(true);
    });

    expect(document.querySelector('#name').value).toBe('Ada');
    expect(document.querySelector('#comment').value).toBe('Hello');
  });

  it('does not post a whitespace-only comment', async () => {
    app = createApp({ root: document, ...mocks });
    await app.ready;

    document.querySelector('#name').value = '   ';
    document.querySelector('#comment').value = 'Hello';
    document
      .querySelector('#comment-form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await Promise.resolve();
    expect(mocks.commentApi.postComment).not.toHaveBeenCalled();
    expect(document.querySelector('#name').validationMessage).toContain('Please enter your name.');
  });

  it('shows an error state when the breed list cannot be loaded', async () => {
    mocks.dogApi.getBreeds.mockRejectedValue(new HttpError('Offline', { code: 'NETWORK' }));
    app = createApp({ root: document, ...mocks });
    await app.ready;

    const select = document.querySelector('#breeds');
    expect(select.disabled).toBe(true);
    expect(select.textContent).toContain('Could not load breeds');
    expect(document.querySelector('#dog-card').textContent).toContain('Could not load dog breeds');
    expect(document.querySelector('#gallery').textContent).toContain('Could not load photos');
    expect(document.querySelector('#message').textContent).toContain('Network error');
  });

  it('shows partial results when only the featured photo fails', async () => {
    mocks.dogApi.getRandomImage.mockRejectedValue(
      new HttpError('Failed', { code: 'HTTP_STATUS', status: 500 }),
    );
    app = createApp({ root: document, ...mocks });
    await app.ready;

    expect(document.querySelector('#dog-card').textContent).toContain('Could not load a photo');
    expect(document.querySelector('#gallery .gallery__item')).not.toBeNull();
  });

  it('toggles between light and dark mode and remembers the choice', async () => {
    app = createApp({ root: document, ...mocks });
    await app.ready;

    const toggle = document.querySelector('#theme-toggle');
    const initialTheme = document.documentElement.dataset.theme;
    expect(['light', 'dark']).toContain(initialTheme);
    expect(toggle.getAttribute('aria-label')).toMatch(/^Switch to (light|dark) mode$/);

    toggle.click();
    const nextTheme = initialTheme === 'dark' ? 'light' : 'dark';
    expect(document.documentElement.dataset.theme).toBe(nextTheme);
    expect(localStorage.getItem('doggo-select-theme')).toBe(nextTheme);
    expect(toggle.getAttribute('aria-label')).toBe(
      nextTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
    );

    app.destroy();
    app = createApp({ root: document, ...mocks });
    await app.ready;

    expect(document.documentElement.dataset.theme).toBe(nextTheme);
  });

  it('ignores stale responses when the breed changes quickly', async () => {
    let resolveBeagleImage;
    let resolveBeagleGallery;

    mocks.dogApi.getRandomImage.mockImplementation((breed) => {
      if (breed === 'beagle') {
        return new Promise((resolve) => {
          resolveBeagleImage = resolve;
        });
      }
      return Promise.resolve('https://images.test/hound-afghan-1.jpg');
    });
    mocks.dogApi.getRandomImages.mockImplementation((breed) => {
      if (breed === 'beagle') {
        return new Promise((resolve) => {
          resolveBeagleGallery = resolve;
        });
      }
      return Promise.resolve(['https://images.test/hound-afghan-2.jpg']);
    });

    app = createApp({ root: document, ...mocks });

    await vi.waitFor(() => {
      expect(document.querySelectorAll('#breeds option')).toHaveLength(2);
      expect(typeof resolveBeagleImage).toBe('function');
    });

    const select = document.querySelector('#breeds');
    select.value = 'hound/afghan';
    select.dispatchEvent(new Event('change'));

    await waitForImageSource('https://images.test/hound-afghan-1.jpg');

    resolveBeagleImage('https://images.test/beagle-1.jpg');
    resolveBeagleGallery(['https://images.test/beagle-2.jpg']);
    await app.ready;

    expect(document.querySelector('#dog-card .card__image').src).toBe(
      'https://images.test/hound-afghan-1.jpg',
    );
    expect(document.querySelector('#gallery .gallery__item img').src).toBe(
      'https://images.test/hound-afghan-2.jpg',
    );
  });
});
