import axios from 'axios';
import { Invoice } from '../types/invoice';

const API_URL = '';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Upload PDF
export const uploadPdf = async (formData: FormData) => {
  const response = await api.post('/api/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

// Extract data from PDF
export const extractData = async (data: { fileId: string; model: 'gemini' | 'groq' }) => {
  const response = await api.post('/api/extract', data);
  return response.data;
};

// Invoice CRUD operations
export const saveInvoice = async (invoice: Invoice) => {
  const response = await api.post('/api/invoices', invoice);
  return response.data;
};

export const getInvoices = async (params: { q?: string; page?: number; limit?: number }) => {
  const response = await api.get('/api/invoices', { params });
  return response.data;
};

export const getInvoiceById = async (id: string) => {
  const response = await api.get(`/api/invoices/${id}`);
  return response.data;
};

export const updateInvoice = async (id: string, invoice: Invoice) => {
  const response = await api.put(`/api/invoices/${id}`, invoice);
  return response.data;
};

export const deleteInvoice = async (id: string) => {
  const response = await api.delete(`/api/invoices/${id}`);
  return response.data;
};

export default api;