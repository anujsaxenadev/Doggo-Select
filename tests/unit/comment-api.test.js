import { describe, expect, it, vi } from 'vitest';
import { createCommentApi } from '../../src/api/comment-api.js';

describe('createCommentApi', () => {
  it('posts a trimmed comment payload', async () => {
    const request = vi.fn().mockResolvedValue({ id: 101 });
    const commentApi = createCommentApi({ request });

    const result = await commentApi.postComment({ name: '  Ada  ', comment: '  Nice dog! ' });

    expect(result).toEqual({ id: 101 });
    expect(request).toHaveBeenCalledWith(
      'https://jsonplaceholder.typicode.com/comments',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Ada', comment: 'Nice dog!' }),
      }),
    );
  });

  it('rejects empty values without calling the API', async () => {
    const request = vi.fn();
    const commentApi = createCommentApi({ request });

    await expect(commentApi.postComment({ name: '   ', comment: 'Hi' })).rejects.toThrow(
      'Name and comment are required.',
    );
    await expect(commentApi.postComment({ name: 'Ada', comment: '' })).rejects.toThrow(
      'Name and comment are required.',
    );
    expect(request).not.toHaveBeenCalled();
  });

  it('propagates request errors', async () => {
    const request = vi.fn().mockRejectedValue(new Error('Offline'));
    const commentApi = createCommentApi({ request });

    await expect(commentApi.postComment({ name: 'Ada', comment: 'Hi' })).rejects.toThrow('Offline');
  });
});
