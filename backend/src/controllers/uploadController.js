import multer from 'multer';
import { GridFSBucket } from 'mongodb';
import mongoose from 'mongoose';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const upload = multer({ 
  storage,
  limits: { 
    fileSize: 25 * 1024 * 1024, // 25MB
    fieldSize: 25 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    console.log('File received:', {
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size
    });

    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  }
});

export const uploadPdfAndSave = async (req, res, next) => {
  console.log('Upload request received:', {
    method: req.method,
    url: req.url,
    headers: req.headers,
    file: req.file
  });

  try {
    if (!req.file) {
      console.error('No file in request');
      return res.status(400).json({ 
        success: false,
        error: 'No file uploaded. Please select a PDF file.' 
      });
    }

    console.log('File details:', {
      originalname: req.file.originalname,
      filename: req.file.filename,
      path: req.file.path,
      size: req.file.size,
      mimetype: req.file.mimetype
    });

    // Check if file exists on disk
    if (!fs.existsSync(req.file.path)) {
      throw new Error('Uploaded file not found on disk');
    }

    // Initialize GridFS bucket
    let bucket;
    try {
      bucket = new GridFSBucket(mongoose.connection.db, {
        bucketName: 'pdfs'
      });
    } catch (error) {
      console.error('GridFS bucket initialization error:', error);
      throw new Error('Database connection error');
    }

    const fileId = crypto.randomBytes(16).toString('hex');
    
    // Create upload stream
    const uploadStream = bucket.openUploadStream(req.file.originalname, {
      metadata: {
        fileId,
        uploadDate: new Date(),
        contentType: 'application/pdf',
        originalName: req.file.originalname,
        size: req.file.size
      }
    });

    // Create read stream
    const readStream = fs.createReadStream(req.file.path);

    // Handle errors
    let uploadCompleted = false;

    readStream.on('error', (error) => {
      console.error('Read stream error:', error);
      if (!uploadCompleted) {
        cleanupTempFile(req.file.path);
        return res.status(500).json({ 
          success: false,
          error: 'Failed to read uploaded file' 
        });
      }
    });

    uploadStream.on('error', (error) => {
      console.error('Upload stream error:', error);
      if (!uploadCompleted) {
        cleanupTempFile(req.file.path);
        return res.status(500).json({ 
          success: false,
          error: 'Failed to save file to database' 
        });
      }
    });

    uploadStream.on('finish', () => {
      uploadCompleted = true;
      console.log('File uploaded successfully:', {
        fileId,
        gridFsId: uploadStream.id.toString(),
        fileName: req.file.originalname
      });

      // Cleanup temp file
      cleanupTempFile(req.file.path);

      res.status(200).json({
        success: true,
        fileId,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        gridFsId: uploadStream.id.toString()
      });
    });

    // Start upload
    readStream.pipe(uploadStream);

  } catch (error) {
    console.error('Upload error:', error);
    
    // Cleanup temp file if exists
    if (req.file && req.file.path) {
      cleanupTempFile(req.file.path);
    }

    res.status(500).json({ 
      success: false,
      error: error.message || 'Upload failed' 
    });
  }
};

export const getFile = async (req, res, next) => {
  try {
    const { fileId } = req.params;
    
    if (!fileId) {
      return res.status(400).json({ 
        success: false,
        error: 'File ID is required' 
      });
    }

    console.log('Fetching file:', fileId);

    const bucket = new GridFSBucket(mongoose.connection.db, {
      bucketName: 'pdfs'
    });

    // Find file by metadata.fileId
    const files = await bucket.find({ 
      'metadata.fileId': fileId 
    }).toArray();
    
    if (!files || files.length === 0) {
      console.log('File not found:', fileId);
      return res.status(404).json({ 
        success: false,
        error: 'File not found' 
      });
    }

    const file = files[0];
    console.log('File found:', {
      _id: file._id,
      filename: file.filename,
      uploadDate: file.uploadDate,
      length: file.length
    });

    // Set appropriate headers
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Length': file.length,
      'Content-Disposition': `inline; filename="${file.filename}"`
    });

    // Create download stream
    const downloadStream = bucket.openDownloadStream(file._id);

    downloadStream.on('error', (error) => {
      console.error('Download stream error:', error);
      if (!res.headersSent) {
        res.status(500).json({ 
          success: false,
          error: 'Failed to retrieve file' 
        });
      }
    });

    downloadStream.on('file', (doc) => {
      console.log('Streaming file:', doc.filename);
    });

    // Pipe file to response
    downloadStream.pipe(res);

  } catch (error) {
    console.error('Get file error:', error);
    
    if (!res.headersSent) {
      res.status(500).json({ 
        success: false,
        error: 'Failed to retrieve file' 
      });
    }
  }
};

// Helper function to cleanup temp files
const cleanupTempFile = (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log('Temp file cleaned up:', filePath);
    }
  } catch (error) {
    console.error('Error cleaning up temp file:', error);
  }
};

export { upload };