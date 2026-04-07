import * as esprima from 'esprima';

/**
 * @param {string} source
 * @returns {{ ast: object | null, error: string | null }}
 */
export function parseAst(source) {
  try {
    const ast = esprima.parseScript(source, {
      tolerant: true,
      loc: false,
      range: false,
    });
    return { ast, error: null };
  } catch (e) {
    return { ast: null, error: e.message || String(e) };
  }
}
