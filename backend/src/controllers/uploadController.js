import multer from 'multer';
import { GridFSBucket } from 'mongodb';
import mongoose from 'mongoose';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';

// Configure multer to use diskStorage instead of memoryStorage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir);
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Use original filename or generate unique name
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  }
});

export const uploadPdfAndSave = async (req, res, next) => {
  try {
    if (!req.file) {
      console.error('No file uploaded');
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const bucket = new GridFSBucket(mongoose.connection.db, {
      bucketName: 'pdfs'
    });

    const fileId = crypto.randomBytes(16).toString('hex');
    const uploadStream = bucket.openUploadStream(req.file.originalname, {
      metadata: {
        fileId,
        uploadDate: new Date(),
        contentType: 'application/pdf'
      }
    });

    // Read file from disk and pipe to uploadStream
    const filePath = req.file.path;
    const readStream = fs.createReadStream(filePath);

    readStream.on('error', (error) => {
      console.error('Read stream error:', error);
      next(error);
    });

    uploadStream.on('error', (error) => {
      console.error('Upload stream error:', error);
      // Delete the file from disk on error
      fs.unlink(req.file.path, (err) => {
        if (err) {
          console.error('Error deleting temp file after upload error:', err);
        }
      });
      next(error);
    });

    uploadStream.on('finish', () => {
      // Delete the file from disk after upload
      fs.unlink(filePath, (err) => {
        if (err) {
          console.error('Error deleting temp file:', err);
        }
      });

      res.json({
        success: true,
        fileId,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        gridFsId: uploadStream.id.toString()
      });
    });

    readStream.pipe(uploadStream);

  } catch (error) {
    console.error('Unexpected error in uploadPdfAndSave:', error);
    next(error);
  }
};

export const getFile = async (req, res, next) => {
  try {
    const { fileId } = req.params;
    const bucket = new GridFSBucket(mongoose.connection.db, {
      bucketName: 'pdfs'
    });

    const files = await bucket.find({ 'metadata.fileId': fileId }).toArray();
    
    if (!files || files.length === 0) {
      return res.status(404).json({ error: 'File not found' });
    }

    const downloadStream = bucket.openDownloadStream(files[0]._id);
    res.set('Content-Type', 'application/pdf');
    downloadStream.pipe(res);
  } catch (error) {
    next(error);
  }
};

export { upload };
