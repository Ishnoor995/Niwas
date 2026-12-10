import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { computeSha256Hex } from '../utils/crypto.js';
import { findDuplicatePhotoHashes } from '../services/fraud.service.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
export const uploadRoot = path.resolve(
  process.env.UPLOAD_DIR || path.join(currentDir, '..', '..', 'uploads')
);
export const imageRoot = path.join(uploadRoot, 'images');
fs.mkdirSync(imageRoot, { recursive: true });

const MIME_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const imageStorage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, imageRoot),
  filename: (_req, file, callback) => {
    const rawExt = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(rawExt)
      ? rawExt
      : (MIME_EXT[file.mimetype] || '.jpg');
    callback(null, `${crypto.randomUUID()}${safeExt}`);
  },
});

export const imageUpload = multer({
  storage: imageStorage,
  limits: { fileSize: 10 * 1024 * 1024, files: 12 },
  fileFilter: (_req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      return callback(new Error('Images must be JPG, PNG, or WebP.'));
    }
    return callback(null, true);
  },
});

export async function handleImageUpload(req, res) {
  if (!req.files?.length) {
    return res.status(400).json({ error: 'Select at least one property image to upload.' });
  }

  const uploaded = req.files.map((file) => {
    const fileBuffer = fs.readFileSync(file.path);
    const hash = computeSha256Hex(fileBuffer);
    return {
      name: file.originalname,
      url: `/uploads/images/${file.filename}`,
      hash,
      timestamp: new Date().toISOString(),
    };
  });

  const duplicateMatches = await findDuplicatePhotoHashes(uploaded.map((f) => f.hash));
  const duplicateSet = new Set(duplicateMatches.map((m) => m.hash));

  return res.status(201).json({
    files: uploaded.map((file) => ({
      ...file,
      duplicateDetected: duplicateSet.has(file.hash),
      duplicateListings: duplicateMatches
        .filter((m) => m.hash === file.hash)
        .map((m) => m.matchedListingTitle),
    })),
  });
}
