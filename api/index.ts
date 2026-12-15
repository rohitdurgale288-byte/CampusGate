import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createBackendApp } from '../backend/app.ts';

const app = express();
app.set('trust proxy', 1);

const jsonParser = express.json({ limit: '1mb' });
app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.body !== undefined && typeof req.body === 'object') {
    next();
    return;
  }
  jsonParser(req, res, next);
});

const backendRouter = createBackendApp();
app.use('/api', backendRouter);
app.use('/', backendRouter);

export default app;
