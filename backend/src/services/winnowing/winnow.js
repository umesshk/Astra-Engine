/**
 * Winnowing (MOSS-style): select minimum hash in each window of size w.
 * @param {number[]} hashes
 * @param {number[]} startIndices - k-gram start index in token stream for each hash
 * @param {number} w - window size (>=1)
 * @returns {{ hash: number, kgramStart: number }[]}
 */
export function winnow(hashes, startIndices, w) {
  if (hashes.length === 0) return [];
  if (w <= 1) {
    return hashes.map((h, i) => ({ hash: h, kgramStart: startIndices[i] }));
  }

  const fingerprints = [];
  const n = hashes.length;

  for (let i = 0; i <= n - w; i++) {
    let minIdx = i;
    let minVal = hashes[i];
    for (let j = i + 1; j < i + w; j++) {
      if (hashes[j] < minVal) {
        minVal = hashes[j];
        minIdx = j;
      }
    }
    const prev = fingerprints[fingerprints.length - 1];
    const fp = { hash: minVal, kgramStart: startIndices[minIdx] };
    if (!prev || prev.hash !== fp.hash || prev.kgramStart !== fp.kgramStart) {
      fingerprints.push(fp);
    }
  }

  return fingerprints;
}
