const express = require('express')
const multer = require('multer')
const AWS = require('aws-sdk')
const path = require('path')
const { authenticateToken, requireAdmin } = require('../middleware/auth')

const router = express.Router()

// Configure AWS S3
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1'
})

// Configure multer for memory storage
const storage = multer.memoryStorage()
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Check file type
    const allowedTypes = /jpeg|jpg|png|gif|webp/
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase())
    const mimetype = allowedTypes.test(file.mimetype)

    if (mimetype && extname) {
      return cb(null, true)
    } else {
      cb(new Error('Only image files are allowed'))
    }
  }
})

// Upload single image
router.post('/image', authenticateToken, requireAdmin, upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      })
    }

    const file = req.file
    const folder = req.body.folder || 'products'
    const fileName = `${folder}/${Date.now()}-${file.originalname}`

    const uploadParams = {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: fileName,
      Body: file.buffer,
      ContentType: file.mimetype,
      ACL: 'public-read'
    }

    const result = await s3.upload(uploadParams).promise()

    res.json({
      success: true,
      message: 'Image uploaded successfully',
      image_url: result.Location,
      key: result.Key
    })
  } catch (error) {
    console.error('S3 upload error:', error)
    next(error)
  }
})

// Upload multiple images
router.post('/images', authenticateToken, requireAdmin, upload.array('images', 5), async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No image files provided'
      })
    }

    const files = req.files
    const folder = req.body.folder || 'products'
    const uploadResults = []

    for (const file of files) {
      const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(7)}-${file.originalname}`

      const uploadParams = {
        Bucket: process.env.S3_BUCKET_NAME,
        Key: fileName,
        Body: file.buffer,
        ContentType: file.mimetype,
        ACL: 'public-read'
      }

      const result = await s3.upload(uploadParams).promise()
      uploadResults.push({
        original_name: file.originalname,
        image_url: result.Location,
        key: result.Key
      })
    }

    res.json({
      success: true,
      message: 'Images uploaded successfully',
      images: uploadResults
    })
  } catch (error) {
    console.error('S3 upload error:', error)
    next(error)
  }
})

// Delete image
router.delete('/image', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { key } = req.body

    if (!key) {
      return res.status(400).json({
        success: false,
        message: 'Image key is required'
      })
    }

    const deleteParams = {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key
    }

    await s3.deleteObject(deleteParams).promise()

    res.json({
      success: true,
      message: 'Image deleted successfully'
    })
  } catch (error) {
    console.error('S3 delete error:', error)
    next(error)
  }
})

// Get signed URL for direct upload (client-side)
router.post('/signed-url', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { fileName, fileType, folder = 'products' } = req.body

    if (!fileName || !fileType) {
      return res.status(400).json({
        success: false,
        message: 'File name and type are required'
      })
    }

    const key = `${folder}/${Date.now()}-${fileName}`

    const params = {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
      ContentType: fileType,
      Expires: 300, // 5 minutes
      ACL: 'public-read'
    }

    const signedUrl = await s3.getSignedUrlPromise('putObject', params)

    res.json({
      success: true,
      signed_url: signedUrl,
      key: key,
      image_url: `https://${process.env.S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`
    })
  } catch (error) {
    console.error('S3 signed URL error:', error)
    next(error)
  }
})

// List images in a folder
router.get('/list', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const folder = req.query.folder || 'products'
    const prefix = `${folder}/`

    const params = {
      Bucket: process.env.S3_BUCKET_NAME,
      Prefix: prefix,
      MaxKeys: 100
    }

    const result = await s3.listObjectsV2(params).promise()

    const images = result.Contents.map(item => ({
      key: item.Key,
      url: `https://${process.env.S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${item.Key}`,
      size: item.Size,
      last_modified: item.LastModified
    }))

    res.json({
      success: true,
      images,
      count: images.length
    })
  } catch (error) {
    console.error('S3 list error:', error)
    next(error)
  }
})

module.exports = router