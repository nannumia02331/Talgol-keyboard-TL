import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { attachAiRoutes } from './server/aiRoutes.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT || 3000);

attachAiRoutes(app);

const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir));

app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    res.status(404).json({ ok: false, error: 'API route not found.' });
    return;
  }
  if (req.method !== 'GET') {
    next();
    return;
  }
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(port, '0.0.0.0', () => {
  console.log(`TalGol server listening on http://0.0.0.0:${port}`);
});
