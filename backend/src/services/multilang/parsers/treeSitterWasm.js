import { Parser, Language } from 'web-tree-sitter';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

let initPromise = null;
const languageCache = new Map();

async function ensureInitialized() {
  if (!initPromise) {
    initPromise = Parser.init();
  }
  return initPromise;
}

function wasmPathFor(lang) {
  if (lang === 'javascript') return require.resolve('tree-sitter-wasms/out/tree-sitter-javascript.wasm');
  if (lang === 'typescript') return require.resolve('tree-sitter-wasms/out/tree-sitter-typescript.wasm');
  if (lang === 'typescript_tsx') return require.resolve('tree-sitter-wasms/out/tree-sitter-tsx.wasm');
  if (lang === 'python') return require.resolve('tree-sitter-wasms/out/tree-sitter-python.wasm');
  return null;
}

async function getLanguage(lang) {
  const normalized = String(lang || '');
  if (languageCache.has(normalized)) return languageCache.get(normalized);
  const wp = wasmPathFor(normalized);
  if (!wp) return null;
  const language = await Language.load(wp);
  languageCache.set(normalized, language);
  return language;
}

export async function parseWithTreeSitterWasm(source, lang) {
  await ensureInitialized();
  const language = await getLanguage(lang);
  if (!language) {
    return { tree: null, error: `No wasm grammar for language: ${lang}` };
  }

  const parser = new Parser();
  parser.setLanguage(language);
  try {
    const tree = parser.parse(String(source ?? ''));
    return { tree, error: null };
  } catch (e) {
    return { tree: null, error: e?.message || String(e) };
  }
}

