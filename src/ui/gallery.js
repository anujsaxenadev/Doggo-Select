function createStatus(text) {
  const paragraph = document.createElement('p');
  paragraph.className = 'gallery__status';
  paragraph.textContent = text;
  return paragraph;
}

export function createGallery(container, { onImageSelect }) {
  let items = [];

  function setBusy(isBusy) {
    container.setAttribute('aria-busy', String(isBusy));
  }

  function setLoading() {
    items = [];
    setBusy(true);
    container.replaceChildren(createStatus('Loading more photos…'));
  }

  function showMessage(text) {
    items = [];
    setBusy(false);
    container.replaceChildren(createStatus(text));
  }

  function render(imageUrls, breedLabel) {
    items = imageUrls.map((src, index) => ({
      src,
      alt: `Photo ${index + 1} of a ${breedLabel}`,
      title: breedLabel,
    }));

    if (items.length === 0) {
      showMessage('No more photos are available for this breed.');
      return;
    }

    const buttons = items.map((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'gallery__item';
      button.setAttribute('aria-label', `View photo ${index + 1} of a ${breedLabel} in full size`);

      const image = document.createElement('img');
      image.src = item.src;
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';

      image.addEventListener('error', () => {
        button.disabled = true;
        button.classList.add('gallery__item--error');
        button.setAttribute('aria-label', `Photo ${index + 1} could not be loaded`);
      });

      button.append(image);
      button.addEventListener('click', () => {
        onImageSelect({ items: [...items], index });
      });

      return button;
    });

    container.replaceChildren(...buttons);
    setBusy(false);
  }

  return {
    setLoading,
    render,
    showError(message = 'Could not load more photos. Click the main photo to try again.') {
      showMessage(message);
    },
    destroy() {
      container.replaceChildren();
      items = [];
    },
  };
}
