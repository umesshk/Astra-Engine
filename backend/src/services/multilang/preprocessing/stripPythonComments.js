/**
 * Strip Python comments starting with `#` until end-of-line.
 * String literals are preserved (best-effort; handles ', ", and triple quotes).
 */
export function stripPythonComments(source) {
  let out = '';
  let i = 0;
  const n = source.length;

  let inString = null; // { quote: "'" | '"' , triple: boolean }

  function startsTriple(i0) {
    const q = source[i0];
    return (q === "'" || q === '"') && source[i0 + 1] === q && source[i0 + 2] === q;
  }

  while (i < n) {
    const c = source[i];

    if (!inString) {
      if (c === '#' ) {
        // comment until newline
        while (i < n && source[i] !== '\n') i++;
        continue;
      }

      if (c === "'" || c === '"') {
        const triple = startsTriple(i);
        inString = { quote: c, triple };
        out += c;
        i++;
        if (triple) {
          out += c;
          out += c;
          i += 2;
        }
        continue;
      }

      out += c;
      i++;
      continue;
    }

    // in string
    out += c;
    if (c === '\\') {
      // preserve escaped char
      if (i + 1 < n) {
        out += source[i + 1];
        i += 2;
      } else {
        i++;
      }
      continue;
    }

    if (!inString.triple) {
      if (c === inString.quote) {
        inString = null;
      }
      i++;
      continue;
    }

    // triple-quoted string
    if (c === inString.quote && source[i + 1] === c && source[i + 2] === c) {
      out += c;
      out += c;
      i += 3;
      inString = null;
      continue;
    }

    i++;
  }

  return out;
}

