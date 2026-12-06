'use strict';

(() => {
  const API = 'https://bible.helloao.org/api';
  const cache = new Map();
  const KNOWN_PUBLIC_DOMAIN = new Set(['BSB', 'WEB', 'KJV']);
  const languageOf = (t) => (String(t.language || '') + ' ' + String(t.languageName || '') + ' ' + String(t.languageEnglishName || '')).toLowerCase();
  const supportedLanguage = (t) => /(^|\W)(eng|ind|idn)(\W|$)|english|indonesian/.test(languageOf(t));
  async function get(path) {
    if (cache.has(path)) return cache.get(path);
    const response = await fetch(API + '/' + path, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('Bible service returned HTTP ' + response.status + '.');
    const data = await response.json();
    cache.set(path, data);
    return data;
  }
  const Bible = {
    async translations() {
      const data = await get('available_translations.json');
      return (data.translations || [])
        .filter((t) => t.numberOfBooks === 66 && supportedLanguage(t) && (t.license?.publicDomain === true || KNOWN_PUBLIC_DOMAIN.has(t.id)))
        .sort((a, b) => {
          const ai = /indonesian/i.test(a.languageName || a.languageEnglishName || '') ? 0 : 1;
          const bi = /indonesian/i.test(b.languageName || b.languageEnglishName || '') ? 0 : 1;
          return ai - bi || String(a.name).localeCompare(String(b.name));
        });
    },
    async books(translation) {
      const data = await get(encodeURIComponent(translation) + '/books.json');
      return data.books || [];
    },
    async chapter(translation, book, chapter) {
      return get(encodeURIComponent(translation) + '/' + encodeURIComponent(book) + '/' + Number(chapter) + '.json');
    },
    text(parts) {
      return (parts || []).map((part) => {
        if (typeof part === 'string') return part;
        if (!part || typeof part !== 'object') return '';
        if (typeof part.text === 'string') return part.text;
        if (part.lineBreak) return '\n';
        if (typeof part.heading === 'string') return part.heading;
        return '';
      }).join('').replace(/[ \t]+\n/g, '\n').trim();
    },
  };
  globalThis.Bible = Bible;
  if (typeof module !== 'undefined' && module.exports) module.exports = Bible;
})();
