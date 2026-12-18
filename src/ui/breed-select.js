function createOption(value, label) {
  const option = document.createElement('option');
  option.value = value;
  option.textContent = label;
  return option;
}

export function createBreedSelect(selectElement, { onChange }) {
  let breeds = [];

  function setLoading() {
    breeds = [];
    selectElement.replaceChildren(createOption('', 'Loading breeds…'));
    selectElement.disabled = true;
  }

  function setBreeds(nextBreeds) {
    breeds = Array.isArray(nextBreeds) ? nextBreeds : [];
    const options = breeds.map((breed) => createOption(breed.value, breed.label));
    selectElement.replaceChildren(...options);
    selectElement.disabled = breeds.length === 0;
  }

  function showError() {
    breeds = [];
    selectElement.replaceChildren(createOption('', 'Could not load breeds'));
    selectElement.disabled = true;
  }

  function getBreed(value) {
    return breeds.find((breed) => breed.value === value) ?? null;
  }

  function getSelectedBreed() {
    return getBreed(selectElement.value);
  }

  const handleChange = () => {
    const breed = getSelectedBreed();

    if (breed) {
      onChange(breed);
    }
  };

  selectElement.addEventListener('change', handleChange);

  return {
    setLoading,
    setBreeds,
    showError,
    getBreed,
    getSelectedBreed,
    destroy() {
      selectElement.removeEventListener('change', handleChange);
    },
  };
}
