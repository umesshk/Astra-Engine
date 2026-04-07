import express from 'express';
import { compareFiles, compareSingle } from '../controllers/compareController.js';

const router = express.Router();

router.post('/compare', async (req, res) => {
  const names = req.body.storedNames || req.body.filenames;
  if (Array.isArray(names) && names.length === 2) {
    req.body.file_a = names[0];
    req.body.file_b = names[1];
    return compareSingle(req, res);
  }
  if (Array.isArray(names) && names.length > 2) {
    return compareFiles(req, res);
  }
  return compareSingle(req, res);
});

router.post('/compare/batch', compareFiles);

export default router;
