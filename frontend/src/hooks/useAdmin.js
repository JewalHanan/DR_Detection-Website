import { useState, useCallback } from 'react';
import { adminAPI } from '../services/api';

export function useAdmin() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [allScans, setAllScans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminAPI.getStats();
      setStats(res.data);
      return res.data;
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to fetch stats');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchUsers = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminAPI.getUsers(params);
      setUsers(Array.isArray(res.data) ? res.data : res.data.users || []);
      return res.data;
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to fetch users');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAllScans = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminAPI.getAllScans(params);
      const data = res.data;
      setAllScans(Array.isArray(data) ? data : data.scans || data.items || []);
      return data;
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to fetch scans');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    stats,
    users,
    allScans,
    loading,
    error,
    fetchStats,
    fetchUsers,
    fetchAllScans,
  };
}
