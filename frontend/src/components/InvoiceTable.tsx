import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Edit, Trash2, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Invoice } from '../types/invoice';

interface InvoiceTableProps {
  invoices: Invoice[];
  onDelete: (id: string) => void;
  loading?: boolean;
}

const InvoiceTable: React.FC<InvoiceTableProps> = ({ invoices, onDelete, loading = false }) => {
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (invoices.length === 0) {
    return (
      <div className="text-center py-12">
        <FileText className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-400">No invoices found</h3>
        <p className="text-gray-500 mt-2">Start by uploading and extracting PDF documents</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-gray-700">
      <table className="w-full">
        <thead className="bg-gray-800/50">
          <tr>
            <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
              Invoice #
            </th>
            <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
              Vendor
            </th>
            <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
              Date
            </th>
            <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
              Total
            </th>
            <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
              Status
            </th>
            <th className="px-6 py-4 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-gray-800/30 divide-y divide-gray-700">
          {invoices.map((invoice, index) => (
            <motion.tr
              key={invoice._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="hover:bg-gray-700/30 transition-colors"
            >
              <td className="px-6 py-4 whitespace-nowrap">
                <span className="text-white font-medium">{invoice.invoice.number || 'N/A'}</span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className="text-gray-300">{invoice.vendor.name || 'Unknown'}</span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className="text-gray-300">
                  {invoice.invoice.date ? format(new Date(invoice.invoice.date), 'MMM dd, yyyy') : 'N/A'}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className="text-white font-semibold">
                  {invoice.invoice.currency} {invoice.invoice.total?.toFixed(2) || '0.00'}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className="px-2 py-1 text-xs rounded-full bg-green-500/20 text-green-400">
                  Processed
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-right">
                <div className="flex items-center justify-end gap-2">
                  <button
                    onClick={() => navigate(`/invoices/${invoice._id}`)}
                    className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
                    title="View"
                  >
                    <Eye className="w-4 h-4 text-gray-400" />
                  </button>
                  <button
                    onClick={() => navigate(`/invoices/${invoice._id}?edit=true`)}
                    className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Edit className="w-4 h-4 text-blue-400" />
                  </button>
                  <button
                    onClick={() => onDelete(invoice._id!)}
                    className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </button>
                </div>
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default InvoiceTable;