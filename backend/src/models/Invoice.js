import mongoose from 'mongoose';

const LineItemSchema = new mongoose.Schema({
  description: String,
  unitPrice: Number,
  quantity: Number,
  total: Number
});

const InvoiceSchema = new mongoose.Schema({
  fileId: { type: String, required: true },
  fileName: { type: String, required: true },
  fileUrl: String,
  vendor: {
    name: String,
    address: String,
    taxId: String
  },
  invoice: {
    number: { type: String, index: true },
    date: String,
    currency: String,
    subtotal: Number,
    taxPercent: Number,
    total: Number,
    poNumber: String,
    poDate: String,
    lineItems: [LineItemSchema]
  },
  extractedBy: {
    model: String,
    timestamp: Date
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

InvoiceSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

export default mongoose.model('Invoice', InvoiceSchema);