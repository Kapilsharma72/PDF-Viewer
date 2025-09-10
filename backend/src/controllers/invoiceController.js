import Invoice from '../models/Invoice.js';
import { validateInvoice } from '../utils/validateInvoice.js';

export const saveInvoiceRecord = async (req, res, next) => {
  try {
    const { error } = validateInvoice(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const invoice = new Invoice(req.body);
    await invoice.save();

    res.status(201).json({
      success: true,
      message: 'Invoice saved successfully',
      invoice
    });
  } catch (error) {
    next(error);
  }
};

export const findInvoicesBySearchQuery = async (req, res, next) => {
  try {
    const { q, page = 1, limit = 10 } = req.query;
    const query = {};

    if (q) {
      query.$or = [
        { 'vendor.name': { $regex: q, $options: 'i' } },
        { 'invoice.number': { $regex: q, $options: 'i' } }
      ];
    }

    const total = await Invoice.countDocuments(query);
    const invoices = await Invoice.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    res.json({
      success: true,
      invoices,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: limit
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getInvoiceById = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    res.json({
      success: true,
      invoice
    });
  } catch (error) {
    next(error);
  }
};

export const updateInvoiceById = async (req, res, next) => {
  try {
    const { error } = validateInvoice(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const invoice = await Invoice.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    res.json({
      success: true,
      message: 'Invoice updated successfully',
      invoice
    });
  } catch (error) {
    next(error);
  }
};

export const deleteInvoiceById = async (req, res, next) => {
  try {
    const invoice = await Invoice.findByIdAndDelete(req.params.id);
    
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    res.json({
      success: true,
      message: 'Invoice deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};