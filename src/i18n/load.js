import { SUPPORTED } from './lang.js';

export async function loadJson(url, fetchFn = fetch) {
  const response = await fetchFn(url);
  if (!response.ok) throw new Error(`cannot load ${url}: ${response.status}`);
  return response.json();
}

export function loadOrbitalNames(fetchFn = fetch) {
  return loadJson(new URL('../../data/physics/orbital-names.json', import.meta.url), fetchFn);
}

export async function loadDictionaries(fetchFn = fetch) {
  const [it, en] = await Promise.all(
    SUPPORTED.map((lang) =>
      loadJson(new URL(`../../i18n/ui.${lang}.json`, import.meta.url), fetchFn),
    ),
  );
  return { it, en };
}
