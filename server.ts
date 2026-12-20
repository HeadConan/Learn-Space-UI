import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { resolvePort } from './server/config/env.ts';
import { apiRouter } from './server/routes/index.ts';
import { attachVoiceLiveWebSocket } from './server/ws/voiceLive.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = resolvePort();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Mount modular REST API routes
  app.use('/api', apiRouter);

  type ViteHandler = (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => void;

  let cachedViteHandler: ViteHandler | null = null;
  let viteInitError: unknown = null;

  const viteReady: Promise<ViteHandler | null> =
    process.env.NODE_ENV !== 'production'
      ? import('vite')
          .then(({ createServer: createViteServer }) =>
            createViteServer({
              server: { middlewareMode: true },
              appType: 'spa',
            })
          )
          .then((vite) => {
            cachedViteHandler = vite.middlewares as ViteHandler;
            return cachedViteHandler;
          })
          .catch((err) => {
            viteInitError = err;
            console.error('Failed to initialize Vite dev middleware:', err);
            return null;
          })
      : Promise.resolve(null);

  if (process.env.NODE_ENV !== 'production') {
    app.use(async (req, res, next) => {
      if (cachedViteHandler) {
        cachedViteHandler(req, res, next);
        return;
      }
      const handler = await viteReady;
      if (viteInitError) {
        next(viteInitError);
        return;
      }
      if (handler) {
        handler(req, res, next);
        return;
      }
      next();
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);
  attachVoiceLiveWebSocket(server);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Lemma AI Learn Space server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
