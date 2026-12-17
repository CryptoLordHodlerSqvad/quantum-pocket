export const ONBOARDING_KEY = 'quantum-pocket.onboarding';
export const ONBOARDING = Object.freeze(['guide', 'done']);

export function loadOnboarding(storage) {
  if (storage == null) return 'done';
  try {
    const value = storage.getItem(ONBOARDING_KEY);
    return ONBOARDING.includes(value) ? value : null;
  } catch {
    return 'done';
  }
}

export function saveOnboarding(storage, value) {
  if (value !== null && !ONBOARDING.includes(value)) throw new RangeError(`unknown onboarding state: ${value}`);
  try {
    if (value === null) storage.removeItem(ONBOARDING_KEY);
    else storage.setItem(ONBOARDING_KEY, value);
  } catch {
    return;
  }
}
