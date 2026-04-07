import { rollingKGramHashes } from '../../fingerprint/rabinKarp.js';
import { winnow } from '../../winnowing/winnow.js';
import { compareFingerprints } from '../../fingerprint/compareFingerprints.js';
import { astSimilarity } from '../../ast/compareAst.js';
import { capStructureScore } from './dynamicScoring.js';

export const K_GRAM = 5;
export const WINNOW_WINDOW = 4;

export const MIN_SHORT_SNIPPET_DAMP_TOKENS = 18;

function snippetFromTokenRange(source, tokenObjects, startIdx, endIdx) {
  if (!tokenObjects?.length) return '';
  const s = Math.max(0, startIdx);
  const e = Math.min(tokenObjects.length - 1, endIdx);
  if (e < s) return '';
  const startIndex = tokenObjects[s].startIndex ?? 0;
  const endIndex = tokenObjects[e].endIndex ?? startIndex;
  const raw = source.slice(startIndex, endIndex);
  return raw.trim().slice(0, 2200);
}

/**
 * @param {object} irA
 * @param {object} irB
 * @param {string} sourceA
 * @param {string} sourceB
 */
export function compareIrFileLevel(irA, irB, sourceA, sourceB) {
  const streamA = irA.tokenStrings;
  const streamB = irB.tokenStrings;

  const rA = rollingKGramHashes(streamA, K_GRAM);
  const rB = rollingKGramHashes(streamB, K_GRAM);
  const fpsAA = winnow(rA.hashes, rA.startIndices, WINNOW_WINDOW);
  const fpsBB = winnow(rB.hashes, rB.startIndices, WINNOW_WINDOW);

  const fpResult = compareFingerprints(
    fpsAA,
    fpsBB,
    rA.hashes,
    rB.hashes,
    K_GRAM,
    streamA.length,
    streamB.length,
  );

  const structureRaw =
    irA.structSeq.length && irB.structSeq.length ? astSimilarity(irA.structSeq, irB.structSeq) : 0;

  const structureCapped = capStructureScore(structureRaw, fpResult.score);

  const matched_regions = fpResult.matched_regions.map((r) => ({
    file_a: { start_token: r.startA, end_token: r.endA, length_tokens: r.lengthTokens },
    file_b: { start_token: r.startB, end_token: r.endB, length_tokens: r.lengthTokens },
    snippet_a: snippetFromTokenRange(sourceA, irA.tokenObjects, r.startA, r.endA),
    snippet_b: snippetFromTokenRange(sourceB, irB.tokenObjects, r.startB, r.endB),
  }));

  return {
    fingerprint_score: Math.round(fpResult.score * 10000) / 10000,
    structure_score_raw: Math.round(structureRaw * 10000) / 10000,
    structure_score_capped: Math.round(structureCapped * 10000) / 10000,
    /** Effective structural signal used in scoring (capped). */
    ast_score: Math.round(structureCapped * 10000) / 10000,
    matched_regions,
    details: {
      fingerprint_jaccard: Math.round(fpResult.jaccard * 10000) / 10000,
      longest_run_tokens: fpResult.longestRunTokens,
    },
  };
}

/**
 * Unit / function-pair score: fingerprint-first with capped structure (no piecewise blend).
 * @param {object} irA
 * @param {object} irB
 */
export function compareIrUnitScore(irA, irB) {
  const streamA = irA.tokenStrings;
  const streamB = irB.tokenStrings;
  if (!streamA.length || !streamB.length) return 0;

  const rA = rollingKGramHashes(streamA, K_GRAM);
  const rB = rollingKGramHashes(streamB, K_GRAM);

  const fpsA = winnow(rA.hashes, rA.startIndices, WINNOW_WINDOW);
  const fpsB = winnow(rB.hashes, rB.startIndices, WINNOW_WINDOW);

  const fpResult = compareFingerprints(
    fpsA,
    fpsB,
    rA.hashes,
    rB.hashes,
    K_GRAM,
    streamA.length,
    streamB.length,
  );

  const structureRaw =
    irA.structSeq.length && irB.structSeq.length ? astSimilarity(irA.structSeq, irB.structSeq) : 0;

  const structureCapped = capStructureScore(structureRaw, fpResult.score);

  const minTokens = Math.min(streamA.length, streamB.length);
  const shortSnippetFactor = 1 - Math.exp(-minTokens / MIN_SHORT_SNIPPET_DAMP_TOKENS);

  const fp = fpResult.score;
  let combined = 0.7 * fp + 0.3 * structureCapped;
  combined *= shortSnippetFactor;
  if (fp > 0.8) {
    combined = Math.max(combined, 0.85 * fp);
  }
  return Math.max(0, Math.min(1, combined));
}
