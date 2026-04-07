export function detectLanguageFromFilename(storedName) {
  const lower = String(storedName || '').toLowerCase();
  if (lower.endsWith('.py')) return 'python';

  if (lower.endsWith('.tsx')) return 'typescript_tsx';
  if (lower.endsWith('.ts')) return 'typescript';
  if (lower.endsWith('.js') || lower.endsWith('.mjs') || lower.endsWith('.cjs')) return 'javascript';

  // MVP only: JS/TS/Python
  return 'unknown';
}

export function normalizeLanguage(lang) {
  if (lang === 'typescript_tsx') return 'typescript_tsx';
  return lang;
}

