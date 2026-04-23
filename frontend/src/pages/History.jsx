import { useEffect, useState } from 'react';
import { useScans } from '../hooks/useScans';
import { getImageUrl } from '../services/api';
import ScanCard from '../components/ScanCard';
import Modal from '../components/Modal';
import HeatmapViewer from '../components/HeatmapViewer';
import ConfidenceBar from '../components/ConfidenceBar';
import ResultBanner from '../components/ResultBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  History as HistoryIcon,
  Filter,
  Trash2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
} from 'lucide-react';

export default function ScanHistory() {
  const { scans, loading, pagination, fetchScans, deleteScan } = useScans();
  
  const [filter, setFilter] = useState('all'); // 'all' | 'dr' | 'no_dr'
  const [sort, setSort] = useState('newest'); // 'newest' | 'oldest'
  const [view, setView] = useState('grid'); // 'grid' | 'list'
  
  const [selectedScan, setSelectedScan] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  
  const [scanToDelete, setScanToDelete] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchScans({
      page: 1,
      limit: 12,
      sort,
      filter: filter !== 'all' ? filter : undefined,
    });
  }, [fetchScans, sort, filter]);

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.totalPages) return;
    fetchScans({
      page: newPage,
      limit: 12,
      sort,
      filter: filter !== 'all' ? filter : undefined,
    });
  };

  const openDetail = (scan) => {
    setSelectedScan(scan);
    setIsDetailModalOpen(true);
  };

  const openDeleteConfirm = (scan) => {
    setScanToDelete(scan);
    setIsDeleteModalOpen(true);
  };

  const handleDelete = async () => {
    if (!scanToDelete) return;
    setIsDeleting(true);
    const success = await deleteScan(scanToDelete.id);
    setIsDeleting(false);
    if (success) {
      setIsDeleteModalOpen(false);
      setScanToDelete(null);
      if (selectedScan?.id === scanToDelete.id) {
        setIsDetailModalOpen(false);
      }
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-surface-alt">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Header & Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
                <HistoryIcon className="w-5 h-5 text-primary" />
              </div>
              <h1 className="text-3xl font-bold text-text">Scan History</h1>
            </div>
            <p className="text-text-secondary">
              Review your past retinal screenings and AI analyses
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Filter */}
            <div className="relative flex-1 min-w-[140px]">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Filter className="w-4 h-4 text-text-muted" />
              </div>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-border bg-white text-sm font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none appearance-none"
                aria-label="Filter scans"
              >
                <option value="all">All Results</option>
                <option value="dr">DR Detected</option>
                <option value="no_dr">No DR</option>
              </select>
            </div>

            {/* Sort */}
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="pl-4 pr-8 py-2.5 rounded-xl border border-border bg-white text-sm font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none appearance-none min-w-[120px]"
              aria-label="Sort scans"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>

            {/* View Toggle */}
            <div className="flex items-center bg-white border border-border rounded-xl p-1">
              <button
                onClick={() => setView('grid')}
                className={`p-1.5 rounded-lg transition-colors ${
                  view === 'grid'
                    ? 'bg-primary-50 text-primary'
                    : 'text-text-muted hover:text-text'
                }`}
                aria-label="Grid view"
              >
                <LayoutGrid className="w-4.5 h-4.5" />
              </button>
              <button
                onClick={() => setView('list')}
                className={`p-1.5 rounded-lg transition-colors ${
                  view === 'list'
                    ? 'bg-primary-50 text-primary'
                    : 'text-text-muted hover:text-text'
                }`}
                aria-label="List view"
              >
                <List className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        {loading && scans.length === 0 ? (
          <div className="py-20 flex justify-center">
            <LoadingSpinner size="lg" text="Loading history..." />
          </div>
        ) : scans.length === 0 ? (
          <div className="bg-white rounded-2xl border border-border p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-surface-alt flex items-center justify-center mx-auto mb-4">
              <HistoryIcon className="w-8 h-8 text-text-muted" />
            </div>
            <h3 className="text-xl font-bold text-text mb-2">No scans found</h3>
            <p className="text-text-secondary">
              {filter !== 'all'
                ? 'Try changing your filters to see more results.'
                : 'You have not performed any retinal scans yet.'}
            </p>
          </div>
        ) : (
          <>
            <div
              className={`
                ${
                  view === 'grid'
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
                    : 'space-y-4'
                }
              `}
            >
              {scans.map((scan) =>
                view === 'grid' ? (
                  <ScanCard key={scan.id} scan={scan} onClick={openDetail} />
                ) : (
                  <div
                    key={scan.id}
                    onClick={() => openDetail(scan)}
                    className="flex items-center gap-4 bg-white rounded-xl border border-border p-4 hover:border-primary/30 hover:shadow-md transition-all cursor-pointer group"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && openDetail(scan)}
                  >
                    <div className="w-20 h-16 rounded-lg bg-gray-900 overflow-hidden flex-shrink-0">
                      {scan.original_image && (
                        <img
                          src={getImageUrl(scan.original_image)}
                          alt="Thumbnail"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${
                            scan.prediction === 'DR'
                              ? 'bg-danger-50 text-danger-dark'
                              : 'bg-success-50 text-success-dark'
                          }`}
                        >
                          {scan.prediction === 'DR' ? 'DR Detected' : 'No DR'}
                        </span>
                        <span className="text-xs text-text-muted font-medium">
                          {new Date(scan.created_at).toLocaleDateString('en-GB')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-surface-alt rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              scan.prediction === 'DR' ? 'bg-danger' : 'bg-success'
                            }`}
                            style={{ width: `${Math.round(scan.confidence * 100)}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium text-text">
                          {Math.round(scan.confidence * 100)}%
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openDeleteConfirm(scan);
                      }}
                      className="p-2 rounded-lg text-text-muted hover:text-danger hover:bg-danger-50 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                      aria-label="Delete scan"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                )
              )}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-10">
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                  className="p-2 rounded-xl border border-border text-text-secondary hover:text-text hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-1">
                  {[...Array(pagination.totalPages)].map((_, i) => {
                    const page = i + 1;
                    // Simple pagination logic (could be improved for many pages)
                    if (
                      page === 1 ||
                      page === pagination.totalPages ||
                      (page >= pagination.page - 1 && page <= pagination.page + 1)
                    ) {
                      return (
                        <button
                          key={page}
                          onClick={() => handlePageChange(page)}
                          className={`w-10 h-10 rounded-xl text-sm font-medium transition-colors ${
                            pagination.page === page
                              ? 'bg-primary text-white shadow-sm'
                              : 'text-text-secondary hover:bg-white hover:text-text border border-transparent hover:border-border'
                          }`}
                        >
                          {page}
                        </button>
                      );
                    } else if (
                      page === pagination.page - 2 ||
                      page === pagination.page + 2
                    ) {
                      return (
                        <span key={page} className="px-2 text-text-muted">
                          ...
                        </span>
                      );
                    }
                    return null;
                  })}
                </div>
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.totalPages}
                  className="p-2 rounded-xl border border-border text-text-secondary hover:text-text hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* ─── Detail Modal ─── */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title={
          selectedScan
            ? `Scan from ${new Date(selectedScan.created_at).toLocaleDateString()}`
            : ''
        }
        size="lg"
        actions={
          <div className="flex items-center justify-between w-full">
            <button
              onClick={() => openDeleteConfirm(selectedScan)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-danger hover:bg-danger-50 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
            <button
              onClick={() => setIsDetailModalOpen(false)}
              className="px-5 py-2.5 rounded-lg text-sm font-medium bg-primary hover:bg-primary-dark text-white transition-colors"
            >
              Close
            </button>
          </div>
        }
      >
        {selectedScan && (
          <div className="space-y-6">
            <ResultBanner
              result={selectedScan.prediction}
              className="!px-6 !py-4"
            />
            
            <div className="bg-surface-alt rounded-xl p-5">
              <ConfidenceBar
                confidence={selectedScan.confidence}
                result={selectedScan.prediction}
                showRing={false}
              />
            </div>

            {(selectedScan.heatmap_url || selectedScan.heatmap_image) && (
              <div>
                <h4 className="text-sm font-semibold text-text mb-3">
                  Visual Analysis
                </h4>
                <HeatmapViewer
                  originalUrl={getImageUrl(selectedScan.original_image)}
                  heatmapUrl={getImageUrl(
                    selectedScan.heatmap_url || selectedScan.heatmap_image
                  )}
                />
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* ─── Delete Confirmation Modal ─── */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => !isDeleting && setIsDeleteModalOpen(false)}
        title="Delete Scan"
        variant="danger"
        actions={
          <>
            <button
              onClick={() => setIsDeleteModalOpen(false)}
              disabled={isDeleting}
              className="px-4 py-2 rounded-lg text-sm font-medium text-text-secondary hover:bg-surface-alt transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-danger hover:bg-danger-dark text-white transition-colors disabled:opacity-60"
            >
              {isDeleting ? (
                <>
                  <LoadingSpinner size="sm" /> Deleting...
                </>
              ) : (
                'Yes, delete scan'
              )}
            </button>
          </>
        }
      >
        <div className="flex items-start gap-4 text-text-secondary">
          <div className="w-10 h-10 rounded-full bg-danger-50 flex items-center justify-center flex-shrink-0 mt-0.5">
            <AlertTriangle className="w-5 h-5 text-danger" />
          </div>
          <div>
            <p className="font-medium text-text mb-1">
              Are you sure you want to delete this scan?
            </p>
            <p className="text-sm">
              This action cannot be undone. The original image, Grad-CAM heatmap,
              and all analysis results will be permanently removed from our servers.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
