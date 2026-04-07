/**
 * Structural similarity via longest common subsequence ratio on AST type sequences.
 * @param {string[]} seqA
 * @param {string[]} seqB
 * @returns {number} 0..1
 */
export function astSimilarity(seqA, seqB) {
  if (seqA.length === 0 && seqB.length === 0) return 1;
  if (seqA.length === 0 || seqB.length === 0) return 0;

  const lcsLen = longestCommonSubsequenceLength(seqA, seqB);
  const denom = Math.max(seqA.length, seqB.length);
  return lcsLen / denom;
}

function longestCommonSubsequenceLength(a, b) {
  const n = a.length;
  const m = b.length;
  const dp = new Array(m + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    let prev = 0;
    for (let j = 1; j <= m; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev + 1;
      } else {
        dp[j] = Math.max(temp, dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[m];
}
