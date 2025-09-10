import { useState, useEffect } from 'react';
import { Invoice } from '../types/invoice';
import { getInvoices, deleteInvoice as deleteInvoiceApi } from '../services/api';
import toast from 'react-hot-toast';

export const useInvoiceApi = (initialQuery?: string) => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState(initialQuery || '');

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const response = await getInvoices({
        q: searchQuery,
        page: currentPage,
        limit: 10
      });
      setInvoices(response.invoices);
      setTotalPages(response.pagination.totalPages);
    } catch (error) {
      toast.error('Failed to fetch invoices');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const deleteInvoice = async (id: string) => {
    if (!confirm('Are you sure you want to delete this invoice?')) return;

    try {
      await deleteInvoiceApi(id);
      toast.success('Invoice deleted successfully');
      await fetchInvoices();
    } catch (error) {
      toast.error('Failed to delete invoice');
      console.error(error);
    }
  };

  const search = (query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  const goToPage = (page: number) => {
    setCurrentPage(page);
  };

  useEffect(() => {
    fetchInvoices();
  }, [currentPage, searchQuery]);

  return {
    invoices,
    loading,
    currentPage,
    totalPages,
    searchQuery,
    search,
    goToPage,
    deleteInvoice,
    refresh: fetchInvoices
  };
};
