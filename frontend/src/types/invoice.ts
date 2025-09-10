export interface LineItem {
  description: string;
  unitPrice: number;
  quantity: number;
  total: number;
}

export interface Vendor {
  name: string;
  address: string;
  taxId: string;
}

export interface InvoiceData {
  number: string;
  date: string;
  currency: string;
  subtotal: number;
  taxPercent: number;
  total: number;
  poNumber: string;
  poDate: string;
  lineItems: LineItem[];
}

export interface Invoice {
  _id?: string;
  fileId: string;
  fileName: string;
  fileUrl?: string;
  vendor: Vendor;
  invoice: InvoiceData;
  extractedBy?: {
    model: string;
    timestamp: Date;
  };
  createdAt?: Date;
  updatedAt?: Date;
}