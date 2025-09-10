import express from 'express';
import { extractInvoiceUsingAI } from '../controllers/extractController.js';

const router = express.Router();

router.post('/', extractInvoiceUsingAI);

export default router;