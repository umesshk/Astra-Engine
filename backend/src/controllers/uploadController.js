import fs from 'fs/promises';
import path from 'path';
import { ensureUploadDir } from '../utils/fileStore.js';

export async function uploadFiles(req, res) {
  try {
    await ensureUploadDir();
    const files = req.files;
    if (!files || files.length < 2) {

      return res.status(400).json({
        error: 'Upload at least two source files to compare.',
      });
    }
    


    const out = [];
    for (const f of files) {
      const storedName = path.basename(f.filename);
      const content = await fs.readFile(f.path, 'utf8');
      out.push({
        filename: f.originalname,
        storedName,
        size: f.size,
        content,
      });
    }

    res.json({
      success: true,
      files: out.map(({ filename, storedName, size }) => ({ filename, storedName, size })),
      message: `${out.length} file(s) uploaded.`,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || 'Upload failed' });
  }
}
