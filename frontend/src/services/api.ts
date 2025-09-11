import axios from 'axios';
import { Invoice } from '../types/invoice';

// Get API URL with fallback
const getApiUrl = (): string => {
  // Check if we're in a Vite environment
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return import.meta.env.VITE_API_URL || 'http://localhost:5000';
  }
  
  // Fallback for non-Vite environments
  return process.env.VITE_API_URL || 'http://localhost:5000';
};

const API_URL = getApiUrl();

console.log('API URL configured:', API_URL);

const api = axios.create({
  baseURL: API_URL,
  timeout: 300000, // 5 minutes timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    console.log(`Making ${config.method?.toUpperCase()} request to:`, config.url);
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.status, response.statusText);
    return response;
  },
  (error) => {
    console.error('API Error:', {
      message: error.message,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      url: error.config?.url,
      method: error.config?.method
    });
    
    // Handle specific error cases
    if (error.code === 'ECONNREFUSED') {
      console.error('Connection refused - is the backend server running?');
      throw new Error('Backend server is not responding. Please check if it\'s running on port 5000.');
    }
    
    if (error.code === 'ECONNRESET') {
      console.error('Connection reset - server may have closed the connection');
      throw new Error('Connection lost. Please try again.');
    }
    
    if (error.response?.status === 404) {
      throw new Error('Resource not found');
    }
    
    if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.');
    }
    
    return Promise.reject(error);
  }
);

// Upload PDF
export const uploadPdf = async (formData: FormData) => {
  try {
    console.log('Uploading PDF...');
    
    // Check if FormData contains file
    const file = formData.get('pdf') as File;
    if (!file) {
      throw new Error('No file provided');
    }
    
    console.log('File to upload:', {
      name: file.name,
      size: file.size,
      type: file.type
    });

    const response = await api.post('/api/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 300000, // 5 minutes for file upload
    });
    
    console.log('Upload successful:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('Upload PDF error:', error);
    
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    
    throw new Error(error.message || 'Failed to upload PDF');
  }
};

// Extract data from PDF
export const extractData = async (data: { fileId: string; model: 'gemini' | 'groq' }) => {
  try {
    console.log('Extracting data with:', data);
    
    const response = await api.post('/api/extract', data);
    console.log('Extraction successful:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('Extract data error:', error);
    
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    
    throw new Error(error.message || 'Failed to extract data');
  }
};

// Invoice CRUD operations
export const saveInvoice = async (invoice: Invoice) => {
  try {
    console.log('Saving invoice:', invoice);
    
    const response = await api.post('/api/invoices', invoice);
    console.log('Invoice saved:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('Save invoice error:', error);
    
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    
    throw new Error(error.message || 'Failed to save invoice');
  }
};

export const getInvoices = async (params: { q?: string; page?: number; limit?: number }) => {
  try {
    console.log('Fetching invoices with params:', params);
    
    const response = await api.get('/api/invoices', { params });
    console.log('Invoices fetched:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('Get invoices error:', error);
    
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    
    throw new Error(error.message || 'Failed to fetch invoices');
  }
};

export const getInvoiceById = async (id: string) => {
  try {
    console.log('Fetching invoice by ID:', id);
    
    const response = await api.get(`/api/invoices/${id}`);
    console.log('Invoice fetched:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('Get invoice by ID error:', error);
    
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    
    throw new Error(error.message || 'Failed to fetch invoice');
  }
};

export const updateInvoice = async (id: string, invoice: Invoice) => {
  try {
    console.log('Updating invoice:', id, invoice);
    
    const response = await api.put(`/api/invoices/${id}`, invoice);
    console.log('Invoice updated:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('Update invoice error:', error);
    
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    
    throw new Error(error.message || 'Failed to update invoice');
  }
};

export const deleteInvoice = async (id: string) => {
  try {
    console.log('Deleting invoice:', id);
    
    const response = await api.delete(`/api/invoices/${id}`);
    console.log('Invoice deleted:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('Delete invoice error:', error);
    
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    
    throw new Error(error.message || 'Failed to delete invoice');
  }
};

// Test connection
export const testConnection = async () => {
  try {
    console.log('Testing connection to:', `${API_URL}/health`);
    
    const response = await api.get('/health');
    console.log('Connection test successful:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('Connection test failed:', error);
    throw error;
  }
};

export default api;