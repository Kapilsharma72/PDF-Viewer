import React, { useState, useEffect } from 'react';
import { Save, Plus, Trash2, DollarSign } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Invoice, LineItem } from '../types/invoice';

interface InvoiceFormProps {
  invoice?: Invoice | null;
  onSave: (invoice: Invoice) => Promise<void>;
  isEditing?: boolean;
}

const InvoiceForm: React.FC<InvoiceFormProps> = ({ 
  invoice, 
  onSave, 
  isEditing = false 
}) => {
  const [formData, setFormData] = useState<Invoice>({
    fileId: '',
    fileName: '',
    fileUrl: '',
    vendor: {
      name: '',
      address: '',
      taxId: ''
    },
    invoice: {
      number: '',
      date: '',
      currency: 'USD',
      subtotal: 0,
      taxPercent: 0,
      total: 0,
      poNumber: '',
      poDate: '',
      lineItems: []
    }
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (invoice) {
      setFormData({
        ...invoice,
        vendor: {
          name: invoice.vendor?.name || '',
          address: invoice.vendor?.address || '',
          taxId: invoice.vendor?.taxId || ''
        },
        invoice: {
          number: invoice.invoice?.number || '',
          date: invoice.invoice?.date || '',
          currency: invoice.invoice?.currency || 'USD',
          subtotal: invoice.invoice?.subtotal || 0,
          taxPercent: invoice.invoice?.taxPercent || 0,
          total: invoice.invoice?.total || 0,
          poNumber: invoice.invoice?.poNumber || '',
          poDate: invoice.invoice?.poDate || '',
          lineItems: invoice.invoice?.lineItems || []
        }
      });
    }
  }, [invoice]);

  const handleVendorChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      vendor: {
        ...prev.vendor,
        [field]: value
      }
    }));
  };

  const handleInvoiceChange = (field: string, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      invoice: {
        ...prev.invoice,
        [field]: value
      }
    }));

    // Auto-calculate total when subtotal or tax changes
    if (field === 'subtotal' || field === 'taxPercent') {
      setTimeout(() => calculateTotal(), 0);
    }
  };

  const handleLineItemChange = (index: number, field: string, value: string | number) => {
    const updatedLineItems = [...formData.invoice.lineItems];
    updatedLineItems[index] = {
      ...updatedLineItems[index],
      [field]: value
    };

    // Auto-calculate line item total
    if (field === 'unitPrice' || field === 'quantity') {
      const unitPrice = field === 'unitPrice' ? Number(value) : updatedLineItems[index].unitPrice;
      const quantity = field === 'quantity' ? Number(value) : updatedLineItems[index].quantity;
      updatedLineItems[index].total = unitPrice * quantity;
    }

    setFormData(prev => ({
      ...prev,
      invoice: {
        ...prev.invoice,
        lineItems: updatedLineItems
      }
    }));

    // Recalculate subtotal and total
    setTimeout(() => {
      calculateSubtotal();
      calculateTotal();
    }, 0);
  };

  const addLineItem = () => {
    const newLineItem: LineItem = {
      description: '',
      unitPrice: 0,
      quantity: 0,
      total: 0
    };

    setFormData(prev => ({
      ...prev,
      invoice: {
        ...prev.invoice,
        lineItems: [...prev.invoice.lineItems, newLineItem]
      }
    }));
  };

  const removeLineItem = (index: number) => {
    const updatedLineItems = formData.invoice.lineItems.filter((_, i) => i !== index);
    
    setFormData(prev => ({
      ...prev,
      invoice: {
        ...prev.invoice,
        lineItems: updatedLineItems
      }
    }));

    // Recalculate totals
    setTimeout(() => {
      calculateSubtotal();
      calculateTotal();
    }, 0);
  };

  const calculateSubtotal = () => {
    const subtotal = formData.invoice.lineItems.reduce((sum, item) => sum + item.total, 0);
    
    setFormData(prev => ({
      ...prev,
      invoice: {
        ...prev.invoice,
        subtotal
      }
    }));
  };

  const calculateTotal = () => {
    const subtotal = formData.invoice.subtotal;
    const taxAmount = subtotal * (formData.invoice.taxPercent / 100);
    const total = subtotal + taxAmount;

    setFormData(prev => ({
      ...prev,
      invoice: {
        ...prev.invoice,
        total
      }
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setSaving(true);
      await onSave(formData);
      
      if (!isEditing) {
        toast.success('Invoice saved successfully!');
      }
    } catch (error) {
      console.error('Save error:', error);
      toast.error('Failed to save invoice');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 overflow-hidden"
    >
      <div className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 p-6 border-b border-gray-700">
        <h2 className="text-2xl font-bold text-white">
          {isEditing ? 'Edit Invoice' : 'Invoice Details'}
        </h2>
        <p className="text-gray-300 mt-1">
          {isEditing ? 'Modify the extracted data' : 'Review and save extracted data'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-6">
        {/* Vendor Information */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-300 mb-4 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-blue-400" />
            Vendor Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Vendor Name
              </label>
              <input
                type="text"
                value={formData.vendor.name}
                onChange={(e) => handleVendorChange('name', e.target.value)}
                className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                placeholder="Enter vendor address"
              />
            </div>
          </div>
        </div>

        {/* Invoice Information */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-300 mb-4">Invoice Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Invoice Number
              </label>
              <input
                type="text"
                value={formData.invoice.number}
                onChange={(e) => handleInvoiceChange('number', e.target.value)}
                className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                placeholder="INV-001"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Invoice Date
              </label>
              <input
                type="date"
                value={formData.invoice.date}
                onChange={(e) => handleInvoiceChange('date', e.target.value)}
                className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Currency
              </label>
              <select
                value={formData.invoice.currency}
                onChange={(e) => handleInvoiceChange('currency', e.target.value)}
                className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="CAD">CAD</option>
                <option value="AUD">AUD</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                PO Number
              </label>
              <input
                type="text"
                value={formData.invoice.poNumber}
                onChange={(e) => handleInvoiceChange('poNumber', e.target.value)}
                className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                placeholder="PO-001"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                PO Date
              </label>
              <input
                type="date"
                value={formData.invoice.poDate}
                onChange={(e) => handleInvoiceChange('poDate', e.target.value)}
                className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Tax Percent (%)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={formData.invoice.taxPercent}
                onChange={(e) => handleInvoiceChange('taxPercent', parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                placeholder="10.00"
              />
            </div>
          </div>
        </div>

        {/* Line Items */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-300">Line Items</h3>
            <button
              type="button"
              onClick={addLineItem}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Item
            </button>
          </div>

          {formData.invoice.lineItems.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No line items added yet</p>
              <button
                type="button"
                onClick={addLineItem}
                className="mt-2 text-blue-400 hover:text-blue-300 transition-colors"
              >
                Add your first line item
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {formData.invoice.lineItems.map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gray-700/30 rounded-lg p-4"
                >
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-400 mb-1">
                        Description
                      </label>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => handleLineItemChange(index, 'description', e.target.value)}
                        className="w-full px-3 py-2 bg-gray-600/50 border border-gray-500 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                        placeholder="Item description"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">
                        Quantity
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.quantity}
                        onChange={(e) => handleLineItemChange(index, 'quantity', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 bg-gray-600/50 border border-gray-500 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">
                        Unit Price
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.unitPrice}
                        onChange={(e) => handleLineItemChange(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 bg-gray-600/50 border border-gray-500 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                        placeholder="0.00"
                      />
                    </div>
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-400 mb-1">
                          Total
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={item.total}
                          readOnly
                          className="w-full px-3 py-2 bg-gray-600/30 border border-gray-500 rounded-lg text-gray-300 cursor-not-allowed"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLineItem(index)}
                        className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg transition-colors"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Totals Summary */}
        <div className="mb-8">
          <div className="bg-gray-700/30 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-300 mb-4">Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-gray-400">
                <span>Subtotal:</span>
                <span className="font-medium">
                  {formData.invoice.currency} {formData.invoice.subtotal.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Tax ({formData.invoice.taxPercent}%):</span>
                <span className="font-medium">
                  {formData.invoice.currency} {(formData.invoice.subtotal * (formData.invoice.taxPercent / 100)).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-white text-xl font-bold pt-3 border-t border-gray-600">
                <span>Total:</span>
                <span>
                  {formData.invoice.currency} {formData.invoice.total.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-4">
          <button
            type="button"
            onClick={() => window.history.back()}
            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                {isEditing ? 'Update Invoice' : 'Save Invoice'}
              </>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );
};

export default InvoiceForm;