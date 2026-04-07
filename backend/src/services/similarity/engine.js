import { comparePairMultiLang } from '../multilang/engine.js';

export function classify(similarityPercent) {
  if (similarityPercent < 50) return 'normal';
  if (similarityPercent < 80) return 'suspicious';
  return 'highly_similar';
}

/**
 * Multi-language pair comparison (MVP: JS/TS/Python).
 * @param {string} sourceA
 * @param {string} sourceB
 * @param {string} langA
 * @param {string} langB
 */
export async function comparePair(sourceA, sourceB, langA, langB) {
  return comparePairMultiLang(sourceA, sourceB, langA, langB);
}
