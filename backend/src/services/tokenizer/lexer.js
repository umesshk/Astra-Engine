import { JS_KEYWORDS } from './keywords.js';

/**
 * @typedef {{ type: string, value: string, start: number, end: number }} Token
 */

const OP_CHARS = new Set('+-*/%=<>!&|^~?:;,.()[]{}');

function isIdentStart(c) {
  return /[a-zA-Z_$]/.test(c);
}

function isIdentPart(c) {
  return /[a-zA-Z0-9_$]/.test(c);
}

function isDigit(c) {
  return /[0-9]/.test(c);
}

/**
 * Lexical analysis: tokenize preprocessed JS-like source.
 * @param {string} source
 * @returns {{ tokens: Token[], normalizedStream: string[], idMap: Map<string, string> }}
 */
export function tokenize(source) {
  const tokens = [];
  const idMap = new Map();
  let idCounter = 0;

  function mapIdentifier(name) {
    if (JS_KEYWORDS.has(name)) return name;
    if (!idMap.has(name)) {
      idCounter += 1;
      idMap.set(name, `var${idCounter}`);
    }
    return idMap.get(name);
  }

  let i = 0;
  const n = source.length;

  while (i < n) {
    const start = i;
    const c = source[i];

    if (c === ' ' || c === '\n' || c === '\t') {
      i++;
      continue;
    }

    if (i + 1 < n && c === '/' && source[i + 1] === '/') {
      i += 2;
      while (i < n && source[i] !== '\n') i++;
      continue;
    }

    if (i + 1 < n && c === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < n - 1 && !(source[i] === '*' && source[i + 1] === '/')) i++;
      i = Math.min(i + 2, n);
      continue;
    }

    if (c === "'" || c === '"' || c === '`') {
      const quote = c;
      i++;
      let raw = quote;
      while (i < n) {
        const ch = source[i];
        raw += ch;
        if (ch === '\\' && i + 1 < n) {
          raw += source[++i];
          i++;
          continue;
        }
        if (ch === quote) {
          i++;
          break;
        }
        if (quote === '`' && ch === '$' && source[i + 1] === '{') {
          raw += '{';
          i += 2;
          let depth = 1;
          while (i < n && depth > 0) {
            const t = source[i];
            raw += t;
            if (t === '{') depth++;
            else if (t === '}') depth--;
            i++;
          }
          continue;
        }
        i++;
      }
      tokens.push({ type: 'STRING', value: raw, start, end: i });
      continue;
    }

    if (isDigit(c) || (c === '.' && i + 1 < n && isDigit(source[i + 1]))) {
      while (i < n && (isDigit(source[i]) || source[i] === '.' || source[i] === 'e' || source[i] === 'E' || source[i] === 'x' || source[i] === 'X' || source[i] === 'n')) {
        i++;
      }
      tokens.push({ type: 'NUMBER', value: source.slice(start, i), start, end: i });
      continue;
    }

    if (isIdentStart(c)) {
      while (i < n && isIdentPart(source[i])) i++;
      const word = source.slice(start, i);
      const isKw = JS_KEYWORDS.has(word);
      const type = isKw ? 'KEYWORD' : 'IDENTIFIER';
      const display = isKw ? word : mapIdentifier(word);
      tokens.push({ type, value: word, display, start, end: i });
      continue;
    }

    if (i + 1 < n) {
      const two = c + source[i + 1];
      if (
        ['==', '!=', '<=', '>=', '&&', '||', '??', '=>', '++', '--', '+=', '-=', '*=', '/=', '%=', '**'].includes(two) ||
        (two === '<<' || two === '>>') ||
        (two === '>>>' && i + 2 < n && source[i + 2] === '>')
      ) {
        if (two === '>>>' && i + 2 < n && source[i + 2] === '>') {
          i += 3;
          tokens.push({ type: 'OPERATOR', value: '>>>', start, end: i });
        } else {
          i += 2;
          tokens.push({ type: 'OPERATOR', value: two, start, end: i });
        }
        continue;
      }
    }

    if (OP_CHARS.has(c)) {
      i++;
      tokens.push({ type: c === ';' || c === ',' || c === '.' ? 'PUNCT' : 'OPERATOR', value: c, start, end: i });
      continue;
    }

    i++;
  }

  const normalizedStream = tokens.map((t) => {
    if (t.type === 'IDENTIFIER') return t.display;
    if (t.type === 'KEYWORD') return t.value;
    if (t.type === 'NUMBER') return 'NUM';
    if (t.type === 'STRING') return 'STR';
    return t.value;
  });

  return { tokens, normalizedStream, idMap };
}
