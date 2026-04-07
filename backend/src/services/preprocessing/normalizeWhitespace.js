/**
 * Collapse whitespace; trim lines; single spaces between tokens where line breaks were.
 */
export function normalizeWhitespace(source) {
  return source
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n/g, '\n')
    .trim();
}
