/**
 * Remove // and /* *\/ comments from JavaScript-like source.
 * String literals are preserved (comments inside strings are not stripped).
 */
export function stripComments(source) {
  let out = '';
  let i = 0;
  const n = source.length;

  while (i < n) {
    const c = source[i];
    const next = source[i + 1];

    if (c === '/' && next === '/') {
      i += 2;
      while (i < n && source[i] !== '\n') i++;
      continue;
    }

    if (c === '/' && next === '*') {
      i += 2;
      while (i < n - 1) {
        if (source[i] === '*' && source[i + 1] === '/') {
          i += 2;
          break;
        }
        i++;
      }
      continue;
    }

    if (c === "'" || c === '"' || c === '`') {
      const quote = c;
      out += c;
      i++;
      while (i < n) {
        const ch = source[i];
        out += ch;
        if (ch === '\\' && i + 1 < n) {
          out += source[++i];
          i++;
          continue;
        }
        if (ch === quote) {
          i++;
          break;
        }
        if (quote === '`' && ch === '$' && source[i + 1] === '{') {
          i++;
          out += '{';
          i++;
          let depth = 1;
          while (i < n && depth > 0) {
            const t = source[i];
            out += t;
            if (t === '{') depth++;
            else if (t === '}') depth--;
            i++;
          }
          continue;
        }
        i++;
      }
      continue;
    }

    out += c;
    i++;
  }

  return out;
}
