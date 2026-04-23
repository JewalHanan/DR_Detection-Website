import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useScans } from '../hooks/useScans';
import { getImageUrl } from '../services/api';
import ScanCard from '../components/ScanCard';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  ScanLine,
  Activity,
  Clock,
  ArrowRight,
  Eye,
  Plus,
  TrendingUp,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const { scans, loading, fetchScans } = useScans();
  const [lastScan, setLastScan] = useState(null);

  useEffect(() => {
    fetchScans({ limit: 5, sort: 'newest' });
  }, [fetchScans]);

  useEffect(() => {
    if (scans.length > 0) {
      setLastScan(scans[0]);
    }
  }, [scans]);

  const totalScans = scans.length;
  const firstName = user?.full_name?.split(' ')[0] || 'there';

  if (loading && scans.length === 0) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading your dashboard..." />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-surface-alt">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-text">
            Hello, {firstName} 👋
          </h1>
          <p className="text-text-secondary mt-1">
            Welcome to your retinal screening dashboard
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {/* Total Scans */}
          <div className="bg-white rounded-2xl border border-border p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-text-muted">Total Scans</p>
                <p className="text-3xl font-bold text-text mt-1">{totalScans}</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-primary-50 flex items-center justify-center">
                <Activity className="w-6 h-6 text-primary" />
              </div>
            </div>
          </div>

          {/* Last Scan Result */}
          <div className="bg-white rounded-2xl border border-border p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-text-muted">Last Result</p>
                {lastScan ? (
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-bold ${
                        lastScan.prediction === 'DR'
                          ? 'bg-danger-50 text-danger'
                          : 'bg-success-50 text-success'
                      }`}
                    >
                      {lastScan.prediction === 'DR' ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle className="w-3.5 h-3.5" />
                      )}
                      {lastScan.prediction === 'DR' ? 'DR Detected' : 'No DR'}
                    </span>
                  </div>
                ) : (
                  <p className="text-lg text-text-muted mt-1">No scans yet</p>
                )}
              </div>
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center">
                <Eye className="w-6 h-6 text-indigo-600" />
              </div>
            </div>
          </div>

          {/* Quick Scan */}
          <Link
            to="/scan"
            className="bg-primary hover:bg-primary-dark rounded-2xl p-6 text-white transition-all hover:shadow-xl hover:shadow-primary/20 group"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-200">Ready to Scan?</p>
                <p className="text-xl font-bold mt-1">Quick Scan</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center group-hover:bg-white/20 transition-colors">
                <Plus className="w-6 h-6" />
              </div>
            </div>
          </Link>
        </div>

        {/* Recent Scans */}
        <div className="bg-white rounded-2xl border border-border shadow-sm">
          <div className="flex items-center justify-between px-6 py-5 border-b border-border">
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-text-muted" />
              <h2 className="text-lg font-bold text-text">Recent Scans</h2>
            </div>
            {totalScans > 0 && (
              <Link
                to="/history"
                className="text-sm font-medium text-primary hover:text-primary-dark flex items-center gap-1 transition-colors"
              >
                View All
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>

          {totalScans === 0 ? (
            /* Empty state */
            <div className="text-center py-16 px-4">
              <div className="w-20 h-20 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-6">
                <ScanLine className="w-10 h-10 text-primary/50" />
              </div>
              <h3 className="text-xl font-bold text-text mb-2">
                No Scans Yet
              </h3>
              <p className="text-text-secondary max-w-sm mx-auto mb-6">
                Upload your first retinal fundus image to get started with AI-powered screening
              </p>
              <Link
                to="/scan"
                className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white font-semibold px-6 py-3 rounded-xl transition-colors shadow-sm"
              >
                <ScanLine className="w-5 h-5" />
                Start Your First Scan
              </Link>
            </div>
          ) : (
            <div className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                {scans.slice(0, 5).map((scan) => (
                  <ScanCard
                    key={scan.id}
                    scan={scan}
                    compact
                    onClick={() => {}}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
