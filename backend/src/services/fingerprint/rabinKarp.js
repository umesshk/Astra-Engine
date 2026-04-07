const MOD = 0x7fffffff;
const BASE = 257;

/**
 * Rolling hash for array of string tokens (k-gram).
 * @param {string[]} tokens
 * @param {number} k
 * @returns {{ hashes: number[], startIndices: number[] }}
 */
export function rollingKGramHashes(tokens, k) {
  if (tokens.length < k) {
    return { hashes: [], startIndices: [] };
  }

  const hashes = [];
  const startIndices = [];

  let h = 0;
  let power = 1;
  for (let j = 0; j < k; j++) {
    const term = tokenHash(tokens[j]);
    h = (h * BASE + term) % MOD;
    if (j < k - 1) power = (power * BASE) % MOD;
  }
  hashes.push(h);
  startIndices.push(0);

  for (let i = 1; i + k <= tokens.length; i++) {
    const outTerm = tokenHash(tokens[i - 1]);
    const inTerm = tokenHash(tokens[i + k - 1]);
    h = (h - (outTerm * power) % MOD + MOD) % MOD;
    h = (h * BASE + inTerm) % MOD;
    hashes.push(h);
    startIndices.push(i);
  }

  return { hashes, startIndices };
}

function tokenHash(s) {
  let x = 0;
  for (let i = 0; i < s.length; i++) {
    x = (x * 31 + s.charCodeAt(i)) % MOD;
  }
  return (x % MOD) + 1;
}
