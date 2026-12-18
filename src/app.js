import { createCommentApi } from './api/comment-api.js';
import { createDogApi } from './api/dog-api.js';
import { CONFIG } from './config.js';
import { getUserFacingMessage } from './lib/errors.js';
import { createBreedSelect } from './ui/breed-select.js';
import { createCommentForm } from './ui/comment-form.js';
import { createDogCard } from './ui/dog-card.js';
import { createGallery } from './ui/gallery.js';
import { createLightbox } from './ui/lightbox.js';
import { createMessage } from './ui/message.js';
import { createThemeToggle } from './ui/theme.js';

function isAbortError(error) {
  return error?.code === 'ABORTED';
}

export function createApp({
  root = globalThis.document,
  dogApi = createDogApi(),
  commentApi = createCommentApi(),
} = {}) {
  const breedSelectElement = root.querySelector('#breeds');
  const cardElement = root.querySelector('#dog-card');
  const galleryElement = root.querySelector('#gallery');
  const formElement = root.querySelector('#comment-form');
  const messageElement = root.querySelector('#message');
  const lightboxElement = root.querySelector('#lightbox');
  const themeToggleElement = root.querySelector('#theme-toggle');

  if (
    !breedSelectElement ||
    !cardElement ||
    !galleryElement ||
    !formElement ||
    !messageElement ||
    !lightboxElement ||
    !themeToggleElement
  ) {
    throw new Error('The page is missing one or more required elements.');
  }

  const message = createMessage(messageElement);
  const theme = createThemeToggle({ document: root });
  const lightbox = createLightbox(lightboxElement, { document: root });
  const card = createDogCard(cardElement, {
    onRefresh: () => {
      refreshCurrentBreed();
    },
  });
  const gallery = createGallery(galleryElement, {
    onImageSelect: ({ items, index }) => {
      lightbox.open(items, index);
    },
  });

  let requestCounter = 0;
  let activeController = null;
  let currentBreed = null;

  const breedSelect = createBreedSelect(breedSelectElement, {
    onChange: (breed) => {
      loadBreed(breed);
    },
  });

  async function loadBreed(breed) {
    if (!breed) {
      return;
    }

    currentBreed = breed;
    const requestId = ++requestCounter;

    activeController?.abort();
    const controller = new AbortController();
    activeController = controller;

    card.setLoading(breed.label);
    gallery.setLoading();

    const options = { signal: controller.signal };
    const [mainResult, galleryResult] = await Promise.allSettled([
      dogApi.getRandomImage(breed.value, options),
      dogApi.getRandomImages(breed.value, CONFIG.galleryImageCount, options),
    ]);

    if (requestId !== requestCounter) {
      return;
    }

    if (mainResult.status === 'fulfilled') {
      card.render({ imageUrl: mainResult.value, breedLabel: breed.label });
    } else if (!isAbortError(mainResult.reason)) {
      card.showError('Could not load a photo. Click to try again.');
    }

    if (galleryResult.status === 'fulfilled') {
      gallery.render(galleryResult.value, breed.label);
    } else if (!isAbortError(galleryResult.reason)) {
      gallery.showError();
    }
  }

  function refreshCurrentBreed() {
    if (currentBreed) {
      loadBreed(currentBreed).catch(() => {});
    }
  }

  async function loadBreeds() {
    breedSelect.setLoading();
    card.setLoading();
    gallery.setLoading();

    try {
      const breeds = await dogApi.getBreeds();

      if (!breeds.length) {
        throw new Error('No dog breeds were returned.');
      }

      breedSelect.setBreeds(breeds);
      breedSelectElement.value = breeds[0].value;
      await loadBreed(breeds[0]);
    } catch (error) {
      breedSelect.showError();
      card.showError('Could not load dog breeds. Reload the page to try again.');
      gallery.showError('Could not load photos.');
      message.show(
        'error',
        getUserFacingMessage(error, 'Could not load dog breeds. Please reload the page.'),
      );
    }
  }

  const commentForm = createCommentForm(formElement, {
    async onSubmit(payload) {
      await commentApi.postComment(payload);
      message.show('success', 'Thanks for your comment!');
    },
    onError(error) {
      message.show(
        'error',
        getUserFacingMessage(error, 'Your comment could not be posted. Please try again later.'),
      );
    },
  });

  const ready = loadBreeds();

  return {
    ready,
    refresh: refreshCurrentBreed,
    destroy() {
      activeController?.abort();
      breedSelect.destroy();
      card.destroy();
      gallery.destroy();
      commentForm.destroy();
      lightbox.destroy();
      message.destroy();
      theme.destroy();
    },
  };
}
