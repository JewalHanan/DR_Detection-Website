import { useState, useCallback } from 'react';
import { scanAPI } from '../services/api';

export function useScans() {
  const [scans, setScans] = useState([]);
  const [currentScan, setCurrentScan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 0,
  });

  const fetchScans = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await scanAPI.getScans(params);
      const data = res.data;
      // Handle both paginated and array responses
      if (Array.isArray(data)) {
        setScans(data);
        setPagination({ page: 1, total: data.length, totalPages: 1 });
      } else {
        setScans(data.scans || data.items || []);
        setPagination({
          page: data.page || 1,
          total: data.total || 0,
          totalPages: data.total_pages || data.pages || 1,
        });
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to fetch scans');
      setScans([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchScan = useCallback(async (id) => {
    setLoading(true);
    setError(null);
    try {
      const res = await scanAPI.getScan(id);
      setCurrentScan(res.data);
      return res.data;
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to fetch scan');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const predict = useCallback(async (file, onProgress) => {
    setLoading(true);
    setError(null);
    try {
      const res = await scanAPI.predict(file, onProgress);
      setCurrentScan(res.data);
      return res.data;
    } catch (err) {
      const message =
        err.response?.data?.detail || 'Failed to analyse image. Please try again.';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteScan = useCallback(async (id) => {
    setError(null);
    try {
      await scanAPI.deleteScan(id);
      setScans((prev) => prev.filter((s) => s.id !== id));
      return true;
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete scan');
      return false;
    }
  }, []);

  return {
    scans,
    currentScan,
    setCurrentScan,
    loading,
    error,
    pagination,
    fetchScans,
    fetchScan,
    predict,
    deleteScan,
  };
}
