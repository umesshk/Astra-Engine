import express from 'express';
import cors from 'cors';
import uploadRoutes from './routes/uploadRoutes.js';
import compareRoutes from './routes/compareRoutes.js';

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.use('/api', uploadRoutes);
  app.use('/api', compareRoutes);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  return app;
}
