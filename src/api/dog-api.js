import { CONFIG } from '../config.js';
import { requestJson } from '../lib/http.js';

const MAX_GALLERY_COUNT = 50;
const BREED_SEGMENT_PATTERN = /^[a-z0-9-]+$/i;
const IMAGE_URL_PATTERN = /^https?:\/\//i;

export function capitalize(value) {
  if (typeof value !== 'string' || value.length === 0) {
    return '';
  }

  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function formatBreedLabel(breed, subBreed) {
  return subBreed ? `${capitalize(breed)} — ${capitalize(subBreed)}` : capitalize(breed);
}

export function flattenBreeds(breedMap) {
  if (!breedMap || typeof breedMap !== 'object' || Array.isArray(breedMap)) {
    return [];
  }

  const breeds = [];

  for (const [breed, subBreeds] of Object.entries(breedMap)) {
    if (typeof breed !== 'string' || breed.length === 0) {
      continue;
    }

    breeds.push({ value: breed, label: formatBreedLabel(breed) });

    if (Array.isArray(subBreeds)) {
      for (const subBreed of subBreeds) {
        if (typeof subBreed !== 'string' || subBreed.length === 0) {
          continue;
        }

        breeds.push({
          value: `${breed}/${subBreed}`,
          label: formatBreedLabel(breed, subBreed),
          breed,
          subBreed,
        });
      }
    }
  }

  return breeds.sort((first, second) => first.label.localeCompare(second.label));
}

export function buildBreedPath(breedKey) {
  if (typeof breedKey !== 'string' || breedKey.trim().length === 0) {
    throw new Error('A breed key is required.');
  }

  const segments = breedKey.split('/');

  if (segments.length > 2 || segments.some((segment) => !BREED_SEGMENT_PATTERN.test(segment))) {
    throw new Error('The breed key is not valid.');
  }

  return segments.map((segment) => encodeURIComponent(segment)).join('/');
}

function assertImageUrl(imageUrl) {
  if (typeof imageUrl !== 'string' || !IMAGE_URL_PATTERN.test(imageUrl)) {
    throw new Error('Dog API returned an invalid image URL.');
  }

  return imageUrl;
}

export function createDogApi({
  baseUrl = CONFIG.dogApiBaseUrl,
  request = requestJson,
  timeoutMs = CONFIG.requestTimeoutMs,
} = {}) {
  async function fetchMessage(path, options = {}) {
    const data = await request(`${baseUrl}${path}`, { timeoutMs, ...options });

    if (!data || data.status !== 'success') {
      const message =
        typeof data?.message === 'string'
          ? data.message
          : 'Dog API returned an unexpected response.';
      throw new Error(message);
    }

    return data.message;
  }

  return {
    async getBreeds(options = {}) {
      const breedMap = await fetchMessage('/breeds/list/all', options);
      return flattenBreeds(breedMap);
    },

    async getRandomImage(breedKey, options = {}) {
      const imageUrl = await fetchMessage(
        `/breed/${buildBreedPath(breedKey)}/images/random`,
        options,
      );
      return assertImageUrl(imageUrl);
    },

    async getRandomImages(breedKey, count = CONFIG.galleryImageCount, options = {}) {
      const numericCount = Number(count);
      const safeCount = Number.isFinite(numericCount)
        ? Math.min(Math.max(Math.trunc(numericCount), 1), MAX_GALLERY_COUNT)
        : CONFIG.galleryImageCount;

      const images = await fetchMessage(
        `/breed/${buildBreedPath(breedKey)}/images/random/${safeCount}`,
        options,
      );

      if (!Array.isArray(images)) {
        throw new Error('Dog API returned an unexpected image list.');
      }

      return images.map(assertImageUrl);
    },
  };
}
