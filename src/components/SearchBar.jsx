import { Search, MapPin, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function SearchBar({ large = false, onSearch }) {
  const navigate = useNavigate();
  const { filters, setFilters } = useApp();
  const tab = filters.listingType ?? '';
  const query = filters.search || filters.city || '';

  const tabs = [
    { id: '', label: 'All' },
    { id: 'buy', label: 'Buy' },
    { id: 'rent', label: 'Rent' },
    { id: 'commercial', label: 'Commercial' },
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    setFilters({ listingType: tab, city: query, search: query });
    if (onSearch) {
      onSearch(query, tab);
    } else {
      navigate('/search');
    }
  };

  return (
    <div className={`w-full ${large ? 'mx-auto max-w-4xl' : ''}`}>
      <div
        className={`overflow-hidden rounded-2xl border border-white/15 bg-[#121715]/90 backdrop-blur-xl transition-all duration-300 focus-within:border-emerald-400/40 focus-within:shadow-[0_0_45px_-8px_rgba(52,211,153,0.28)] ${
          large ? 'shadow-[0_24px_70px_-15px_rgba(0,0,0,0.85)]' : 'shadow-sm'
        }`}
      >
        <div className="flex flex-col gap-2 p-2 sm:flex-row sm:items-center sm:gap-2.5 sm:p-2.5">
          <div className="inline-flex shrink-0 rounded-xl border border-white/10 bg-[#0B0E0D]/80 p-1">
            {tabs.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold tracking-wide transition-all sm:text-sm ${
                  tab === id
                    ? 'bg-[#F4F5F3] text-[#0B0E0D] shadow-sm'
                    : 'text-[#A1ABA5] hover:text-white'
                }`}
                onClick={() => setFilters({ listingType: id })}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex min-w-0 flex-1 items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7872]" />
              <input
                type="text"
                className={`h-11 w-full rounded-xl border border-transparent bg-transparent pl-9 pr-8 text-[#F4F5F3] placeholder:text-[#6E7872] focus:border-white/15 focus:bg-white/[0.04] focus:outline-none ${
                  large ? 'text-sm sm:text-base' : 'text-sm'
                }`}
                placeholder="City, locality, landmark or project"
                value={query}
                onChange={(e) => setFilters({ city: e.target.value, search: e.target.value })}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setFilters({ city: '', search: '' })}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#6E7872] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F4F5F3] px-5 text-sm font-semibold text-[#0B0E0D] transition-colors hover:bg-white focus:outline-none focus:ring-4 focus:ring-white/20 sm:px-6"
            >
              <Search className="h-4 w-4" />
              <span>Search</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
