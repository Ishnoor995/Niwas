import React, { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  CheckSquare,
  FileText,
  Flag,
  Users,
  History,
  CalendarCheck,
  ShieldCheck,
  ArrowLeft,
  ArrowUpRight,
  House,
  Lock,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../api/client';
import { updateSpotlight } from '../../utils/uiEffects';

export default function AdminLayout() {
  const { user, authLoading, openAuthDialog, signOut } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [counts, setCounts] = useState({});
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!user || user.role !== 'admin') return undefined;
    let active = true;
    apiRequest('/admin/dashboard')
      .then((data) => {
        if (!active || !data) return;
        setCounts({
          pendingListings: data.pendingListings || 0,
          pendingVerifierVisits: data.pendingVerifierVisits || 0,
          openReports: data.openReports || 0,
          leads: (data.openInquiries || 0) + (data.scheduledVisits || 0),
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, location.pathname]);

  const navItems = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/listings', label: 'Listings', icon: Building2 },
    {
      to: '/admin/verification',
      label: 'Verification Queue',
      icon: CheckSquare,
      badge: counts.pendingListings,
      badgeTone: 'amber',
    },
    {
      to: '/admin/verifier',
      label: 'Verifier Console',
      icon: FileText,
      badge: counts.pendingVerifierVisits,
      badgeTone: 'amber',
    },
    {
      to: '/admin/reports',
      label: 'User Reports',
      icon: Flag,
      badge: counts.openReports,
      badgeTone: 'red',
    },
    {
      to: '/admin/leads',
      label: 'Inquiries & Visits',
      icon: CalendarCheck,
      badge: counts.leads,
      badgeTone: 'emerald',
    },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/history', label: 'History', icon: History },
  ];

  const currentNav =
    navItems.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    ) || navItems[0];

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0B0E0D] text-[#F4F5F3] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-white/20 border-t-emerald-400 rounded-full animate-spin" />
          <p className="text-xs uppercase tracking-[0.22em] text-[#A1ABA5]">
            Verifying Console Session
          </p>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#0B0E0D] text-[#F4F5F3] relative isolate overflow-hidden flex items-center justify-center p-6">
        <div
          aria-hidden="true"
          className="animate-aurora pointer-events-none absolute -top-24 left-1/3 -z-20 h-96 w-96 rounded-full bg-emerald-500/20 blur-[130px]"
        />
        <div
          aria-hidden="true"
          className="animate-aurora-reverse pointer-events-none absolute bottom-0 right-1/4 -z-20 h-80 w-80 rounded-full bg-teal-400/15 blur-[120px]"
        />
        <div
          onMouseMove={updateSpotlight}
          className="glass-panel glow-card relative z-10 w-full max-w-md rounded-3xl p-8 shadow-2xl"
        >
          <div className="flex items-center justify-between mb-6">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[#F4F5F3]">
                <House className="h-[17px] w-[17px]" strokeWidth={1.9} />
              </span>
              <span className="font-display text-lg font-medium tracking-[0.14em] uppercase text-[#F4F5F3]">
                niwas<span className="text-emerald-400">.</span>
              </span>
            </Link>
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300">
              <Lock className="w-4 h-4" />
            </div>
          </div>

          <p className="text-[11px] uppercase tracking-[0.22em] text-emerald-300 mb-2">
            Restricted Workspace
          </p>
          <h1 className="font-display text-2xl font-light tracking-tight text-[#F4F5F3] mb-3">
            Verification Console Access
          </h1>
          <p className="text-sm text-[#A1ABA5] leading-relaxed mb-6">
            {user
              ? `Signed in as ${user.email} (${user.role}). Administrator credentials are required to audit listings, documents, and leads.`
              : 'Administrator credentials are required to audit property listings, inspect legal documents, and manage user leads & reports.'}
          </p>

          <div className="flex flex-col gap-3">
            {user ? (
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  openAuthDialog('login');
                }}
                className="w-full py-3 px-6 rounded-full bg-[#F4F5F3] text-[#0B0E0D] text-sm font-semibold hover:bg-white transition-colors cursor-pointer"
              >
                Switch to Administrator Account
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuthDialog('login')}
                className="w-full py-3 px-6 rounded-full bg-[#F4F5F3] text-[#0B0E0D] text-sm font-semibold hover:bg-white transition-colors cursor-pointer"
              >
                Sign in as Administrator
              </button>
            )}
            <Link
              to="/"
              className="w-full py-3 px-6 rounded-full border border-white/15 bg-white/5 text-[#F4F5F3] text-sm font-medium text-center hover:bg-white/10 transition-colors inline-flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to Marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0E0D] text-[#F4F5F3] flex flex-col relative isolate overflow-x-clip">
      {/* Shared Atmospheric Obsidian Backdrop matching Home */}
      <div
        aria-hidden="true"
        className="animate-aurora pointer-events-none fixed -top-24 left-1/4 -z-20 h-[26rem] w-[26rem] rounded-full bg-emerald-500/12 blur-[140px]"
      />
      <div
        aria-hidden="true"
        className="animate-aurora-reverse pointer-events-none fixed top-1/3 right-1/6 -z-20 h-80 w-80 rounded-full bg-teal-400/10 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-20 h-72 opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: '64px 48px',
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.85), transparent)',
        }}
      />

      {/* Sticky Glass Top Navigation matching Navbar.jsx */}
      <header
        className={`sticky top-0 z-50 border-b transition-all duration-300 backdrop-blur-xl ${
          scrolled
            ? 'border-white/15 bg-[#0B0E0D]/92 shadow-[0_12px_40px_-10px_rgba(0,0,0,0.8),0_1px_0_rgba(52,211,153,0.18)]'
            : 'border-white/10 bg-[#0B0E0D]/78'
        }`}
      >
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <Link to="/" className="group inline-flex shrink-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[#F4F5F3] transition-colors group-hover:bg-white/20">
                <House className="h-[17px] w-[17px]" strokeWidth={1.9} />
              </span>
              <span className="font-display text-xl font-medium tracking-[0.14em] uppercase text-[#F4F5F3] whitespace-nowrap">
                niwas<span className="text-emerald-400">.</span>
              </span>
            </Link>

            <div className="hidden sm:flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-dot shadow-[0_0_8px_#34D399]" />
              <span>Console</span>
            </div>
          </div>

          <div className="hidden md:flex shrink-0 items-center gap-2">
            <Link
              to="/"
              className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.12em] text-[#A1ABA5] transition-colors hover:bg-white/5 hover:text-white"
            >
              Marketplace
            </Link>
            <Link
              to="/search"
              className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.12em] text-[#A1ABA5] transition-colors hover:bg-white/5 hover:text-white"
            >
              Explore
            </Link>

            <div className="mx-0.5 h-4 w-px bg-white/12" />

            <div className="flex shrink-0 items-center gap-2 rounded-full border border-white/12 bg-white/5 py-1 pl-1.5 pr-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-bold text-[#0B0E0D]">
                {user.name?.charAt(0).toUpperCase() || 'A'}
              </span>
              <span className="max-w-28 truncate whitespace-nowrap text-xs font-medium text-[#F4F5F3]">
                {user.name?.split(' ')[0] || 'Admin'}
              </span>
              <span className="whitespace-nowrap rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                Admin
              </span>
              <button
                type="button"
                onClick={signOut}
                title="Sign out"
                aria-label="Sign out"
                className="ml-1 inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-medium text-[#6E7872] transition-colors hover:text-red-300"
              >
                <LogOut className="w-3 h-3" />
                <span className="hidden lg:inline">Sign out</span>
              </button>
            </div>

            <Link
              to="/admin/verification"
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#F4F5F3] px-4 text-xs font-semibold tracking-wide text-[#0B0E0D] shadow-sm transition-colors hover:bg-white"
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>Audit Queue</span>
              {counts.pendingListings > 0 && (
                <span className="tabular-nums rounded-full bg-[#0B0E0D] px-1.5 py-0.5 text-[10px] font-bold text-[#F4F5F3]">
                  {counts.pendingListings}
                </span>
              )}
            </Link>
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-2 md:hidden">
            <span className="text-xs font-medium text-[#A1ABA5] truncate max-w-[130px]">
              {currentNav.label}
            </span>
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#F4F5F3] transition-colors hover:bg-white/10"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Desktop Pill Sub-Nav Rail (matches Niwas pill navigation style) */}
        <div className="hidden md:block border-t border-white/10 bg-[#0B0E0D]/55">
          <nav
            className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-10 scrollbar-hide"
            aria-label="Admin sections"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs transition-all shrink-0 ${
                      isActive
                        ? 'bg-[#F4F5F3] text-[#0B0E0D] font-semibold shadow-[0_0_20px_rgba(244,245,243,0.18)]'
                        : 'text-[#A1ABA5] hover:bg-white/8 hover:text-[#F4F5F3] font-medium'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{item.label}</span>
                      {item.badge > 0 && (
                        <span
                          className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                            isActive
                              ? 'bg-[#0B0E0D] text-[#F4F5F3]'
                              : item.badgeTone === 'red'
                                ? 'bg-red-500/20 text-red-300'
                                : item.badgeTone === 'emerald'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Mobile Glass Dropdown Menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-white/10 bg-[#0F1412]/95 px-4 py-4 space-y-2 backdrop-blur-xl">
            <div className="grid grid-cols-2 gap-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-medium ${
                        isActive
                          ? 'bg-[#F4F5F3] text-[#0B0E0D] font-semibold'
                          : 'bg-white/[0.04] text-[#A1ABA5] hover:text-white'
                      }`
                    }
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge > 0 && (
                      <span className="tabular-nums text-[10px] font-bold">{item.badge}</span>
                    )}
                  </NavLink>
                );
              })}
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-1.5 text-[#A1ABA5] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Marketplace
              </Link>
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-1.5 text-red-300 hover:text-red-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out ({user.name?.split(' ')[0]})
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Stage */}
      <main className="mist-glow flex-1 min-w-0">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
          <Outlet />
        </div>
      </main>

      {/* Minimal Niwas Console Footer */}
      <footer className="relative border-t border-white/10 bg-[#0B0E0D]">
        <div className="glow-hairline pointer-events-none absolute inset-x-0 top-0 h-px" />
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 text-xs text-[#6E7872] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
          <div className="flex items-center gap-2.5">
            <span className="font-display font-medium uppercase tracking-[0.14em] text-[#A1ABA5]">
              niwas<span className="text-emerald-400">.</span>
            </span>
            <span>·</span>
            <span>Verification Integrity Console</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/search" className="inline-flex items-center gap-1 hover:text-[#F4F5F3] transition-colors">
              <span>Live Marketplace</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <Link to="/admin/history" className="hover:text-[#F4F5F3] transition-colors">
              Audit Ledger
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
