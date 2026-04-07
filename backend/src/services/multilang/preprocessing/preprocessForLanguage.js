import { stripComments } from '../../preprocessing/stripComments.js';
import { normalizeWhitespace } from '../../preprocessing/normalizeWhitespace.js';
import { stripPythonComments } from './stripPythonComments.js';

/**
 * @param {string} source
 * @param {'javascript'|'typescript'|'typescript_tsx'|'python'|'unknown'} lang
 */
export function preprocessForLanguage(source, lang) {
  const src = String(source ?? '');
  let stripped = src;

  if (lang === 'python') {
    stripped = stripPythonComments(src);
  } else if (lang === 'javascript' || lang === 'typescript' || lang === 'typescript_tsx') {
    stripped = stripComments(src);
  }

  return {
    normalized: normalizeWhitespace(stripped),
  };
}

