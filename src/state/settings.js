import { DEPTHS } from '../i18n/t.js';

export const SETTINGS_KEY = 'quantum-pocket.settings';
export const SETTINGS_VERSION = 1;
export const DEFAULT_SETTINGS = Object.freeze({ version: SETTINGS_VERSION, depth: null });

function parseSettings(raw) {
  const parsed = JSON.parse(raw);
  const valid =
    parsed !== null &&
    typeof parsed === 'object' &&
    parsed.version === SETTINGS_VERSION &&
    DEPTHS.includes(parsed.depth);
  return valid ? { version: SETTINGS_VERSION, depth: parsed.depth } : { ...DEFAULT_SETTINGS };
}

export function loadSettings(storage) {
  try {
    const raw = storage?.getItem(SETTINGS_KEY);
    return raw == null ? { ...DEFAULT_SETTINGS } : parseSettings(raw);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(storage, settings) {
  try {
    const data = JSON.stringify({ version: SETTINGS_VERSION, depth: settings.depth });
    storage.setItem(SETTINGS_KEY, data);
    return true;
  } catch {
    return false;
  }
}
