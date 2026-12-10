import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapIcon, MapPin, PanelRightClose, PanelRightOpen } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import SearchBar from '../components/SearchBar';
import FilterBar from '../components/FilterBar';
import PropertyCard from '../components/PropertyCard';
import PropertyMap from '../components/PropertyMap';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../api/client';

const availabilityCutoff = Date.now() - 24 * 60 * 60 * 1000;

export default function Search() {
  const [searchParams] = useSearchParams();
  const { filters, properties, apiStatus, setFilters, resetFilters } = useApp();
  const [remoteProperties, setRemoteProperties] = useState(null);
  const [searchError, setSearchError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [showMapAside, setShowMapAside] = useState(true);
  const [sortOrder, setSortOrder] = useState(filters.sortBy || 'relevance');
  const [hoveredPropertyId, setHoveredPropertyId] = useState(null);
  const listRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    const hasCityParam = searchParams.has('city');
    const hasQueryParam = searchParams.has('q');
    const hasTypeParam = searchParams.has('type');
    const city = searchParams.get('city') || '';
    const search = searchParams.get('q') || city;

    if (hasCityParam || hasQueryParam || hasTypeParam) {
      setFilters({
        city,
        search,
        listingType: hasTypeParam ? searchParams.get('type') || '' : '',
      });
    }
  }, [searchParams, setFilters]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 240);
    return () => clearTimeout(timer);
  }, [filters, sortOrder]);

  useEffect(() => {
    if (apiStatus !== 'online') {
      return undefined;
    }

    const params = new URLSearchParams({
      listingType: filters.listingType || '',
      city: filters.city || '',
      search: filters.city ? '' : filters.search || '',
      propertyType: filters.propertyType || '',
      bedrooms: filters.bedrooms || '',
      minPrice: filters.priceMin || '',
      maxPrice: filters.priceMax || '',
      verifiedOnly: String(filters.verifiedOnly),
      availableToday: String(filters.availableToday),
      ownerVerified: String(filters.ownerVerified),
      documentsChecked: String(filters.documentsChecked),
      sort: sortOrder,
    });
    let active = true;
    apiRequest(`/properties?${params}`)
      .then(({ items }) => {
        if (active) {
          setRemoteProperties(items);
          setSearchError('');
        }
      })
      .catch((error) => {
        if (active) {
          setRemoteProperties([]);
          setSearchError(`Could not load search results: ${error.message}`);
        }
      });
    return () => { active = false; };
  }, [apiStatus, filters, sortOrder]);

  const filteredProperties = useMemo(() => {
    if (apiStatus === 'online') return remoteProperties || [];

    const result = properties.filter((p) => {
      const cityQuery = (filters.city || '').trim().toLowerCase();
      const textQuery = (filters.search || '').trim().toLowerCase();

      if (cityQuery) {
        const matchCity =
          p.city?.toLowerCase() === cityQuery ||
          p.city?.toLowerCase().includes(cityQuery) ||
          p.locality?.toLowerCase().includes(cityQuery);
        if (!matchCity) return false;
      } else if (textQuery) {
        const matchLocation =
          p.city?.toLowerCase().includes(textQuery) ||
          p.locality?.toLowerCase().includes(textQuery) ||
          p.title?.toLowerCase().includes(textQuery);
        if (!matchLocation) return false;
      }

      if (filters.listingType && p.listingType !== filters.listingType) return false;
      if (filters.propertyType && p.propertyType !== filters.propertyType) return false;
      if (filters.bedrooms && p.bedrooms !== filters.bedrooms) return false;
      if (filters.priceMin && p.price < Number(filters.priceMin)) return false;
      if (filters.priceMax && p.price > Number(filters.priceMax)) return false;
      if (filters.verifiedOnly && (p.trustScore?.total || 0) < 70) return false;

      if (filters.availableToday) {
        const isAvailable = p.availabilityStatus === 'available';
        const availabilityDate = p.verification?.availabilityVerified?.date;
        const recentAvailability =
          availabilityDate && new Date(availabilityDate).getTime() > availabilityCutoff;
        if (!isAvailable || !recentAvailability) return false;
      }

      if (filters.ownerVerified && !p.owner?.verified) return false;
      if (filters.documentsChecked && !(p.verification?.documentsReviewed?.checked > 0)) return false;

      return true;
    });

    result.sort((a, b) => {
      switch (sortOrder) {
        case 'newest':
          return new Date(b.lastVerifiedAt || 0) - new Date(a.lastVerifiedAt || 0);
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'trust-score':
        case 'relevance':
        default:
          return (b.trustScore?.total || 0) - (a.trustScore?.total || 0);
      }
    });

    return result;
  }, [apiStatus, filters, properties, remoteProperties, sortOrder]);

  const activeLocationLabel = filters.city || filters.search;

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0E0D] text-[#F4F5F3]">
      <Navbar />

      <div className="z-20 border-b border-white/10 bg-[#0F1412]/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl space-y-3 px-4 py-3.5 sm:px-6 lg:px-10">
          <SearchBar />
          <FilterBar />
        </div>
      </div>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-10">
        {/* Main Properties Grid + Compact Aside Map */}
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-12">
          {/* Primary Column: Properties List (Always Shown First) */}
          <div
            ref={listRef}
            className={showMapAside ? 'md:col-span-7 lg:col-span-8' : 'md:col-span-12'}
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h1 className="font-display text-xl font-medium tracking-tight text-white sm:text-2xl">
                  <span className="tabular-nums">{filteredProperties.length}</span>{' '}
                  {filteredProperties.length === 1 ? 'verified property' : 'verified properties'}
                  {activeLocationLabel ? ` in ${activeLocationLabel}` : ''}
                </h1>
                <p className="mt-0.5 text-xs text-[#A1ABA5]">
                  Ranked by dated verification evidence and trust transparency score
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <select
                  id="sort"
                  aria-label="Sort properties"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="h-9 rounded-full border border-white/12 bg-[#161D1A] px-3.5 text-xs font-medium text-[#F4F5F3] outline-none transition-colors focus:border-emerald-400/50 sm:text-sm"
                >
                  <option value="relevance">Highest Trust &amp; Relevance</option>
                  <option value="newest">Most Recently Verified</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="trust-score">Trust Score</option>
                </select>

                <button
                  type="button"
                  onClick={() => setShowMapAside((open) => !open)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 text-xs font-medium text-[#F4F5F3] transition-colors hover:border-white/30 hover:bg-white/10"
                >
                  {showMapAside ? (
                    <>
                      <PanelRightClose className="h-3.5 w-3.5 text-[#A1ABA5]" />
                      <span className="hidden sm:inline">Hide Map</span>
                    </>
                  ) : (
                    <>
                      <PanelRightOpen className="h-3.5 w-3.5 text-emerald-300" />
                      <span>Show Map</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {searchError && (
              <p role="alert" className="mb-4 rounded-xl border border-red-500/25 bg-red-500/15 px-4 py-3 text-sm text-red-300">
                {searchError}
              </p>
            )}

            {isLoading ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <LoadingState count={4} />
              </div>
            ) : filteredProperties.length > 0 ? (
              <div
                className={`grid grid-cols-1 gap-5 ${
                  showMapAside ? 'lg:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {filteredProperties.map((property) => (
                  <div
                    key={property.id}
                    id={`property-card-${property.id}`}
                    onMouseEnter={() => setHoveredPropertyId(property.id)}
                    onMouseLeave={() => setHoveredPropertyId(null)}
                    className={`h-full rounded-2xl transition-all duration-200 ${
                      hoveredPropertyId === property.id
                        ? 'ring-2 ring-emerald-400/60 ring-offset-2 ring-offset-[#0B0E0D]'
                        : ''
                    }`}
                  >
                    <PropertyCard property={property} />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No matching properties found"
                description="Try adjusting your budget, clearing a trust filter, or searching another locality."
                actionLabel="Reset all filters"
                onAction={resetFilters}
              />
            )}
          </div>

          {/* Right Aside Column: Compact Map Panel */}
          {showMapAside && (
            <aside className="md:col-span-5 lg:col-span-4 md:sticky md:top-24">
              <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#121715] shadow-xl">
                <div className="flex items-center justify-between border-b border-white/10 bg-[#0F1412] px-4 py-2.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#F4F5F3]">
                    <MapIcon className="h-3.5 w-3.5 text-emerald-300" />
                    <span>{activeLocationLabel ? `${activeLocationLabel} Map` : 'Location Map'}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#A1ABA5]">
                    <MapPin className="h-3 w-3 text-emerald-400" />
                    <span className="tabular-nums">{filteredProperties.length}</span> pins
                  </span>
                </div>

                <div className="h-[360px] w-full md:h-[480px] lg:h-[540px]">
                  <PropertyMap
                    properties={filteredProperties}
                    selectedId={hoveredPropertyId}
                    framed={false}
                    onMarkerClick={(id) => {
                      setHoveredPropertyId(id);
                      const el = document.getElementById(`property-card-${id}`);
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }
                    }}
                  />
                </div>
              </div>
            </aside>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
