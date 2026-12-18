export function createCommentForm(form, { onSubmit, onError }) {
  const nameInput = form.querySelector('#name');
  const commentInput = form.querySelector('#comment');
  const submitButton = form.querySelector('[type="submit"]');
  let submitting = false;

  function clearNameValidity() {
    nameInput.setCustomValidity('');
  }

  function clearCommentValidity() {
    commentInput.setCustomValidity('');
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    const name = nameInput.value.trim();
    const comment = commentInput.value.trim();

    nameInput.setCustomValidity(name ? '' : 'Please enter your name.');
    commentInput.setCustomValidity(comment ? '' : 'Please enter a comment.');

    if (!form.reportValidity()) {
      return;
    }

    submitting = true;
    const originalLabel = submitButton.textContent;
    submitButton.disabled = true;
    submitButton.textContent = 'Posting…';
    form.setAttribute('aria-busy', 'true');

    try {
      await onSubmit({ name, comment });
      form.reset();
    } catch (error) {
      onError(error);
    } finally {
      submitting = false;
      submitButton.disabled = false;
      submitButton.textContent = originalLabel;
      form.removeAttribute('aria-busy');
    }
  }

  form.addEventListener('submit', handleSubmit);
  nameInput.addEventListener('input', clearNameValidity);
  commentInput.addEventListener('input', clearCommentValidity);

  return {
    destroy() {
      form.removeEventListener('submit', handleSubmit);
      nameInput.removeEventListener('input', clearNameValidity);
      commentInput.removeEventListener('input', clearCommentValidity);
    },
  };
}
