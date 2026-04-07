/**
 * Compare winnowed fingerprints (Jaccard) plus longest run on full k-gram hashes
 * so short common snippets do not dominate the score.
 */

const MIN_REGION_TOKENS = 8;
const K_BONUS = 5;

/**
 * @param {{ hash: number, kgramStart: number }[]} fpsA
 * @param {{ hash: number, kgramStart: number }[]} fpsB
 * @param {number[]} fullHashesA - all rolling k-gram hashes for file A
 * @param {number[]} fullHashesB
 * @param {number} kGramSize
 * @param {number} tokenLenA
 * @param {number} tokenLenB
 */
export function compareFingerprints(fpsA, fpsB, fullHashesA, fullHashesB, kGramSize, tokenLenA, tokenLenB) {
  const mapA = new Map();
  const mapB = new Map();

  for (const fp of fpsA) {
    mapA.set(fp.hash, (mapA.get(fp.hash) || 0) + 1);
  }
  for (const fp of fpsB) {
    mapB.set(fp.hash, (mapB.get(fp.hash) || 0) + 1);
  }

  let intersectionWeighted = 0;
  let unionWeighted = 0;
  const allHashes = new Set([...mapA.keys(), ...mapB.keys()]);

  for (const h of allHashes) {
    const a = mapA.get(h) || 0;
    const b = mapB.get(h) || 0;
    intersectionWeighted += Math.min(a, b);
    unionWeighted += Math.max(a, b);
  }

  const jaccard = unionWeighted > 0 ? intersectionWeighted / unionWeighted : 0;

  const { longestRunTokens, regions } = longestCommonHashRuns(
    fullHashesA,
    fullHashesB,
    kGramSize,
    tokenLenA,
    tokenLenB,
  );

  const maxTokens = Math.max(tokenLenA, tokenLenB, 1);
  const runRatio = Math.min(1, longestRunTokens / Math.max(MIN_REGION_TOKENS, maxTokens * 0.12));

  let fingerprintScore = 0.4 * jaccard + 0.5 * runRatio;
  if (regions.length > 0) {
    const covered = regions.reduce((s, r) => s + r.lengthTokens, 0);
    fingerprintScore += 0.1 * Math.min(1, covered / (2 * maxTokens));
  }

  fingerprintScore = Math.pow(Math.min(1, fingerprintScore), 1.12);
  fingerprintScore = Math.min(1, fingerprintScore);

  return {
    score: fingerprintScore,
    jaccard,
    longestRunTokens,
    matched_regions: regions,
  };
}

function longestCommonHashRuns(ha, hb, k, tokenLenA, tokenLenB) {
  if (!ha.length || !hb.length) {
    return { longestRunTokens: 0, regions: [] };
  }

  const buckets = new Map();
  for (let j = 0; j < hb.length; j++) {
    const h = hb[j];
    if (!buckets.has(h)) buckets.set(h, []);
    buckets.get(h).push(j);
  }

  let longestRunTokens = 0;
  const candidates = [];

  for (let i = 0; i < ha.length; i++) {
    const list = buckets.get(ha[i]);
    if (!list) continue;
    for (const j of list) {
      let len = 0;
      while (
        i + len < ha.length &&
        j + len < hb.length &&
        ha[i + len] === hb[j + len]
      ) {
        len++;
      }
      const tokenSpan = len + k - 1;
      if (tokenSpan >= MIN_REGION_TOKENS) {
        longestRunTokens = Math.max(longestRunTokens, tokenSpan);
        candidates.push({
          startA: i,
          endA: Math.min(tokenLenA - 1, i + tokenSpan - 1),
          startB: j,
          endB: Math.min(tokenLenB - 1, j + tokenSpan - 1),
          lengthTokens: tokenSpan,
        });
      }
    }
  }

  const merged = mergeRegions(candidates);
  return { longestRunTokens, regions: merged.slice(0, 12) };
}

function mergeRegions(regions) {
  if (regions.length === 0) return [];
  const sorted = [...regions].sort((a, b) => a.startA - b.startA || a.startB - b.startB);
  const out = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i];
    const last = out[out.length - 1];
    if (cur.startA <= last.endA + 3 && cur.startB <= last.endB + 3) {
      last.endA = Math.max(last.endA, cur.endA);
      last.endB = Math.max(last.endB, cur.endB);
      last.lengthTokens = Math.max(last.lengthTokens, cur.lengthTokens);
    } else {
      out.push({ ...cur });
    }
  }
  return out;
}
