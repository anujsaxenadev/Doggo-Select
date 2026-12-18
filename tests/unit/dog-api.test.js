import { describe, expect, it, vi } from 'vitest';
import {
  buildBreedPath,
  createDogApi,
  flattenBreeds,
  formatBreedLabel,
} from '../../src/api/dog-api.js';

describe('breed helpers', () => {
  it('formats labels in title case', () => {
    expect(formatBreedLabel('beagle')).toBe('Beagle');
    expect(formatBreedLabel('hound', 'afghan')).toBe('Hound — Afghan');
    expect(formatBreedLabel('', '')).toBe('');
  });

  it('flattens breeds and sub-breeds into sorted options', () => {
    const result = flattenBreeds({
      hound: ['afghan', 'basset'],
      beagle: [],
    });

    expect(result).toEqual([
      { value: 'beagle', label: 'Beagle' },
      { value: 'hound', label: 'Hound' },
      { value: 'hound/afghan', label: 'Hound — Afghan', breed: 'hound', subBreed: 'afghan' },
      { value: 'hound/basset', label: 'Hound — Basset', breed: 'hound', subBreed: 'basset' },
    ]);
  });

  it('returns an empty list for invalid input', () => {
    expect(flattenBreeds(null)).toEqual([]);
    expect(flattenBreeds([])).toEqual([]);
    expect(flattenBreeds('beagle')).toEqual([]);
  });

  it('builds an encoded breed path', () => {
    expect(buildBreedPath('beagle')).toBe('beagle');
    expect(buildBreedPath('hound/afghan')).toBe('hound/afghan');
  });

  it('rejects invalid breed keys', () => {
    expect(() => buildBreedPath('')).toThrow('A breed key is required.');
    expect(() => buildBreedPath('../secret')).toThrow('The breed key is not valid.');
    expect(() => buildBreedPath('a/b/c')).toThrow('The breed key is not valid.');
    expect(() => buildBreedPath('hound afghan')).toThrow('The breed key is not valid.');
  });
});

describe('createDogApi', () => {
  function createRequest() {
    return vi.fn();
  }

  it('loads and flattens the breed list', async () => {
    const request = createRequest().mockResolvedValue({
      status: 'success',
      message: { beagle: [], hound: ['afghan'] },
    });
    const dogApi = createDogApi({ request });

    const breeds = await dogApi.getBreeds();

    expect(request).toHaveBeenCalledWith(
      'https://dog.ceo/api/breeds/list/all',
      expect.objectContaining({ timeoutMs: 10000 }),
    );
    expect(breeds.map((breed) => breed.value)).toEqual(['beagle', 'hound', 'hound/afghan']);
  });

  it('throws when the Dog API reports a failure', async () => {
    const request = createRequest().mockResolvedValue({
      status: 'error',
      message: 'Breed not found',
    });
    const dogApi = createDogApi({ request });

    await expect(dogApi.getRandomImage('beagle')).rejects.toThrow('Breed not found');
  });

  it('fetches one random image', async () => {
    const request = createRequest().mockResolvedValue({
      status: 'success',
      message: 'https://images.dog.ceo/beagle.jpg',
    });
    const dogApi = createDogApi({ request });

    await expect(dogApi.getRandomImage('hound/afghan')).resolves.toBe(
      'https://images.dog.ceo/beagle.jpg',
    );
    expect(request).toHaveBeenCalledWith(
      'https://dog.ceo/api/breed/hound/afghan/images/random',
      expect.any(Object),
    );
  });

  it('rejects invalid image URLs', async () => {
    const request = createRequest().mockResolvedValue({
      status: 'success',
      message: 'javascript:alert(1)',
    });
    const dogApi = createDogApi({ request });

    await expect(dogApi.getRandomImage('beagle')).rejects.toThrow('invalid image URL');
  });

  it('clamps the gallery image count', async () => {
    const request = createRequest().mockResolvedValue({
      status: 'success',
      message: ['https://images.dog.ceo/one.jpg'],
    });
    const dogApi = createDogApi({ request });

    await dogApi.getRandomImages('beagle', 500);

    expect(request).toHaveBeenCalledWith(
      'https://dog.ceo/api/breed/beagle/images/random/50',
      expect.any(Object),
    );
  });

  it('throws when the gallery response is not a list', async () => {
    const request = createRequest().mockResolvedValue({
      status: 'success',
      message: 'https://images.dog.ceo/one.jpg',
    });
    const dogApi = createDogApi({ request });

    await expect(dogApi.getRandomImages('beagle')).rejects.toThrow('unexpected image list');
  });
});
