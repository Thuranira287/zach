import express from 'express';
import multer from 'multer';
import AWS from 'aws-sdk';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// Configure AWS S3
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION
});

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept images only
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed'), false);
    }
    cb(null, true);
  }
});

// Upload image to S3
router.post('/image',
  authenticate,
  authorize('admin', 'staff'),
  upload.single('image'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      // Generate unique filename
      const timestamp = Date.now();
      const filename = `products/${timestamp}-${req.file.originalname}`;

      // Upload to S3
      const params = {
        Bucket: process.env.S3_BUCKET_NAME,
        Key: filename,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
        ACL: 'public-read'
      };

      const result = await s3.upload(params).promise();

      res.json({
        message: 'Image uploaded successfully',
        url: result.Location,
        key: result.Key
      });
    } catch (error) {
      if (error.message === 'Only image files are allowed') {
        return res.status(400).json({ error: error.message });
      }
      next(error);
    }
  }
);

// Delete image from S3
router.delete('/image',
  authenticate,
  authorize('admin', 'staff'),
  async (req, res, next) => {
    try {
      const { key } = req.body;

      if (!key) {
        return res.status(400).json({ error: 'Image key is required' });
      }

      const params = {
        Bucket: process.env.S3_BUCKET_NAME,
        Key: key
      };

      await s3.deleteObject(params).promise();

      res.json({ message: 'Image deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
