import { CONFIG } from '../config.js';
import { requestJson } from '../lib/http.js';

export function createCommentApi({
  url = CONFIG.commentApiUrl,
  request = requestJson,
  timeoutMs = CONFIG.requestTimeoutMs,
} = {}) {
  return {
    async postComment({ name, comment }) {
      const trimmedName = String(name ?? '').trim();
      const trimmedComment = String(comment ?? '').trim();

      if (!trimmedName || !trimmedComment) {
        throw new Error('Name and comment are required.');
      }

      return request(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmedName, comment: trimmedComment }),
        timeoutMs,
      });
    },
  };
}
