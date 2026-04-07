import fs from 'fs/promises';
import path from 'path';
import { comparePair } from '../services/similarity/engine.js';
import { ensureUploadDir, uploadDir } from '../utils/fileStore.js';
import { detectLanguageFromFilename } from '../services/multilang/detectLanguage.js';

function safeResolve(storedName) {
  const base = uploadDir();
  const resolved = path.resolve(base, path.basename(storedName));
  if (!resolved.startsWith(path.resolve(base))) {
    throw new Error('Invalid filename');
  }
  return resolved;
}

function pairPayload(fileA, fileB, result) {
  return {
    file_a: fileA,
    file_b: fileB,
    similarity: result.similarity_percentage,
    fingerprint_score: result.fingerprint_score,
    ast_score: result.ast_score,
    classification: result.classification,
    matched_regions: result.matched_regions,
    details: result.details,
  };
}

export async function compareFiles(req, res) {
  try {
    await ensureUploadDir();
    const { filenames, storedNames } = req.body;

    const names = Array.isArray(storedNames) ? storedNames : filenames;
    if (!names || names.length < 2) {
      return res.status(400).json({
        error: 'Provide at least two stored filenames (storedNames) from upload.',
      });
    }

    const contents = [];
    for (const name of names) {
      const p = safeResolve(name);
      const content = await fs.readFile(p, 'utf8');
      contents.push({ storedName: path.basename(name), content, lang: detectLanguageFromFilename(name) });
    }

    const pairs = [];
    const n = contents.length;
    const matrix = Array.from({ length: n }, () => Array(n).fill(0));

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const result = await comparePair(contents[i].content, contents[j].content, contents[i].lang, contents[j].lang);
        pairs.push(pairPayload(contents[i].storedName, contents[j].storedName, result));
        matrix[i][j] = result.similarity_percentage;
        matrix[j][i] = result.similarity_percentage;
      }
    }

    res.json({
      similarity_matrix: matrix,
      file_order: contents.map((c) => c.storedName),
      pairs,
      top_pair: pairs.length
        ? [...pairs].sort((a, b) => b.similarity - a.similarity)[0]
        : null,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || 'Compare failed' });
  }
}

export async function compareSingle(req, res) {
  try {
    const { file_a, file_b, content_a, content_b } = req.body;
    if (content_a != null && content_b != null) {
      const result = await comparePair(String(content_a), String(content_b), 'javascript', 'javascript');
      const p = pairPayload('content_a', 'content_b', result);
      return res.json({
        similarity: result.similarity_percentage,
        similarity_percentage: result.similarity_percentage,
        matched_regions: result.matched_regions,
        details: {
          fingerprint_score: result.fingerprint_score,
          ast_score: result.ast_score,
          classification: result.classification,
          ...result.details,
        },
        pairs: [p],
        similarity_matrix: [
          [0, result.similarity_percentage],
          [result.similarity_percentage, 0],
        ],
        file_order: ['content_a', 'content_b'],
        top_pair: p,
      });
    }
    if (!file_a || !file_b) {
      return res.status(400).json({
        error: 'Provide content_a & content_b or file_a & file_b stored names.',
      });
    }
    await ensureUploadDir();
    const ca = await fs.readFile(safeResolve(file_a), 'utf8');
    const cb = await fs.readFile(safeResolve(file_b), 'utf8');
    const la = detectLanguageFromFilename(file_a);
    const lb = detectLanguageFromFilename(file_b);
    const result = await comparePair(ca, cb, la, lb);
    const fa = path.basename(file_a);
    const fb = path.basename(file_b);
    const p = pairPayload(fa, fb, result);
    res.json({
      similarity: result.similarity_percentage,
      similarity_percentage: result.similarity_percentage,
      matched_regions: result.matched_regions,
      details: {
        fingerprint_score: result.fingerprint_score,
        ast_score: result.ast_score,
        classification: result.classification,
        ...result.details,
      },
      pairs: [p],
      similarity_matrix: [
        [0, result.similarity_percentage],
        [result.similarity_percentage, 0],
      ],
      file_order: [fa, fb],
      top_pair: p,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || 'Compare failed' });
  }
}
