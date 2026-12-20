import { Router } from 'express';
import { knowledgeDeltaRouter } from './knowledgeDelta.ts';
import { wanderingRouter } from './wandering.ts';
import { agentRouter } from './agent.ts';
import { voiceRouter } from './voice.ts';
import { canvasRouter } from './canvas.ts';

export const apiRouter = Router();

apiRouter.use('/knowledge-delta', knowledgeDeltaRouter);
apiRouter.use('/wandering', wanderingRouter);
apiRouter.use('/agent', agentRouter);
apiRouter.use('/voice', voiceRouter);
apiRouter.use('/canvas', canvasRouter);

apiRouter.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'lemma-learn-space' });
});

apiRouter.use((_req, res) => {
  res.status(404).json({ error: 'API route not found' });
});
