export function createLightbox(dialog, { document = dialog.ownerDocument } = {}) {
  const imageElement = dialog.querySelector('[data-lightbox-image]');
  const titleElement = dialog.querySelector('[data-lightbox-title]');
  const counterElement = dialog.querySelector('[data-lightbox-counter]');
  const closeButton = dialog.querySelector('[data-lightbox-close]');
  const previousButton = dialog.querySelector('[data-lightbox-prev]');
  const nextButton = dialog.querySelector('[data-lightbox-next]');

  let items = [];
  let index = 0;

  function isOpen() {
    return dialog.hasAttribute('open');
  }

  function render() {
    const item = items[index];

    if (!item) {
      return;
    }

    imageElement.src = item.src;
    imageElement.alt = item.alt;

    if (titleElement) {
      titleElement.textContent = item.title ?? '';
      titleElement.hidden = !item.title;
    }

    if (counterElement) {
      counterElement.textContent = `${index + 1} / ${items.length}`;
    }

    const multiple = items.length > 1;

    if (previousButton) {
      previousButton.hidden = !multiple;
    }

    if (nextButton) {
      nextButton.hidden = !multiple;
    }

    dialog.setAttribute(
      'aria-label',
      item.title ? `Photo viewer for ${item.title}` : 'Photo viewer',
    );
  }

  function handleClosed() {
    document.body.classList.remove('lightbox-open');
    items = [];
    index = 0;
    imageElement.removeAttribute('src');
    imageElement.alt = '';
  }

  function open(nextItems, startIndex = 0) {
    if (!Array.isArray(nextItems) || nextItems.length === 0) {
      return;
    }

    items = nextItems;
    index = Math.min(Math.max(startIndex, 0), items.length - 1);
    render();

    if (typeof dialog.showModal === 'function') {
      if (!isOpen()) {
        dialog.showModal();
      }
    } else {
      dialog.setAttribute('open', '');
    }

    document.body.classList.add('lightbox-open');
    closeButton?.focus();
  }

  function close() {
    if (typeof dialog.close === 'function' && isOpen()) {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
      handleClosed();
    }
  }

  function step(offset) {
    if (items.length === 0) {
      return;
    }

    index = (index + offset + items.length) % items.length;
    render();
  }

  function next() {
    step(1);
  }

  function previous() {
    step(-1);
  }

  function handleKeydown(event) {
    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault();
        next();
        break;
      case 'ArrowLeft':
        event.preventDefault();
        previous();
        break;
      case 'Home':
        if (items.length > 0) {
          event.preventDefault();
          index = 0;
          render();
        }
        break;
      case 'End':
        if (items.length > 0) {
          event.preventDefault();
          index = items.length - 1;
          render();
        }
        break;
      case 'Escape':
        if (typeof dialog.showModal !== 'function') {
          event.preventDefault();
          close();
        }
        break;
      default:
        break;
    }
  }

  function handleDialogClick(event) {
    if (event.target === dialog) {
      close();
    }
  }

  const handleCloseButton = () => close();
  const handlePreviousButton = () => previous();
  const handleNextButton = () => next();
  const handleNativeClose = () => handleClosed();

  dialog.addEventListener('keydown', handleKeydown);
  dialog.addEventListener('click', handleDialogClick);
  dialog.addEventListener('close', handleNativeClose);
  closeButton?.addEventListener('click', handleCloseButton);
  previousButton?.addEventListener('click', handlePreviousButton);
  nextButton?.addEventListener('click', handleNextButton);

  return {
    open,
    close,
    next,
    previous,
    destroy() {
      dialog.removeEventListener('keydown', handleKeydown);
      dialog.removeEventListener('click', handleDialogClick);
      dialog.removeEventListener('close', handleNativeClose);
      closeButton?.removeEventListener('click', handleCloseButton);
      previousButton?.removeEventListener('click', handlePreviousButton);
      nextButton?.removeEventListener('click', handleNextButton);
      handleClosed();
    },
  };
}
