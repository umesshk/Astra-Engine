/**
 * Piecewise blend (fingerprint-first) with structure cap and fingerprint-dominance floor.
 * Scores are 0..1 ratios; return value is 0..1 before percent conversion.
 *
 * @param {number} fingerprint01
 * @param {number} structureRaw01 - LCS structural similarity (0..1)
 * @param {number} function01 - function-level score (0..1), already gated by caller when unused
 * @param {number} [shortSnippetFactor=1] - damp for tiny snippets
 */
export function capStructureScore(structureRaw01, fingerprint01) {
  const fp = Math.max(0, Math.min(1, fingerprint01));
  const st = Math.max(0, Math.min(1, structureRaw01));
  return Math.min(st, fp + 0.3);
}

export function computeBlendedSimilarity(fingerprint01, structureCapped01, function01, shortSnippetFactor = 1) {
  const fp = Math.max(0, Math.min(1, fingerprint01));
  const st = Math.max(0, Math.min(1, structureCapped01));
  const fn = Math.max(0, Math.min(1, function01));
  const damp = Math.max(0, Math.min(1, shortSnippetFactor));

  let blended;
  if (fp < 0.1) {
    blended = 0.8 * fp + 0.2 * st;
  } else if (fp < 0.6) {
    blended = 0.7 * fp + 0.3 * st;
  } else {
    blended = 0.6 * fp + 0.25 * st + 0.15 * fn;
  }

  blended *= damp;

  // Fingerprint dominance: very high token match should not be dragged far down by structure/function.
  if (fp > 0.8) {
    blended = Math.max(blended, 0.85);
  }

  return Math.min(1, blended);
}
