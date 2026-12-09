export const SUPPORTED = ['it', 'en'];

export function pickLanguage(languages, supported = SUPPORTED, fallback = 'en') {
  for (const entry of languages) {
    const primary = entry.split('-')[0].toLowerCase();
    if (supported.includes(primary)) return primary;
  }
  return fallback;
}

export function applyLang(doc, lang) {
  doc.documentElement.lang = lang;
}
