import express from 'express';
import { upload, uploadPdfAndSave, getFile } from '../controllers/uploadController.js';

const router = express.Router();

router.post('/', upload.single('pdf'), uploadPdfAndSave);
router.get('/:fileId', getFile);

export default router;