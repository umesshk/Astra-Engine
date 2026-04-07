import { detectLanguageFromFilename } from './detectLanguage.js';
import { preprocessForLanguage } from './preprocessing/preprocessForLanguage.js';
import { parseWithTreeSitterWasm } from './parsers/treeSitterWasm.js';
import { buildUnifiedIr } from './ir/buildUnifiedIr.js';
import {
  compareIrFileLevel,
  compareIrUnitScore,
  MIN_SHORT_SNIPPET_DAMP_TOKENS,
} from './compare/compareIr.js';
import { computeBlendedSimilarity } from './compare/dynamicScoring.js';

function normalizeLang(lang) {
  if (!lang || lang === 'unknown') return 'unknown';
  return lang;
}

function classify(similarityPercent) {
  if (similarityPercent < 50) return 'normal';
  if (similarityPercent < 80) return 'suspicious';
  return 'highly_similar';
}

export async function comparePairMultiLang(sourceA, sourceB, langA, langB) {
  const nLangA = normalizeLang(langA);
  const nLangB = normalizeLang(langB);

  const prepA = preprocessForLanguage(sourceA, nLangA);
  const prepB = preprocessForLanguage(sourceB, nLangB);

  const { tree: treeA, error: errA } = await parseWithTreeSitterWasm(prepA.normalized, nLangA);
  const { tree: treeB, error: errB } = await parseWithTreeSitterWasm(prepB.normalized, nLangB);

  const irA = treeA
    ? buildUnifiedIr(treeA, nLangA, prepA.normalized)
    : { tokenObjects: [], tokenStrings: [], structSeq: [], functions: [] };
  const irB = treeB
    ? buildUnifiedIr(treeB, nLangB, prepB.normalized)
    : { tokenObjects: [], tokenStrings: [], structSeq: [], functions: [] };

  const fileResult = compareIrFileLevel(irA, irB, prepA.normalized, prepB.normalized);
  const fp = fileResult.fingerprint_score;
  const structCapped = fileResult.structure_score_capped;

  let functionScore = 0;
  if (fp >= 0.2 && irA.functions.length && irB.functions.length) {
    const scoresA = irA.functions.map((f) => {
      let best = 0;
      for (const g of irB.functions) {
        best = Math.max(best, compareIrUnitScore(f, g));
      }
      return best;
    });
    const scoresB = irB.functions.map((g) => {
      let best = 0;
      for (const f of irA.functions) {
        best = Math.max(best, compareIrUnitScore(g, f));
      }
      return best;
    });
    const avg = (avgArray(scoresA) + avgArray(scoresB)) / 2;
    functionScore = Math.max(0, Math.min(1, avg));
  }

  const fnForBlend = fp >= 0.6 ? functionScore : 0;

  const minTokens = Math.min(irA.tokenStrings.length, irB.tokenStrings.length);
  const shortSnippetFactor = 1 - Math.exp(-minTokens / MIN_SHORT_SNIPPET_DAMP_TOKENS);

  const final01 = computeBlendedSimilarity(fp, structCapped, fnForBlend, shortSnippetFactor);
  const finalPercent = Math.round(Math.max(0, Math.min(100, final01 * 100)) * 100) / 100;

  return {
    similarity_percentage: finalPercent,
    fingerprint_score: fileResult.fingerprint_score,
    ast_score: fileResult.ast_score,
    classification: classify(finalPercent),
    matched_regions: fileResult.matched_regions,
    details: {
      fingerprint_jaccard: fileResult.details?.fingerprint_jaccard ?? 0,
      longest_run_tokens: fileResult.details?.longest_run_tokens ?? 0,
      structure_score_raw: fileResult.structure_score_raw,
      function_score: Math.round(functionScore * 10000) / 10000,
      function_included_in_blend: fnForBlend > 0,
      parse_warnings: {
        file_a: errA || null,
        file_b: errB || null,
      },
    },
  };
}

function avgArray(arr) {
  if (!arr.length) return 0;
  return arr.reduce((s, x) => s + x, 0) / arr.length;
}

export function detectLanguageFromFilenameWrapper(storedName) {
  return detectLanguageFromFilename(storedName);
}
