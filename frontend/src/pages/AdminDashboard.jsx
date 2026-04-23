import { useEffect, useState } from 'react';
import { useAdmin } from '../hooks/useAdmin';
import { getImageUrl } from '../services/api';
import Modal from '../components/Modal';
import HeatmapViewer from '../components/HeatmapViewer';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  Users,
  Activity,
  AlertTriangle,
  Database,
  TrendingUp,
  Clock,
  Eye,
  Filter,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

export default function AdminDashboard() {
  const {
    stats,
    users,
    allScans,
    loading,
    fetchStats,
    fetchUsers,
    fetchAllScans,
  } = useAdmin();

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'users' | 'scans'
  const [selectedScan, setSelectedScan] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  useEffect(() => {
    fetchStats();
    fetchUsers({ limit: 50 }); // Adjust as needed for real app
    fetchAllScans({ limit: 50 });
  }, [fetchStats, fetchUsers, fetchAllScans]);

  const openScanDetail = (scan) => {
    setSelectedScan(scan);
    setIsDetailModalOpen(true);
  };

  if (loading && !stats) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading admin panel..." />
      </div>
    );
  }

  // Fallback data if API returns empty/null structure
  const displayStats = stats || {
    total_users: 0,
    total_scans: 0,
    dr_detected: 0,
    dr_rate: 0,
  };

  const drRate =
    displayStats.total_scans > 0
      ? Math.round((displayStats.dr_detected / displayStats.total_scans) * 100)
      : 0;

  // Chart data formatting
  const pieData = [
    { name: 'DR Detected', value: displayStats.dr_detected },
    {
      name: 'No DR',
      value: displayStats.total_scans - displayStats.dr_detected,
    },
  ];
  const COLORS = ['#DC2626', '#059669'];

  // Mock data for line chart if backend doesn't provide daily stats yet
  const lineData = [
    { name: 'Day 1', scans: 4 },
    { name: 'Day 2', scans: 7 },
    { name: 'Day 3', scans: 5 },
    { name: 'Day 4', scans: 12 },
    { name: 'Day 5', scans: 8 },
    { name: 'Day 6', scans: 15 },
    { name: 'Day 7', scans: 11 },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-surface-alt">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
              <Database className="w-5 h-5 text-indigo-600" />
            </div>
            <h1 className="text-3xl font-bold text-text">Admin Dashboard</h1>
          </div>
          <p className="text-text-secondary">
            System overview, user management, and global scan statistics
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8 bg-white p-1.5 rounded-xl border border-border inline-flex">
          {['overview', 'users', 'scans'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2.5 rounded-lg text-sm font-medium capitalize transition-colors ${
                activeTab === tab
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-text-secondary hover:text-text hover:bg-surface-alt'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* ─── Tab: Overview ─── */}
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-fade-in">
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: 'Total Users',
                  value: displayStats.total_users,
                  icon: Users,
                  color: 'text-indigo-600',
                  bg: 'bg-indigo-50',
                },
                {
                  label: 'Total Scans',
                  value: displayStats.total_scans,
                  icon: Activity,
                  color: 'text-primary',
                  bg: 'bg-primary-50',
                },
                {
                  label: 'DR Detected',
                  value: displayStats.dr_detected,
                  icon: AlertTriangle,
                  color: 'text-danger',
                  bg: 'bg-danger-50',
                },
                {
                  label: 'Detection Rate',
                  value: `${drRate}%`,
                  icon: TrendingUp,
                  color: 'text-amber-600',
                  bg: 'bg-amber-50',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white rounded-2xl border border-border p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center`}
                    >
                      <stat.icon className={`w-5 h-5 ${stat.color}`} />
                    </div>
                  </div>
                  <p className="text-3xl font-bold text-text mb-1">
                    {stat.value}
                  </p>
                  <p className="text-sm font-medium text-text-muted">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Scan Volume Chart */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-border p-6">
                <h3 className="text-lg font-bold text-text mb-6">
                  Scan Volume (Last 7 Days)
                </h3>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={lineData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#6B7280', fontSize: 12 }}
                        dy={10}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#6B7280', fontSize: 12 }}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '12px',
                          border: 'none',
                          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="scans"
                        stroke="#1E40AF"
                        strokeWidth={3}
                        dot={{ r: 4, fill: '#1E40AF', strokeWidth: 0 }}
                        activeDot={{ r: 6, strokeWidth: 0 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Distribution Chart */}
              <div className="bg-white rounded-2xl border border-border p-6">
                <h3 className="text-lg font-bold text-text mb-6">
                  Result Distribution
                </h3>
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          borderRadius: '12px',
                          border: 'none',
                          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-col gap-3 mt-4">
                  {pieData.map((entry, index) => (
                    <div
                      key={entry.name}
                      className="flex items-center justify-between text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: COLORS[index] }}
                        />
                        <span className="font-medium text-text-secondary">
                          {entry.name}
                        </span>
                      </div>
                      <span className="font-bold text-text">
                        {entry.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── Tab: Users ─── */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-2xl border border-border overflow-hidden animate-fade-in">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-alt border-b border-border text-xs uppercase tracking-wider text-text-muted">
                    <th className="p-4 font-semibold">User</th>
                    <th className="p-4 font-semibold">Email</th>
                    <th className="p-4 font-semibold">Joined Date</th>
                    <th className="p-4 font-semibold">Total Scans</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="p-8 text-center text-text-secondary">
                        No users found.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u.id} className="hover:bg-surface-alt/50 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary font-bold text-xs">
                              {u.full_name?.charAt(0).toUpperCase() ||
                                u.email.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-medium text-text">
                              {u.full_name || 'N/A'}
                            </span>
                          </div>
                        </td>
                        <td className="p-4 text-sm text-text-secondary">
                          {u.email}
                        </td>
                        <td className="p-4 text-sm text-text-secondary">
                          {new Date(u.created_at).toLocaleDateString()}
                        </td>
                        <td className="p-4">
                          <span className="inline-flex items-center justify-center bg-gray-100 text-text font-semibold px-2.5 py-1 rounded text-sm">
                            {u.scans_count || 0}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── Tab: Scans ─── */}
        {activeTab === 'scans' && (
          <div className="bg-white rounded-2xl border border-border overflow-hidden animate-fade-in">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-alt border-b border-border text-xs uppercase tracking-wider text-text-muted">
                    <th className="p-4 font-semibold">Image</th>
                    <th className="p-4 font-semibold">Date & Time</th>
                    <th className="p-4 font-semibold">User ID</th>
                    <th className="p-4 font-semibold">Result</th>
                    <th className="p-4 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {allScans.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="p-8 text-center text-text-secondary">
                        No scans found in the system.
                      </td>
                    </tr>
                  ) : (
                    allScans.map((scan) => (
                      <tr key={scan.id} className="hover:bg-surface-alt/50 transition-colors">
                        <td className="p-4">
                          <div className="w-12 h-9 rounded bg-gray-900 overflow-hidden">
                            {scan.original_image ? (
                              <img
                                src={getImageUrl(scan.original_image)}
                                alt="Thumbnail"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Eye className="w-4 h-4 text-gray-700" />
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-text">
                              {new Date(scan.created_at).toLocaleDateString()}
                            </span>
                            <span className="text-xs text-text-muted flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(scan.created_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        </td>
                        <td className="p-4 text-sm text-text-secondary font-mono">
                          {scan.user_id}
                        </td>
                        <td className="p-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-bold uppercase tracking-wider ${
                              scan.prediction === 'DR'
                                ? 'bg-danger-50 text-danger-dark'
                                : 'bg-success-50 text-success-dark'
                            }`}
                          >
                            {scan.prediction === 'DR' ? 'DR Detected' : 'No DR'}
                          </span>
                        </td>
                        <td className="p-4">
                          <button
                            onClick={() => openScanDetail(scan)}
                            className="text-sm font-medium text-primary hover:text-primary-dark transition-colors"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title="Admin Scan View"
        size="lg"
      >
        {selectedScan && (
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-surface-alt p-4 rounded-xl border border-border">
              <div>
                <p className="text-xs text-text-muted uppercase font-semibold tracking-wider">
                  Scan ID
                </p>
                <p className="text-sm font-mono mt-1">{selectedScan.id}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-text-muted uppercase font-semibold tracking-wider">
                  Prediction
                </p>
                <p
                  className={`text-sm font-bold mt-1 ${
                    selectedScan.prediction === 'DR' ? 'text-danger' : 'text-success'
                  }`}
                >
                  {selectedScan.prediction} ({Math.round(selectedScan.confidence * 100)}%)
                </p>
              </div>
            </div>

            <HeatmapViewer
              originalUrl={getImageUrl(selectedScan.original_image)}
              heatmapUrl={getImageUrl(
                selectedScan.heatmap_url || selectedScan.heatmap_image
              )}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
