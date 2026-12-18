export function getUserFacingMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) {
    return fallback;
  }

  switch (error.code) {
    case 'TIMEOUT':
      return 'The request timed out. Please try again.';
    case 'ABORTED':
      return 'The request was cancelled.';
    case 'NETWORK':
      return 'Network error. Check your connection and try again.';
    case 'HTTP_STATUS':
      return `The service returned an error (${error.status}). Please try again.`;
    case 'INVALID_JSON':
      return 'The service returned an unreadable response. Please try again.';
    default:
      return error.message || fallback;
  }
}
