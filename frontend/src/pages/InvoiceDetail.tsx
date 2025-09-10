import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Edit2, Trash2, Download } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import PdfViewerPanel from '../components/PdfViewerPanel';
import InvoiceForm from '../components/InvoiceForm';
import { Invoice } from '../types/invoice';
import { getInvoiceById, updateInvoice, deleteInvoice } from '../services/api';

const InvoiceDetail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEditing = searchParams.get('edit') === 'true';
  
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(isEditing);

  useEffect(() => {
    if (id) {
      fetchInvoice();
    }
  }, [id]);

  const fetchInvoice = async () => {
    try {
      setLoading(true);
      const response = await getInvoiceById(id!);
      setInvoice(response.invoice);
    } catch (error) {
      toast.error('Failed to fetch invoice');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (updatedInvoice: Invoice) => {
    try {
      await updateInvoice(id!, updatedInvoice);
      toast.success('Invoice updated successfully');
      setEditMode(false);
      fetchInvoice();
    } catch (error) {
      toast.error('Failed to update invoice');
      throw error;
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this invoice?')) return;

    try {
      await deleteInvoice(id!);
      toast.success('Invoice deleted successfully');
      navigate('/invoices');
    } catch (error) {
      toast.error('Failed to delete invoice');
      console.error(error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-semibold text-gray-400">Invoice not found</h3>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/invoices')}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-400" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-white">
              Invoice #{invoice.invoice.number || 'N/A'}
            </h1>
            <p className="text-gray-400">
              {invoice.vendor.name || 'Unknown Vendor'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {!editMode && (
            <>
              <button
                onClick={() => setEditMode(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
              >
                <Edit2 className="w-4 h-4" />
                Edit
              </button>
              <button
                onClick={handleDelete}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </>
          )}
          <button className="p-2 hover:bg-gray-700 rounded-lg transition-colors">
            <Download className="w-5 h-5 text-gray-400" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* PDF Viewer */}
        <PdfViewerPanel
          fileUrl={invoice.fileUrl || `${import.meta.env.VITE_API_URL}/api/upload/${invoice.fileId}`}
          fileName={invoice.fileName}
        />

        {/* Invoice Details/Form */}
        {editMode ? (
          <InvoiceForm
            invoice={invoice}
            onSave={handleUpdate}
            isEditing={true}
          />
        ) : (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-6"
          >
            <h2 className="text-2xl font-bold text-white mb-6">Invoice Details</h2>
            
            {/* Vendor Info */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-300 mb-3">Vendor Information</h3>
              <div className="space-y-2">
                <p className="text-gray-400">
                  <span className="font-medium">Name:</span> {invoice.vendor.name || 'N/A'}
                </p>
                <p className="text-gray-400">
                  <span className="font-medium">Address:</span> {invoice.vendor.address || 'N/A'}
                </p>
                <p className="text-gray-400">
                  <span className="font-medium">Tax ID:</span> {invoice.vendor.taxId || 'N/A'}
                </p>
              </div>
            </div>

            {/* Invoice Info */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-300 mb-3">Invoice Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <p className="text-gray-400">
                  <span className="font-medium">Number:</span> {invoice.invoice.number || 'N/A'}
                </p>
                <p className="text-gray-400">
                  <span className="font-medium">Date:</span> {invoice.invoice.date || 'N/A'}
                </p>
                <p className="text-gray-400">
                  <span className="font-medium">PO Number:</span> {invoice.invoice.poNumber || 'N/A'}
                </p>
                <p className="text-gray-400">
                  <span className="font-medium">PO Date:</span> {invoice.invoice.poDate || 'N/A'}
                </p>
              </div>
            </div>

            {/* Line Items */}
            {invoice.invoice.lineItems && invoice.invoice.lineItems.length > 0 && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-300 mb-3">Line Items</h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b border-gray-700">
                      <tr>
                        <th className="text-left py-2 text-gray-400">Description</th>
                        <th className="text-right py-2 text-gray-400">Qty</th>
                        <th className="text-right py-2 text-gray-400">Price</th>
                        <th className="text-right py-2 text-gray-400">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoice.invoice.lineItems.map((item, index) => (
                        <tr key={index} className="border-b border-gray-700/50">
                          <td className="py-2 text-gray-300">{item.description}</td>
                          <td className="py-2 text-right text-gray-300">{item.quantity}</td>
                          <td className="py-2 text-right text-gray-300">
                            ${item.unitPrice.toFixed(2)}
                          </td>
                          <td className="py-2 text-right text-gray-300">
                            ${item.total.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Totals */}
            <div className="border-t border-gray-700 pt-4">
              <div className="flex justify-end">
                <div className="w-64 space-y-2">
                  <div className="flex justify-between text-gray-400">
                    <span>Subtotal:</span>
                    <span>${(invoice.invoice.subtotal || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-400">
                    <span>Tax ({invoice.invoice.taxPercent || 0}%):</span>
                    <span>
                      ${((invoice.invoice.subtotal || 0) * ((invoice.invoice.taxPercent || 0) / 100)).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-white text-lg font-semibold pt-2 border-t border-gray-700">
                    <span>Total:</span>
                    <span>{invoice.invoice.currency} {(invoice.invoice.total || 0).toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default InvoiceDetail;