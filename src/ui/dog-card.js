function createText(className, text) {
  const span = document.createElement('span');
  span.className = className;
  span.textContent = text;
  return span;
}

export function createDogCard(buttonElement, { onRefresh }) {
  function setBusy(isBusy) {
    buttonElement.disabled = isBusy;
    buttonElement.setAttribute('aria-busy', String(isBusy));
  }

  function setLoading(breedLabel = '') {
    setBusy(true);
    buttonElement.classList.remove('card--error');
    const message = breedLabel ? `Loading another ${breedLabel}…` : 'Loading a dog…';
    buttonElement.replaceChildren(createText('card__placeholder', message));
  }

  function render({ imageUrl, breedLabel }) {
    const image = document.createElement('img');
    image.className = 'card__image';
    image.src = imageUrl;
    image.alt = `Random photo of a ${breedLabel}`;
    image.decoding = 'async';

    image.addEventListener('error', () => {
      showError('The photo could not be loaded. Click to try again.');
    });

    buttonElement.classList.remove('card--error');
    buttonElement.replaceChildren(
      image,
      createText('card__hint', `Click to see another ${breedLabel}`),
    );
    setBusy(false);
  }

  function showError(message) {
    buttonElement.classList.add('card--error');
    buttonElement.replaceChildren(createText('card__error', message));
    setBusy(false);
  }

  const handleClick = () => {
    onRefresh();
  };

  buttonElement.addEventListener('click', handleClick);

  return {
    setLoading,
    render,
    showError,
    destroy() {
      buttonElement.removeEventListener('click', handleClick);
    },
  };
}
