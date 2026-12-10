import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, ExternalLink, Building2, Trash2 } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { formatPrice } from '../../utils/formatters';
import { cities } from '../../data/properties';
import ConfirmDialog from '../../components/ConfirmDialog';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import { LISTING_THUMB_FALLBACK, handleListingImageError } from '../../utils/uiEffects';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'published', label: 'Published' },
  { value: 'pending', label: 'Pending' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'archived', label: 'Archived' },
];

const LISTING_TYPES = [
  { value: 'all', label: 'All Types' },
  { value: 'buy', label: 'Buy' },
  { value: 'rent', label: 'Rent' },
  { value: 'commercial', label: 'Commercial' },
];

function getStatusBadgeClass(status) {
  switch (status) {
    case 'published':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30';
    case 'pending':
      return 'bg-amber-500/15 text-amber-300 border-amber-400/30';
    case 'rejected':
      return 'bg-red-500/15 text-red-300 border-red-400/30';
    default:
      return 'bg-white/5 text-[#A1ABA5] border-white/10';
  }
}

export default function Listings() {
  const { addToast, refreshProperties } = useApp();
  const [listings, setListings] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [propertyToDelete, setPropertyToDelete] = useState(null);

  const loadListings = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchTerm.trim()) params.set('search', searchTerm.trim());
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (cityFilter !== 'all') params.set('city', cityFilter);
      if (typeFilter !== 'all') params.set('listingType', typeFilter);
      const qs = params.toString();
      const data = await apiRequest(`/admin/properties${qs ? `?${qs}` : ''}`);
      setListings(Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : []);
    } catch {
      setListings([]);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, statusFilter, cityFilter, typeFilter]);

  useEffect(() => {
    const timer = setTimeout(loadListings, 200);
    return () => clearTimeout(timer);
  }, [loadListings]);

  const handleStatusChange = async (propertyId, nextStatus) => {
    try {
      await apiRequest(`/admin/properties/${encodeURIComponent(propertyId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setListings((prev) =>
        prev.map((item) => (item.id === propertyId ? { ...item, status: nextStatus } : item))
      );
      refreshProperties?.();
      addToast(`Listing updated to ${nextStatus}`);
    } catch (err) {
      addToast(err.message || 'Could not update listing status', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!propertyToDelete) return;
    const id = propertyToDelete.id;
    try {
      await apiRequest(`/admin/properties/${encodeURIComponent(id)}`, { method: 'DELETE' });
      setListings((prev) => prev.filter((item) => item.id !== id));
      refreshProperties?.();
      addToast('Listing deleted from registry.');
    } catch (err) {
      addToast(err.message || 'Failed to remove listing', 'error');
    } finally {
      setPropertyToDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        indexCode="/01"
        eyebrow="Inventory Registry"
        title="Property"
        accent="Listings"
      >
        <span className="glass-panel px-4 py-2 rounded-full text-xs text-[#A1ABA5]">
          <span className="tabular-nums font-semibold text-white">{listings.length}</span> Matching
        </span>
      </AdminPageHeader>

      {/* Filters */}
      <div className="glass-panel rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#7A857F] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Title, locality, or owner..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#0B0E0D] border border-white/12 rounded-xl text-sm text-[#F4F5F3] placeholder-[#7A857F] focus:border-white/30 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="px-4 py-2.5 bg-[#0B0E0D] border border-white/12 rounded-xl text-sm text-[#F4F5F3] focus:border-white/30 focus:outline-none"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[#121715] text-[#F4F5F3]">
              {opt.label}
            </option>
          ))}
        </select>
        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          aria-label="Filter by city"
          className="px-4 py-2.5 bg-[#0B0E0D] border border-white/12 rounded-xl text-sm text-[#F4F5F3] focus:border-white/30 focus:outline-none"
        >
          <option value="all" className="bg-[#121715] text-[#F4F5F3]">All Cities</option>
          {cities.map((c) => (
            <option key={c} value={c} className="bg-[#121715] text-[#F4F5F3]">{c}</option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by listing type"
          className="px-4 py-2.5 bg-[#0B0E0D] border border-white/12 rounded-xl text-sm text-[#F4F5F3] focus:border-white/30 focus:outline-none"
        >
          {LISTING_TYPES.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[#121715] text-[#F4F5F3]">
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="h-12 bg-white/5 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="p-12 text-center">
            <Building2 className="w-8 h-8 text-[#7A857F] mx-auto mb-3" />
            <p className="text-sm text-[#F4F5F3] font-medium">No matching listings</p>
            <p className="text-xs text-[#7A857F] mt-1">
              Try adjusting your search query or filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#0F1412]/90 border-b border-white/10">
                <tr>
                  <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] font-medium text-[#A1ABA5]">
                    Property
                  </th>
                  <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] font-medium text-[#A1ABA5]">
                    Owner
                  </th>
                  <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] font-medium text-[#A1ABA5]">
                    Location
                  </th>
                  <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] font-medium text-[#A1ABA5]">
                    Status
                  </th>
                  <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] font-medium text-[#A1ABA5]">
                    Trust
                  </th>
                  <th className="py-3.5 px-4 text-right text-[11px] uppercase tracking-[0.16em] font-medium text-[#A1ABA5]">
                    Moderation
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {listings.map((property) => (
                  <tr key={property.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <img
                          src={property.images?.[0] || LISTING_THUMB_FALLBACK}
                          onError={handleListingImageError}
                          alt={property.title}
                          className="w-11 h-11 rounded-xl object-cover bg-[#121715] border border-white/10 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#F4F5F3] truncate max-w-[220px]">
                            {property.title}
                          </p>
                          <p className="text-xs text-[#A1ABA5] tabular-nums">
                            {formatPrice(property.price || 0, property.listingType)} ·{' '}
                            <span className="uppercase">{property.listingType}</span>
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-sm text-[#F4F5F3]">{property.owner?.name || '—'}</p>
                      <p className="text-xs text-[#7A857F] capitalize">{property.owner?.type || 'owner'}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-sm text-[#F4F5F3]">{property.city || '—'}</p>
                      <p className="text-xs text-[#7A857F]">{property.locality || ''}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={property.status || 'pending'}
                        onChange={(e) => handleStatusChange(property.id, e.target.value)}
                        aria-label={`Change status for ${property.title}`}
                        className={`rounded-full border px-3 py-1 text-xs font-medium capitalize focus:outline-none cursor-pointer ${getStatusBadgeClass(
                          property.status
                        )}`}
                      >
                        <option value="published" className="bg-[#121715] text-[#F4F5F3]">Published</option>
                        <option value="pending" className="bg-[#121715] text-[#F4F5F3]">Pending</option>
                        <option value="rejected" className="bg-[#121715] text-[#F4F5F3]">Rejected</option>
                        <option value="archived" className="bg-[#121715] text-[#F4F5F3]">Archived</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-sm text-[#F4F5F3] font-medium tabular-nums">
                      {property.trustScore?.total ?? 0}/100
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/property/${property.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/12 bg-white/5 text-xs text-[#F4F5F3] hover:bg-white/10 transition-colors"
                        >
                          View
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setPropertyToDelete(property)}
                          title="Delete listing"
                          aria-label={`Delete ${property.title}`}
                          className="p-1.5 rounded-full border border-red-400/25 bg-red-500/10 text-red-300 hover:bg-red-500/25 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={propertyToDelete !== null}
        onCancel={() => setPropertyToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Property Listing"
        message={`Are you sure you want to permanently remove "${propertyToDelete?.title || ''}" from the registry?`}
        confirmText="Delete Listing"
        variant="destructive"
      />
    </div>
  );
}
