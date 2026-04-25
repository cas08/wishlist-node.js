import multer from 'multer';
import { HttpError } from '../lib/httpError.js';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png']);
const MAX_SIZE = 5 * 1024 * 1024;


export function makeUploader(fieldName: string) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_SIZE },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_MIME.has(file.mimetype)) {
        return cb(new HttpError(400, 'Only JPEG/PNG images are allowed'));
      }
      cb(null, true);
    },
  }).single(fieldName);
}
