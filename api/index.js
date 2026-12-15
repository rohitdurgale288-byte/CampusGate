import 'dotenv/config';
import express from 'express';
import { createBackendApp } from '../backend/app.js';

const app = express();
app.set('trust proxy', 1);

const jsonParser = express.json({ limit: '1mb' });
app.use((req, res, next) => {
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
