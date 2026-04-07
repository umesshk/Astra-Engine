import { stripComments } from './stripComments.js';
import { normalizeWhitespace } from './normalizeWhitespace.js';

/**
 * @param {string} source
 * @returns {{ normalized: string, originalLength: number }}
 */
export function preprocess(source) {
  const withoutComments = stripComments(source);
  const normalized = normalizeWhitespace(withoutComments);
  return {
    normalized,
    originalLength: source.length,
  };
}
