import express from 'express';
import cors from 'cors';
import passport from 'passport';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import routes from './routes/index.js';
import { errorHandler } from './middleware/error.middleware.js';
import { initPassport } from './config/passport.js';
import { HttpError } from './lib/httpError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

initPassport();

const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(passport.initialize());

app.use('/uploads', express.static(path.resolve(__dirname, 'uploads')));

app.get('/', (_req, res) => {
  res.json({ name: 'Wishlist API', ok: true });
});

app.use(routes);

app.use((_req, _res, next) => {
  next(new HttpError(404, 'Not Found'));
});

app.use(errorHandler);

export default app;
