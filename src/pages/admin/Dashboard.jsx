import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import {
  Building2,
  ShieldCheck,
  Clock,
  Flag,
  AlertTriangle,
  Award,
  ArrowUpRight,
  Activity,
  FileText,
  CalendarCheck,
  Users,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { updateSpotlight } from '../../utils/uiEffects';

export default function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const [dashData, historyData] = await Promise.all([
          apiRequest('/admin/dashboard'),
          apiRequest('/admin/history'),
        ]);
        if (!active) return;
        setDashboard(dashData || {});
        setRecentActivity(Array.isArray(historyData?.items) ? historyData.items.slice(0, 6) : []);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load dashboard metrics');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="h-28 glass-panel rounded-3xl animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-28 glass-panel rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-32 glass-panel rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-panel border-red-400/30 rounded-3xl p-6 text-red-300 text-sm">
        {error}
      </div>
    );
  }

  const totalListings = dashboard?.totalListings ?? 0;
  const verifiedListings = dashboard?.verifiedListings ?? 0;
  const avgTrust = dashboard?.averageTrustScore ?? 0;
  const verifiedPct = totalListings ? Math.round((verifiedListings / totalListings) * 100) : 0;

  const totalCount = Math.max(1, totalListings);
  const publishedPct = Math.round(((dashboard?.publishedListings ?? 0) / totalCount) * 100);
  const pendingPct = Math.round(((dashboard?.pendingListings ?? 0) / totalCount) * 100);
  const rejectedPct = Math.round(((dashboard?.rejectedListings ?? 0) / totalCount) * 100);

  const opsCards = [
    {
      code: '/01',
      label: 'Pending Verification',
      value: dashboard?.pendingListings ?? 0,
      hint: 'Listings awaiting field & document sign-off',
      to: '/admin/verification',
      icon: Clock,
      tone: 'bg-amber-500/15 text-amber-300 border-amber-400/25',
    },
    {
      code: '/02',
      label: 'Reported Listings',
      value: dashboard?.reportedListings ?? 0,
      hint: 'Flagged for price, status, or reality audit',
      to: '/admin/reports',
      icon: Flag,
      tone: 'bg-red-500/15 text-red-300 border-red-400/25',
    },
    {
      code: '/03',
      label: 'Verifier Visits',
      value: dashboard?.pendingVerifierVisits ?? 0,
      hint: `${dashboard?.fraudFlaggedListings ?? 0} listings flagged by anti-fraud checks`,
      to: '/admin/verifier',
      icon: FileText,
      tone: 'bg-amber-500/15 text-amber-300 border-amber-400/25',
    },
    {
      code: '/04',
      label: 'Active Visits',
      value: dashboard?.scheduledVisits ?? 0,
      hint: 'Scheduled buyer physical walkthroughs',
      to: '/admin/leads',
      icon: CalendarCheck,
      tone: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
    },
    {
      code: '/05',
      label: 'Open Inquiries',
      value: dashboard?.openInquiries ?? 0,
      hint: 'Buyer-to-owner messages awaiting closeout',
      to: '/admin/leads',
      icon: Activity,
      tone: 'bg-teal-500/15 text-teal-300 border-teal-400/25',
    },
    {
      code: '/06',
      label: 'Registered Accounts',
      value: dashboard?.totalUsers ?? 0,
      hint: `${dashboard?.expiredVerification ?? 0} listings stale (>14d verification window)`,
      to: '/admin/users',
      icon: Users,
      tone: 'bg-white/8 text-[#F4F5F3] border-white/15',
    },
  ];

  const workflows = [
    {
      num: '/01',
      title: 'Audit Pending Queue',
      detail: 'Inspect 5-point checks, add field notes, and publish verified homes.',
      to: '/admin/verification',
    },
    {
      num: '/02',
      title: 'Field Verifier Visits',
      detail: 'Verify owner selfie, sight original papers in person (no copies), and log GPS photos.',
      to: '/admin/verifier',
    },
    {
      num: '/03',
      title: 'Investigate User Reports',
      detail: 'Resolve community-flagged availability or pricing discrepancies.',
      to: '/admin/reports',
    },
    {
      num: '/04',
      title: 'Manage Visits & Leads',
      detail: 'Coordinate physical walkthroughs and track owner response status.',
      to: '/admin/leads',
    },
  ];

  return (
    <div className="space-y-12">
      {/* SECTION 01: Hero Stage + Frosted Trust Pulse Widget (mirrors Home Slide 01) */}
      <section className="relative">
        <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] uppercase tracking-[0.18em] text-[#A1ABA5]">
          <span className="inline-flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
            <span>Niwas Verification Standard</span>
          </span>
          <span className="hidden sm:inline text-[#6E7872]">
            Chandigarh · Mohali · Delhi NCR · Bangalore · Mumbai
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-dot shadow-[0_0_10px_#34D399]" />
            Live checks
          </span>
        </div>

        <div className="mt-6 grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h1 className="font-display text-4xl font-light tracking-tight text-[#F4F5F3] sm:text-5xl lg:text-6xl">
              Marketplace{' '}
              <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-emerald-400 bg-clip-text font-medium text-transparent">
                integrity
              </span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#A1ABA5]">
              Dated physical inspection logs, document verification reviews, and live user reports — unified in one transparent audit workspace.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/admin/verification"
                className="inline-flex items-center gap-2 rounded-full bg-[#F4F5F3] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#0B0E0D] shadow-[0_0_28px_rgba(244,245,243,0.22)] transition-all hover:scale-[1.02] hover:bg-white"
              >
                <span>Open Review Queue</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                to="/admin/leads"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-[#F4F5F3] backdrop-blur-md transition-colors hover:border-emerald-400/40 hover:bg-white/10"
              >
                <CalendarCheck className="h-3.5 w-3.5 text-emerald-300" />
                <span>Inquiries &amp; Visits</span>
              </Link>
              <Link
                to="/admin/listings"
                className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.03] px-4 py-2.5 text-xs font-medium text-[#A1ABA5] transition-colors hover:text-white hover:bg-white/8"
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>Browse Inventory</span>
              </Link>
            </div>
          </div>

          {/* Frosted Trust Verification Card mirroring Home Hero Trust Widget */}
          <div className="lg:col-span-4">
            <div
              onMouseMove={updateSpotlight}
              className="glass-panel glow-card rounded-2xl p-5"
            >
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#A1ABA5]">
                <span>Portfolio Trust Pulse</span>
                <ShieldCheck className="h-4 w-4 text-emerald-300" />
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="font-display tabular-nums text-4xl font-light text-[#F4F5F3]">
                  {avgTrust}
                  <span className="text-base text-[#6E7872]">/100</span>
                </span>
                <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  {verifiedPct}% Verified
                </span>
              </div>

              <div className="mt-3.5 flex items-center gap-3">
                <div className="h-[4px] flex-1 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 transition-all duration-700"
                    style={{ width: `${Math.min(100, avgTrust)}%` }}
                  />
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-[#A1ABA5]">
                <span>
                  {verifiedListings} of {totalListings} verified homes
                </span>
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <AlertTriangle className="h-3 w-3" />
                  {dashboard?.expiredVerification ?? 0} stale (&gt;14d)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Signature 4-Column Hairline Metrics Strip (mirrors Home Slide 02) */}
        <div className="mt-10 grid grid-cols-2 border-y border-white/10 sm:grid-cols-4 sm:divide-x sm:divide-white/10">
          <Link
            to="/admin/listings"
            className="group py-5 pr-4 transition-colors hover:bg-white/[0.02] sm:pr-6"
          >
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6E7872]">
              <span>/01 Registry</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100 text-emerald-300" />
            </div>
            <p className="font-display tabular-nums mt-2 text-4xl font-light text-white sm:text-5xl">
              {totalListings}
            </p>
            <p className="mt-1.5 text-xs text-[#A1ABA5]">Total audited properties</p>
          </Link>

          <Link
            to="/admin/listings"
            className="group py-5 pl-4 transition-colors hover:bg-white/[0.02] sm:px-6"
          >
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6E7872]">
              <span>/02 Trusted</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100 text-emerald-300" />
            </div>
            <p className="font-display tabular-nums mt-2 text-4xl font-light text-emerald-300 sm:text-5xl">
              {verifiedListings}
            </p>
            <p className="mt-1.5 text-xs text-[#A1ABA5]">Homes scoring 70+ trust</p>
          </Link>

          <Link
            to="/admin/verification"
            className="group border-t border-white/10 py-5 pr-4 transition-colors hover:bg-white/[0.02] sm:border-t-0 sm:px-6"
          >
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6E7872]">
              <span>/03 Queue</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100 text-amber-300" />
            </div>
            <p className="font-display tabular-nums mt-2 text-4xl font-light text-amber-300 sm:text-5xl">
              {dashboard?.pendingListings ?? 0}
            </p>
            <p className="mt-1.5 text-xs text-[#A1ABA5]">
              Pending audit · {dashboard?.pendingVerifierVisits ?? 0} visits queued
            </p>
          </Link>

          <Link
            to="/admin/reports"
            className="group border-t border-white/10 py-5 pl-4 transition-colors hover:bg-white/[0.02] sm:border-t-0 sm:pl-6"
          >
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6E7872]">
              <span>/04 Moderation</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100 text-emerald-300" />
            </div>
            <p className="font-display tabular-nums mt-2 text-4xl font-light text-white sm:text-5xl">
              {dashboard?.openReports ?? 0}
            </p>
            <p className="mt-1.5 text-xs text-[#A1ABA5]">Open buyer reality reports</p>
          </Link>
        </div>
      </section>

      {/* SECTION 02: Operational Telemetry Matrix (Glow-Cards) */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
              Operations Matrix
            </p>
            <h2 className="font-display mt-1.5 text-2xl font-light tracking-tight text-white sm:text-3xl">
              Queue, compliance &amp;{' '}
              <span className="font-medium text-[#A1ABA5]">buyer activity</span>
            </h2>
          </div>
          <Link
            to="/admin/listings"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#A1ABA5] hover:text-emerald-300 transition-colors"
          >
            <span>All listings</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {opsCards.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.to}
                onMouseMove={updateSpotlight}
                className="glass-panel glow-card group flex flex-col justify-between rounded-2xl p-5 hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="font-display text-[11px] font-semibold tracking-widest text-[#6E7872] group-hover:text-emerald-300 transition-colors">
                      {item.code}
                    </span>
                    <p className="mt-2 text-xs uppercase tracking-[0.14em] text-[#A1ABA5]">
                      {item.label}
                    </p>
                  </div>
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-transform group-hover:scale-105 ${item.tone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                </div>

                <div className="mt-5 flex items-baseline justify-between gap-3">
                  <span className="font-display tabular-nums text-3xl font-light text-[#F4F5F3]">
                    {item.value}
                  </span>
                  <span className="text-[11px] text-[#6E7872] text-right line-clamp-1">
                    {item.hint}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* SECTION 03: Inventory Health & Market Geography */}
      <section className="relative pt-2">
        <div className="glow-hairline pointer-events-none absolute inset-x-0 top-0 h-px mb-6" />
        <div className="grid grid-cols-1 gap-6 pt-8 lg:grid-cols-2">
          <div
            onMouseMove={updateSpotlight}
            className="glass-panel glow-card rounded-3xl p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300 mb-1">
                  Inventory Composition
                </p>
                <h2 className="font-display text-xl font-light text-[#F4F5F3]">
                  Listing Status Distribution
                </h2>
              </div>
              <Award className="h-4 w-4 text-emerald-300 shrink-0" />
            </div>

            <div className="h-3 w-full rounded-full overflow-hidden bg-white/8 flex">
              <div className="bg-emerald-400 transition-all" style={{ width: `${publishedPct}%` }} />
              <div className="bg-amber-400 transition-all" style={{ width: `${pendingPct}%` }} />
              <div className="bg-red-400 transition-all" style={{ width: `${rejectedPct}%` }} />
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#0B0E0D]/80 border border-white/10">
                <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" /> Published
                </span>
                <p className="font-display tabular-nums mt-1.5 text-xl font-light text-white">
                  {dashboard?.publishedListings ?? 0}{' '}
                  <span className="text-xs text-[#6E7872]">({publishedPct}%)</span>
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#0B0E0D]/80 border border-white/10">
                <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
                  <span className="h-2 w-2 rounded-full bg-amber-400" /> Pending
                </span>
                <p className="font-display tabular-nums mt-1.5 text-xl font-light text-white">
                  {dashboard?.pendingListings ?? 0}{' '}
                  <span className="text-xs text-[#6E7872]">({pendingPct}%)</span>
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#0B0E0D]/80 border border-white/10">
                <span className="inline-flex items-center gap-1.5 text-red-300 font-medium">
                  <span className="h-2 w-2 rounded-full bg-red-400" /> Rejected
                </span>
                <p className="font-display tabular-nums mt-1.5 text-xl font-light text-white">
                  {dashboard?.rejectedListings ?? 0}{' '}
                  <span className="text-xs text-[#6E7872]">({rejectedPct}%)</span>
                </p>
              </div>
            </div>
          </div>

          <div
            onMouseMove={updateSpotlight}
            className="glass-panel glow-card rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300 mb-1">
                  Active Geography
                </p>
                <h2 className="font-display text-xl font-light text-[#F4F5F3]">
                  City Trust Breakdown
                </h2>
              </div>
              <MapPin className="w-4 h-4 text-emerald-300 shrink-0" />
            </div>

            <div className="space-y-3">
              {(dashboard?.cityBreakdown || []).map((item) => (
                <div key={item.city} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F4F5F3]">{item.city}</span>
                    <span className="tabular-nums text-[#A1ABA5]">
                      {item.count} {item.count === 1 ? 'listing' : 'listings'} · Trust{' '}
                      <span className="text-emerald-300 font-medium">{item.avgTrust}/100</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300"
                      style={{ width: `${Math.min(100, item.avgTrust)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 04: Watermark Audit Trail & Numbered Workflows (mirrors Home Slide 03 & Slide 05) */}
      <section className="relative isolate overflow-hidden pt-2">
        <div className="glow-hairline pointer-events-none absolute inset-x-0 top-0 h-px" />
        <div
          aria-hidden="true"
          className="font-display pointer-events-none absolute inset-x-0 top-8 -z-10 select-none text-center text-[clamp(3.2rem,11vw,9rem)] font-bold uppercase tracking-tight text-white/[0.025]"
        >
          AUDIT LEDGER
        </div>

        <div className="grid grid-cols-1 gap-6 pt-8 lg:grid-cols-12">
          <div
            onMouseMove={updateSpotlight}
            className="lg:col-span-7 glass-panel glow-card rounded-3xl p-6"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300 mb-1">
                  Immutable Log
                </p>
                <h2 className="font-display text-xl font-light text-[#F4F5F3]">
                  Recent Verification Activity
                </h2>
              </div>
              <Link
                to="/admin/history"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#A1ABA5] hover:border-emerald-400/35 hover:text-emerald-300 transition-colors"
              >
                <span>View full log</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {recentActivity.length === 0 ? (
              <p className="text-sm text-[#7A857F] py-8 text-center">
                No recent verification events recorded.
              </p>
            ) : (
              <div className="divide-y divide-white/10">
                {recentActivity.map((event, index) => {
                  const eventTimestamp = event.date || event.createdAt;
                  return (
                    <div
                      key={event.id || index}
                      className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#F4F5F3] truncate">
                            {event.propertyTitle || 'Property Update'}
                          </p>
                          <p className="text-xs text-[#A1ABA5] mt-0.5 line-clamp-1">
                            <span className="text-emerald-300">{event.event}</span>
                            {event.detail ? ` — ${event.detail}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] text-[#7A857F] whitespace-nowrap shrink-0 tabular-nums">
                        {eventTimestamp
                          ? formatDistanceToNow(new Date(eventTimestamp), { addSuffix: true })
                          : 'Recently'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div
            onMouseMove={updateSpotlight}
            className="lg:col-span-5 glass-panel glow-card rounded-3xl p-6 space-y-4"
          >
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300 mb-1">
                Priority Workflows
              </p>
              <h2 className="font-display text-xl font-light text-[#F4F5F3]">
                Verification Pillars
              </h2>
            </div>

            <div className="divide-y divide-white/10 border-t border-white/10">
              {workflows.map((wf) => (
                <Link
                  key={wf.num}
                  to={wf.to}
                  className="group block py-3.5 first:pt-4 last:pb-0 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-display text-[11px] font-semibold tracking-widest text-[#6E7872] group-hover:text-emerald-300 transition-colors">
                        {wf.num}
                      </span>
                      <span className="text-sm font-medium text-[#F4F5F3] group-hover:text-emerald-300 transition-colors">
                        {wf.title}
                      </span>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[#7A857F] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-300 shrink-0" />
                  </div>
                  <p className="mt-1 pl-8 text-xs text-[#7A857F] leading-relaxed">
                    {wf.detail}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
