import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, House, Menu, Plus, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Navbar() {
  const { savedProperties, user, signOut, openAuthDialog, addToast, setFilters } = useApp();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const closeMenu = () => setIsMenuOpen(false);

  const handleSignOut = async () => {
    try {
      await signOut();
      addToast('You have signed out.');
      closeMenu();
    } catch (error) {
      addToast(`Could not sign out: ${error.message}`, 'error');
    }
  };

  const navLinks = [
    {
      label: 'Explore',
      to: '/search',
      active: location.pathname === '/search',
    },
  ];

  const handleExploreClick = () => {
    setFilters({ listingType: '', city: '', search: '' });
    closeMenu();
  };

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-all duration-300 backdrop-blur-xl ${
        scrolled
          ? 'border-white/15 bg-[#0B0E0D]/92 shadow-[0_12px_40px_-10px_rgba(0,0,0,0.8),0_1px_0_rgba(52,211,153,0.18)]'
          : 'border-white/10 bg-[#0B0E0D]/75'
      }`}
    >
      <nav className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-10" aria-label="Main navigation">
        <div className="flex items-center gap-4 lg:gap-8">
          <Link to="/" className="group inline-flex shrink-0 items-center gap-2.5" onClick={closeMenu}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[#F4F5F3] transition-colors group-hover:bg-white/20">
              <House className="h-[17px] w-[17px]" strokeWidth={1.9} />
            </span>
            <span className="font-display text-xl font-medium tracking-[0.14em] uppercase text-[#F4F5F3] whitespace-nowrap">
              niwas<span className="text-emerald-400">.</span>
            </span>
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            {navLinks.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={handleExploreClick}
                className={`whitespace-nowrap shrink-0 rounded-full px-4 py-1.5 text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                  item.active
                    ? 'bg-white/12 text-white'
                    : 'text-[#A1ABA5] hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="hidden shrink-0 items-center gap-2 lg:gap-2.5 md:flex">
          {user && (
            <Link
              to="/saved"
              className={`relative inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-xs font-medium tracking-wide transition-colors ${
                location.pathname === '/saved'
                  ? 'bg-white/12 text-white'
                  : 'text-[#A1ABA5] hover:bg-white/5 hover:text-white'
              }`}
            >
              <Heart className="h-3.5 w-3.5 shrink-0" />
              <span>Saved</span>
              {savedProperties.length > 0 && (
                <span className="tabular-nums flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-400 px-1.5 text-[10px] font-bold text-[#0B0E0D]">
                  {savedProperties.length}
                </span>
              )}
            </Link>
          )}

          <Link
            to="/admin"
            aria-label="Verification console"
            title="Admin & Verification Console"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-medium tracking-wide text-[#A1ABA5] transition-colors hover:bg-white/5 hover:text-white"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span className="hidden lg:inline">Console</span>
          </Link>

          <div className="mx-0.5 h-4 w-px shrink-0 bg-white/12" />

          {user ? (
            <div className="flex shrink-0 items-center gap-2 rounded-full border border-white/12 bg-white/5 py-1 pl-1.5 pr-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-bold text-[#0B0E0D]">
                {user.name?.charAt(0).toUpperCase() || 'U'}
              </span>
              <span className="max-w-24 truncate whitespace-nowrap text-xs font-medium text-[#F4F5F3]">
                {user.name?.split(' ')[0]}
              </span>
              {user.role === 'admin' && (
                <span className="whitespace-nowrap rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  Admin
                </span>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="ml-1 whitespace-nowrap text-[11px] font-medium text-[#6E7872] transition-colors hover:text-white"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={openAuthDialog}
              className="inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-4 text-xs font-medium tracking-wide text-[#F4F5F3] transition-colors hover:border-white/30 hover:bg-white/10"
            >
              Sign in
            </button>
          )}

          <Link
            to="/post"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#F4F5F3] px-4 text-xs font-semibold tracking-wide text-[#0B0E0D] shadow-sm transition-colors hover:bg-white"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" />
            <span>List property</span>
          </Link>
        </div>

        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#F4F5F3] transition-colors hover:bg-white/10 md:hidden"
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMenuOpen}
        >
          {isMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </nav>

      {isMenuOpen && (
        <div className="border-t border-white/10 bg-[#0F1412] px-4 pb-5 pt-3 shadow-2xl md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            <Link to="/search" onClick={handleExploreClick} className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#F4F5F3] hover:bg-white/5">Explore properties</Link>
            {user && (
              <Link to="/saved" onClick={closeMenu} className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#F4F5F3] hover:bg-white/5">
                <span className="flex items-center gap-2"><Heart className="h-4 w-4" /> Saved homes</span>
                <span className="tabular-nums rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-300">{savedProperties.length}</span>
              </Link>
            )}
            <Link to="/admin" onClick={closeMenu} className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#A1ABA5] hover:bg-white/5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> Verification console
            </Link>
            <div className="my-2 border-t border-white/10" />
            {user ? (
              <button type="button" onClick={handleSignOut} className="rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[#A1ABA5] hover:bg-white/5">
                Signed in as <span className="font-semibold text-white">{user.name}</span> · Sign out
              </button>
            ) : (
              <button type="button" onClick={() => { closeMenu(); openAuthDialog(); }} className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-center text-sm font-semibold text-white hover:bg-white/10">
                Sign in or create account
              </button>
            )}
            <Link to="/post" onClick={closeMenu} className="mt-2 flex items-center justify-center gap-2 rounded-full bg-[#F4F5F3] px-4 py-3 text-sm font-semibold text-[#0B0E0D]">
              <Plus className="h-4 w-4" /> List a property
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
