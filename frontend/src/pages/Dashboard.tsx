import React, { useState } from 'react';
import { Upload, FileText, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import PdfViewerPanel from '../components/PdfViewerPanel';
import InvoiceForm from '../components/InvoiceForm';
import ExtractModal from '../components/ExtractModal';
import { Invoice } from '../types/invoice';
import { uploadPdf, extractData, saveInvoice } from '../services/api';

// Helper function to get API URL
const getApiUrl = (): string => {
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return import.meta.env.VITE_API_URL || 'http://localhost:5000';
  }
  return process.env.VITE_API_URL || 'http://localhost:5000';
};

const Dashboard: React.FC = () => {
  const [uploadedFile, setUploadedFile] = useState<{ fileId: string; fileName: string; fileUrl: string } | null>(null);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [extractModalOpen, setExtractModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      toast.error('File size must be less than 25MB');
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('pdf', file);

      const response = await uploadPdf(formData);
      const apiUrl = getApiUrl();
      const fileUrl = `${apiUrl}/api/upload/${response.fileId}`;
      
      setUploadedFile({
        fileId: response.fileId,
        fileName: response.fileName,
        fileUrl
      });

      toast.success('PDF uploaded successfully!');
    } catch (error) {
      toast.error('Failed to upload PDF');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleExtract = async (model: 'gemini' | 'groq') => {
    if (!uploadedFile) return;

    try {
      setLoading(true);
      const response = await extractData({
        fileId: uploadedFile.fileId,
        model
      });

      const extractedInvoice: Invoice = {
        fileId: uploadedFile.fileId,
        fileName: uploadedFile.fileName,
        fileUrl: uploadedFile.fileUrl,
        vendor: response.extractedData.vendor || {
          name: '',
          address: '',
          taxId: ''
        },
        invoice: response.extractedData.invoice || {
          number: '',
          date: '',
          currency: 'USD',
          subtotal: 0,
          taxPercent: 0,
          total: 0,
          poNumber: '',
          poDate: '',
          lineItems: []
        },
        extractedBy: {
          model,
          timestamp: new Date()
        }
      };

      setInvoice(extractedInvoice);
      toast.success('Data extracted successfully!');
    } catch (error) {
      toast.error('Failed to extract data');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveInvoice = async (invoiceData: Invoice) => {
    try {
      await saveInvoice(invoiceData);
      toast.success('Invoice saved to database!');
    } catch (error) {
      toast.error('Failed to save invoice');
      throw error;
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">PDF Review Dashboard</h1>
        <p className="text-gray-400">Upload PDFs, extract data with AI, and manage invoices</p>
      </div>

      {/* Upload Section */}
      {!uploadedFile && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border-2 border-dashed border-gray-700 p-12"
        >
          <div className="text-center">
            <Upload className="w-16 h-16 text-gray-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">Upload PDF Document</h3>
            <p className="text-gray-400 mb-6">Drop your PDF here or click to browse (Max 25MB)</p>
            
            <label className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg cursor-pointer transition-colors">
              <FileText className="w-5 h-5" />
              Choose PDF
              <input
                type="file"
                accept=".pdf"
                onChange={handleFileUpload}
                className="hidden"
                disabled={loading}
              />
            </label>

            {loading && (
              <div className="mt-4 flex items-center justify-center gap-2 text-gray-400">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
                Uploading...
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Main Content */}
      {uploadedFile && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* PDF Viewer */}
          <div>
            <PdfViewerPanel
              fileUrl={uploadedFile.fileUrl}
              fileName={uploadedFile.fileName}
            />
            
            {/* Extract Button */}
            {!invoice && (
              <motion.button
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => setExtractModalOpen(true)}
                disabled={loading}
                className="w-full mt-4 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-lg transition-all disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Extracting...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Extract with AI
                  </>
                )}
              </motion.button>
            )}
          </div>

          {/* Invoice Form */}
          {invoice && (
            <InvoiceForm
              invoice={invoice}
              onSave={handleSaveInvoice}
              isEditing={false}
            />
          )}
        </div>
      )}

      {/* Extract Modal */}
      <ExtractModal
        isOpen={extractModalOpen}
        onClose={() => setExtractModalOpen(false)}
        onExtract={handleExtract}
      />
    </div>
  );
};

export default Dashboard;