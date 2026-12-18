import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLightbox } from '../../src/ui/lightbox.js';

const ITEMS = [
  { src: 'https://images.test/one.jpg', alt: 'Photo 1', title: 'Beagle' },
  { src: 'https://images.test/two.jpg', alt: 'Photo 2', title: 'Beagle' },
  { src: 'https://images.test/three.jpg', alt: 'Photo 3', title: 'Beagle' },
];

function setupDialog({ native = true } = {}) {
  document.body.innerHTML = `
    <dialog id="lightbox">
      <div class="lightbox__content">
        <button type="button" data-lightbox-close>Close</button>
        <button type="button" data-lightbox-prev>Prev</button>
        <figure>
          <img data-lightbox-image alt="" />
          <figcaption>
            <span data-lightbox-title></span>
            <span data-lightbox-counter></span>
          </figcaption>
        </figure>
        <button type="button" data-lightbox-next>Next</button>
      </div>
    </dialog>
  `;

  const dialog = document.querySelector('#lightbox');

  if (native) {
    dialog.showModal = vi.fn(() => {
      dialog.setAttribute('open', '');
    });
    dialog.close = vi.fn(() => {
      dialog.removeAttribute('open');
      dialog.dispatchEvent(new Event('close'));
    });
  } else {
    dialog.showModal = undefined;
    dialog.close = undefined;
  }

  return dialog;
}

describe('createLightbox', () => {
  beforeEach(() => {
    document.body.className = '';
  });

  afterEach(() => {
    document.body.innerHTML = '';
    document.body.className = '';
  });

  it('opens with the selected image and metadata', () => {
    const dialog = setupDialog();
    const lightbox = createLightbox(dialog, { document });

    lightbox.open(ITEMS, 1);

    const image = dialog.querySelector('[data-lightbox-image]');
    expect(dialog.showModal).toHaveBeenCalledOnce();
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(image.src).toBe('https://images.test/two.jpg');
    expect(image.alt).toBe('Photo 2');
    expect(dialog.querySelector('[data-lightbox-title]').textContent).toBe('Beagle');
    expect(dialog.querySelector('[data-lightbox-counter]').textContent).toBe('2 / 3');
    expect(document.body.classList.contains('lightbox-open')).toBe(true);
    expect(dialog.querySelector('[data-lightbox-prev]').hidden).toBe(false);
    expect(dialog.querySelector('[data-lightbox-next]').hidden).toBe(false);
  });

  it('moves to the next and previous image with wrapping', () => {
    const dialog = setupDialog();
    const lightbox = createLightbox(dialog, { document });
    lightbox.open(ITEMS, 2);

    lightbox.next();
    expect(dialog.querySelector('[data-lightbox-counter]').textContent).toBe('1 / 3');

    lightbox.previous();
    expect(dialog.querySelector('[data-lightbox-counter]').textContent).toBe('3 / 3');
  });

  it('handles keyboard navigation and ignores Escape when native dialog is used', () => {
    const dialog = setupDialog();
    const lightbox = createLightbox(dialog, { document });
    lightbox.open(ITEMS, 0);

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(dialog.querySelector('[data-lightbox-counter]').textContent).toBe('2 / 3');

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(dialog.querySelector('[data-lightbox-counter]').textContent).toBe('1 / 3');

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(dialog.querySelector('[data-lightbox-counter]').textContent).toBe('3 / 3');

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(dialog.querySelector('[data-lightbox-counter]').textContent).toBe('1 / 3');

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(dialog.close).not.toHaveBeenCalled();
  });

  it('closes when the close button, backdrop, or Escape is used in fallback mode', () => {
    const dialog = setupDialog({ native: false });
    const lightbox = createLightbox(dialog, { document });
    lightbox.open(ITEMS, 0);

    expect(dialog.hasAttribute('open')).toBe(true);
    dialog.querySelector('[data-lightbox-close]').click();
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(document.body.classList.contains('lightbox-open')).toBe(false);

    lightbox.open(ITEMS, 0);
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(dialog.hasAttribute('open')).toBe(false);

    lightbox.open(ITEMS, 0);
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dialog.hasAttribute('open')).toBe(false);
  });

  it('hides navigation controls when only one image is present', () => {
    const dialog = setupDialog();
    const lightbox = createLightbox(dialog, { document });

    lightbox.open([ITEMS[0]], 0);

    expect(dialog.querySelector('[data-lightbox-prev]').hidden).toBe(true);
    expect(dialog.querySelector('[data-lightbox-next]').hidden).toBe(true);
    expect(dialog.querySelector('[data-lightbox-counter]').textContent).toBe('1 / 1');
  });

  it('ignores empty image lists and does not close on content clicks', () => {
    const dialog = setupDialog();
    const lightbox = createLightbox(dialog, { document });

    lightbox.open([], 0);
    expect(dialog.showModal).not.toHaveBeenCalled();

    lightbox.open(ITEMS, 0);
    dialog
      .querySelector('[data-lightbox-image]')
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dialog.close).not.toHaveBeenCalled();
  });
});
