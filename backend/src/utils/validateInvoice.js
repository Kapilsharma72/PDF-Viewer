import Joi from 'joi';

const lineItemSchema = Joi.object({
  description: Joi.string().allow(''),
  unitPrice: Joi.number().min(0),
  quantity: Joi.number().min(0),
  total: Joi.number().min(0)
});

const invoiceSchema = Joi.object({
  fileId: Joi.string().required(),
  fileName: Joi.string().required(),
  fileUrl: Joi.string().allow(''),
  vendor: Joi.object({
    name: Joi.string().allow(''),
    address: Joi.string().allow(''),
    taxId: Joi.string().allow('')
  }),
  invoice: Joi.object({
    number: Joi.string().allow(''),
    date: Joi.string().allow(''),
    currency: Joi.string().allow(''),
    subtotal: Joi.number().min(0),
    taxPercent: Joi.number().min(0).max(100),
    total: Joi.number().min(0),
    poNumber: Joi.string().allow(''),
    poDate: Joi.string().allow(''),
    lineItems: Joi.array().items(lineItemSchema)
  }),
  extractedBy: Joi.object({
    model: Joi.string(),
    timestamp: Joi.date()
  })
});

export const validateInvoice = (data) => {
  return invoiceSchema.validate(data);
};