import express from 'express';
import {
  saveInvoiceRecord,
  findInvoicesBySearchQuery,
  getInvoiceById,
  updateInvoiceById,
  deleteInvoiceById
} from '../controllers/invoiceController.js';

const router = express.Router();

router.post('/', saveInvoiceRecord);
router.get('/', findInvoicesBySearchQuery);
router.get('/:id', getInvoiceById);
router.put('/:id', updateInvoiceById);
router.delete('/:id', deleteInvoiceById);

export default router;