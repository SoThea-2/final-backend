import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const productUploadDir = path.resolve(__dirname, '../../upload/product');
fs.mkdirSync(productUploadDir, { recursive: true });

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024; // 2MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(productUploadDir, { recursive: true });
    cb(null, productUploadDir);
  },
  filename: (req, file, cb) => {
    const ext = MIME_TO_EXT[file.mimetype] || '';
    const uniqueName = `product-${Date.now()}-${crypto.randomUUID()}${ext}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  if (!MIME_TO_EXT[file.mimetype]) {
    return cb(new Error('Invalid file type. Only JPEG, PNG, WEBP, and GIF images are allowed'));
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
  },
});

export const uploadProductImage = (req, res, next) => {
  upload.any()(req, res, (err) => {
    if (err) {
      res.status(400);
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new Error('Image size must be 2MB or less'));
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        return next(new Error('Only one image file can be uploaded at a time'));
      }
      return next(err);
    }

    if (!req.files || req.files.length === 0) {
      res.status(400);
      return next(new Error('Image file is required'));
    }

    req.file = req.files[0];
    next();
  });
};
