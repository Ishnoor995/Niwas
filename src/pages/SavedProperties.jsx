import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Lock, Trash2, UserPlus } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import PropertyCard from '../components/PropertyCard';
import ComparisonTable from '../components/ComparisonTable';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { useApp } from '../context/AppContext';

export default function SavedProperties() {
  const {
    properties,
    savedProperties,
    removeSavedProperty,
    propertyNotes,
    updatePropertyNote,
    addToast,
    user,
    authLoading,
    openAuthDialog,
  } = useApp();
  const [selectedForCompare, setSelectedForCompare] = useState([]);
  const [showComparison, setShowComparison] = useState(false);
  const [propertyToRemove, setPropertyToRemove] = useState(null);

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#0B0E0D] text-[#F4F5F3]">
        <Navbar />
        <main className="flex flex-1 flex-col items-center justify-center px-4 py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-emerald-400" />
          <p className="mt-4 text-xs uppercase tracking-[0.2em] text-[#A1ABA5]">
            Checking Account Session
          </p>
        </main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="relative flex min-h-screen flex-col bg-[#0B0E0D] text-[#F4F5F3]">
        <Navbar />
        <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden px-4 py-14 sm:px-6">
          <div
            aria-hidden="true"
            className="animate-aurora pointer-events-none absolute left-1/2 top-1/3 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-emerald-500/15 blur-[120px]"
          />
          <div className="glow-card w-full max-w-md rounded-3xl border border-white/15 bg-[#121715]/95 p-7 text-center shadow-[0_32px_90px_-15px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:p-9">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-500/15 text-emerald-300 shadow-[0_0_24px_rgba(52,211,153,0.18)]">
              <Lock className="h-6 w-6" />
            </div>

            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-300">
              Account Required
            </p>
            <h1 className="font-display mt-2 text-2xl font-light tracking-tight text-white sm:text-3xl">
              Sign in to view saved properties
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#A1ABA5]">
              Your shortlisted homes, private verification notes, and side-by-side comparisons unlock automatically once you sign in or create an account.
            </p>

            <div className="mt-7 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => openAuthDialog('login')}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#F4F5F3] px-6 py-3 text-sm font-semibold text-[#0B0E0D] shadow-[0_0_28px_rgba(244,245,243,0.22)] transition-all hover:bg-white"
              >
                <Lock className="h-4 w-4" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => openAuthDialog('signup')}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-[#F4F5F3] transition-colors hover:border-white/30 hover:bg-white/10"
              >
                <UserPlus className="h-4 w-4 text-emerald-300" />
                <span>Create Account (Sign Up)</span>
              </button>
            </div>

            <div className="mt-6 border-t border-white/10 pt-5">
              <Link
                to="/search"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1ABA5] transition-colors hover:text-white"
              >
                <span>Browse verified properties</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const savedProps = properties.filter((p) => savedProperties.includes(p.id));

  const handleToggleCompare = (id) => {
    if (selectedForCompare.includes(id)) {
      setSelectedForCompare(selectedForCompare.filter((pid) => pid !== id));
    } else if (selectedForCompare.length < 5) {
      setSelectedForCompare([...selectedForCompare, id]);
    } else {
      addToast('You can compare up to 5 properties at a time.', 'error');
    }
  };

  const confirmRemove = () => {
    removeSavedProperty(propertyToRemove);
    setSelectedForCompare(selectedForCompare.filter((id) => id !== propertyToRemove));
    setPropertyToRemove(null);
    addToast('Property removed from saved homes.');
  };

  const handleCompareClick = () => {
    if (selectedForCompare.length >= 2 && selectedForCompare.length <= 5) {
      setShowComparison(true);
    } else {
      addToast('Select between 2 and 5 properties to compare.', 'error');
    }
  };

  if (showComparison) {
    const compareProps = properties.filter((p) => selectedForCompare.includes(p.id));
    return (
      <div className="flex min-h-screen flex-col bg-[#0B0E0D] text-[#F4F5F3]">
        <Navbar />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-10">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">Side-by-Side</p>
              <h1 className="font-display mt-1 text-2xl font-medium tracking-tight text-white">Property Comparison</h1>
            </div>
            <button
              type="button"
              onClick={() => setShowComparison(false)}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Saved
            </button>
          </div>
          <ComparisonTable
            properties={compareProps}
            onRemove={(id) => {
              const remaining = selectedForCompare.filter((propertyId) => propertyId !== id);
              setSelectedForCompare(remaining);
              if (remaining.length < 2) setShowComparison(false);
            }}
          />
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0E0D] text-[#F4F5F3]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-10">
        <div className="mb-8 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">Your Shortlist</p>
            <h1 className="font-display mt-1 text-3xl font-light tracking-tight text-white">Saved Homes</h1>
            <p className="mt-1 text-sm text-[#A1ABA5]">
              <span className="tabular-nums font-semibold text-white">{savedProps.length}</span>{' '}
              {savedProps.length === 1 ? 'property' : 'properties'} saved · select 2 or more to compare evidence side-by-side
            </p>
          </div>
          {savedProps.length > 0 && (
            <button
              type="button"
              onClick={handleCompareClick}
              disabled={selectedForCompare.length < 2}
              className={`rounded-full px-6 py-2.5 text-sm font-semibold transition-colors ${
                selectedForCompare.length >= 2
                  ? 'bg-[#F4F5F3] text-[#0B0E0D] shadow-sm hover:bg-white'
                  : 'cursor-not-allowed border border-white/10 bg-white/[0.04] text-[#6E7872]'
              }`}
            >
              Compare Selected ({selectedForCompare.length})
            </button>
          )}
        </div>

        {savedProps.length === 0 ? (
          <EmptyState
            icon="Heart"
            title="No saved properties yet"
            description="Bookmark homes you want to investigate and compare their trust breakdowns side by side."
            action={
              <Link
                to="/search"
                className="inline-flex items-center rounded-full bg-[#F4F5F3] px-6 py-3 text-sm font-semibold text-[#0B0E0D] transition-colors hover:bg-white"
              >
                Browse Verified Homes
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {savedProps.map((property) => {
              const checked = selectedForCompare.includes(property.id);
              return (
                <div key={property.id} className="flex flex-col gap-3">
                  <div className="relative">
                    <label
                      className={`absolute bottom-3 right-3 z-10 inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-md backdrop-blur-md transition-colors ${
                        checked
                          ? 'border-emerald-400 bg-emerald-400 text-[#0B0E0D]'
                          : 'border-white/20 bg-[#0B0E0D]/80 text-[#F4F5F3] hover:bg-[#0B0E0D]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleCompare(property.id)}
                        className="sr-only"
                      />
                      <span>{checked ? 'Selected to Compare' : '+ Compare'}</span>
                    </label>
                    <PropertyCard property={property} />
                  </div>

                  <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#121715] p-4">
                    <div>
                      <label htmlFor={`notes-${property.id}`} className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E7872]">
                        Private Notes
                      </label>
                      <textarea
                        id={`notes-${property.id}`}
                        rows={2}
                        className="w-full rounded-xl border border-white/10 bg-[#0B0E0D] p-3 text-sm text-[#F4F5F3] placeholder:text-[#6E7872] focus:border-white/30 focus:outline-none"
                        placeholder="Add visit observations, asking price notes, or questions..."
                        value={propertyNotes?.[property.id] || ''}
                        onChange={(e) => updatePropertyNote(property.id, e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setPropertyToRemove(property.id)}
                      className="inline-flex items-center gap-1.5 self-end text-xs font-semibold text-red-400 transition-colors hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove from Saved
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <ConfirmDialog
          isOpen={propertyToRemove !== null}
          onCancel={() => setPropertyToRemove(null)}
          onConfirm={confirmRemove}
          title="Remove Saved Property"
          message="Are you sure you want to remove this property from your saved homes? Any private notes will also be cleared."
          confirmText="Remove"
          variant="destructive"
        />
      </main>
      <Footer />
    </div>
  );
}
