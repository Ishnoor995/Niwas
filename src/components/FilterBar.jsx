import React from 'react';
import { useApp } from '../context/AppContext';
import { SlidersHorizontal, RotateCcw, ShieldCheck, Clock, UserCheck, FileCheck } from 'lucide-react';
import { propertyTypes } from '../data/properties';

export default function FilterBar() {
  const { filters, setFilters, resetFilters } = useApp();

  const handleFilterChange = (key, value) => {
    setFilters({ [key]: value });
  };

  const handleToggle = (key) => {
    setFilters({ [key]: !filters[key] });
  };

  const buyBudgets = [
    { label: 'Under ₹25L', minPrice: '', maxPrice: '2500000' },
    { label: '₹25–50L', minPrice: '2500000', maxPrice: '5000000' },
    { label: '₹50L–1Cr', minPrice: '5000000', maxPrice: '10000000' },
    { label: '₹1–2Cr', minPrice: '10000000', maxPrice: '20000000' },
    { label: '₹2–5Cr', minPrice: '20000000', maxPrice: '50000000' },
    { label: '₹5Cr+', minPrice: '50000000', maxPrice: '' },
  ];

  const rentBudgets = [
    { label: 'Under ₹10K', minPrice: '', maxPrice: '10000' },
    { label: '₹10–20K', minPrice: '10000', maxPrice: '20000' },
    { label: '₹20–50K', minPrice: '20000', maxPrice: '50000' },
    { label: '₹50K+', minPrice: '50000', maxPrice: '' },
  ];

  const isRent = filters.listingType === 'rent';
  const budgets = isRent ? rentBudgets : buyBudgets;

  const handleBudgetChange = (e) => {
    const val = e.target.value;
    if (!val) {
      setFilters({ priceMin: '', priceMax: '' });
    } else {
      const [min, max] = val.split('-');
      setFilters({
        priceMin: min || '',
        priceMax: max || '',
      });
    }
  };

  const currentBudgetValue = (filters.priceMin || filters.priceMax)
    ? `${filters.priceMin || ''}-${filters.priceMax || ''}`
    : '';

  const bhks = [1, 2, 3, 4, 5];

  const trustToggles = [
    { key: 'verifiedOnly', label: 'Verified Only', icon: ShieldCheck },
    { key: 'availableToday', label: 'Available Today', icon: Clock },
    { key: 'ownerVerified', label: 'Owner Verified', icon: UserCheck },
    { key: 'documentsChecked', label: 'Docs Checked', icon: FileCheck },
  ];

  const hasActiveFilters = Boolean(
    filters.priceMin ||
    filters.priceMax ||
    filters.propertyType ||
    filters.bedrooms ||
    filters.verifiedOnly ||
    filters.availableToday ||
    filters.ownerVerified ||
    filters.documentsChecked ||
    filters.city ||
    filters.search
  );

  const selectClass =
    'h-9 rounded-full border border-white/12 bg-[#161D1A] px-3.5 text-xs font-medium text-[#F4F5F3] outline-none transition-colors hover:border-white/25 focus:border-emerald-400/50 sm:text-sm';

  return (
    <div className="flex flex-wrap items-center gap-2.5 pt-1">
      <div className="mr-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E7872]">
        <SlidersHorizontal className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Filters</span>
      </div>

      <select
        className={selectClass}
        value={currentBudgetValue}
        onChange={handleBudgetChange}
        aria-label="Budget"
      >
        <option value="">Any Budget</option>
        {budgets.map((b) => (
          <option key={b.label} value={`${b.minPrice}-${b.maxPrice}`}>
            {b.label}
          </option>
        ))}
      </select>

      <select
        className={selectClass}
        value={filters.propertyType || ''}
        onChange={(e) => handleFilterChange('propertyType', e.target.value)}
        aria-label="Property Type"
      >
        <option value="">All Property Types</option>
        {propertyTypes.map((pt) => (
          <option key={pt} value={pt}>
            {pt}
          </option>
        ))}
      </select>

      <select
        className={selectClass}
        value={filters.bedrooms || ''}
        onChange={(e) => {
          const val = e.target.value;
          handleFilterChange('bedrooms', val ? Number(val) : '');
        }}
        aria-label="Bedrooms"
      >
        <option value="">Any BHK</option>
        {bhks.map((b) => (
          <option key={b} value={b}>
            {b} BHK
          </option>
        ))}
      </select>

      <div className="mx-0.5 hidden h-5 w-px bg-white/10 sm:block" />

      {trustToggles.map(({ key, label, icon: Icon }) => {
        const active = !!filters[key];
        return (
          <button
            key={key}
            type="button"
            onClick={() => handleToggle(key)}
            aria-pressed={active}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-all ${
              active
                ? 'border-emerald-400/40 bg-emerald-500/15 font-semibold text-emerald-300 shadow-xs'
                : 'border-white/12 bg-white/[0.03] text-[#A1ABA5] hover:border-white/25 hover:bg-white/[0.07] hover:text-white'
            }`}
          >
            <Icon className={`h-3.5 w-3.5 ${active ? 'text-emerald-300' : 'text-[#6E7872]'}`} />
            <span>{label}</span>
          </button>
        );
      })}

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetFilters}
          className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#A1ABA5] transition-colors hover:bg-white/10 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      )}
    </div>
  );
}
