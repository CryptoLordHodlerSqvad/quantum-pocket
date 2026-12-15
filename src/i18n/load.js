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
    SUPPORTED.map(async (lang) => {
      const [ui, terms] = await Promise.all([
        loadJson(new URL(`../../i18n/ui.${lang}.json`, import.meta.url), fetchFn),
        loadJson(new URL(`../../i18n/terms.${lang}.json`, import.meta.url), fetchFn),
      ]);
      return { ...ui, ...terms };
    }),
  );
  return { it, en };
}
