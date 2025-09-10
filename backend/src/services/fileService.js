import { GridFSBucket } from 'mongodb';
import mongoose from 'mongoose';
import pdfParse from 'pdf-parse';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class FileService {
  constructor() {
    this.bucket = null;
    this.initializeGridFS();
  }

  initializeGridFS() {
    // Wait for MongoDB connection before initializing bucket
    if (mongoose.connection.readyState === 1) {
      this.bucket = new GridFSBucket(mongoose.connection.db, {
        bucketName: 'pdfs'
      });
    } else {
      mongoose.connection.once('open', () => {
        this.bucket = new GridFSBucket(mongoose.connection.db, {
          bucketName: 'pdfs'
        });
      });
    }
  }

  async uploadFile(fileBuffer, fileName, metadata = {}) {
    if (!this.bucket) {
      throw new Error('GridFS bucket not initialized');
    }

    return new Promise((resolve, reject) => {
      const uploadStream = this.bucket.openUploadStream(fileName, {
        metadata: {
          ...metadata,
          uploadDate: new Date(),
          contentType: 'application/pdf'
        }
      });

      uploadStream.on('finish', () => {
        resolve({
          id: uploadStream.id.toString(),
          fileName: fileName,
          metadata: uploadStream.metadata
        });
      });

      uploadStream.on('error', reject);
      uploadStream.end(fileBuffer);
    });
  }

  async getFile(fileId) {
    if (!this.bucket) {
      throw new Error('GridFS bucket not initialized');
    }

    try {
      const files = await this.bucket.find({ 
        'metadata.fileId': fileId 
      }).toArray();
      
      if (!files || files.length === 0) {
        throw new Error('File not found');
      }

      return files[0];
    } catch (error) {
      throw new Error(`Failed to get file: ${error.message}`);
    }
  }

  async downloadFile(fileId) {
    if (!this.bucket) {
      throw new Error('GridFS bucket not initialized');
    }

    const file = await this.getFile(fileId);
    const downloadStream = this.bucket.openDownloadStream(file._id);
    
    return new Promise((resolve, reject) => {
      const chunks = [];
      
      downloadStream.on('data', (chunk) => {
        chunks.push(chunk);
      });
      
      downloadStream.on('end', () => {
        resolve(Buffer.concat(chunks));
      });
      
      downloadStream.on('error', reject);
    });
  }

  async deleteFile(fileId) {
    if (!this.bucket) {
      throw new Error('GridFS bucket not initialized');
    }

    try {
      const file = await this.getFile(fileId);
      await this.bucket.delete(file._id);
      return { success: true, message: 'File deleted successfully' };
    } catch (error) {
      throw new Error(`Failed to delete file: ${error.message}`);
    }
  }

  async extractTextFromPdf(fileBuffer) {
    try {
      const pdfData = await pdfParse(fileBuffer);
      return {
        text: pdfData.text,
        numPages: pdfData.numpages,
        info: pdfData.info,
        metadata: pdfData.metadata
      };
    } catch (error) {
      throw new Error(`Failed to extract text from PDF: ${error.message}`);
    }
  }

  async getFileStream(fileId) {
    if (!this.bucket) {
      throw new Error('GridFS bucket not initialized');
    }

    const file = await this.getFile(fileId);
    return this.bucket.openDownloadStream(file._id);
  }

  async getFileMetadata(fileId) {
    const file = await this.getFile(fileId);
    return {
      id: file._id.toString(),
      filename: file.filename,
      uploadDate: file.uploadDate,
      length: file.length,
      metadata: file.metadata
    };
  }

  async listFiles(query = {}, options = {}) {
    if (!this.bucket) {
      throw new Error('GridFS bucket not initialized');
    }

    const { skip = 0, limit = 10, sort = { uploadDate: -1 } } = options;
    
    try {
      const files = await this.bucket
        .find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .toArray();
      
      const totalCount = await this.bucket.find(query).count();
      
      return {
        files: files.map(file => ({
          id: file._id.toString(),
          filename: file.filename,
          uploadDate: file.uploadDate,
          length: file.length,
          metadata: file.metadata
        })),
        totalCount,
        currentPage: Math.floor(skip / limit) + 1,
        totalPages: Math.ceil(totalCount / limit)
      };
    } catch (error) {
      throw new Error(`Failed to list files: ${error.message}`);
    }
  }

  // Alternative local storage method (if GridFS is not preferred)
  async saveFileLocally(fileBuffer, fileName, fileId) {
    const uploadsDir = path.join(__dirname, '../../uploads');
    
    // Create uploads directory if it doesn't exist
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const filePath = path.join(uploadsDir, `${fileId}_${fileName}`);
    
    try {
      await fs.promises.writeFile(filePath, fileBuffer);
      return {
        id: fileId,
        fileName: fileName,
        filePath: filePath,
        size: fileBuffer.length
      };
    } catch (error) {
      throw new Error(`Failed to save file locally: ${error.message}`);
    }
  }

  async readLocalFile(fileId, fileName) {
    const filePath = path.join(__dirname, '../../uploads', `${fileId}_${fileName}`);
    
    try {
      const fileBuffer = await fs.promises.readFile(filePath);
      return fileBuffer;
    } catch (error) {
      throw new Error(`Failed to read local file: ${error.message}`);
    }
  }

  async deleteLocalFile(fileId, fileName) {
    const filePath = path.join(__dirname, '../../uploads', `${fileId}_${fileName}`);
    
    try {
      await fs.promises.unlink(filePath);
      return { success: true, message: 'File deleted successfully' };
    } catch (error) {
      throw new Error(`Failed to delete local file: ${error.message}`);
    }
  }
}

export default new FileService();