import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock3,
  FileCheck2,
  MapPin,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import SearchBar from '../components/SearchBar';
import PropertyCard from '../components/PropertyCard';
import { popularLocations } from '../data/properties';
import { useApp } from '../context/AppContext';

const HERO_SLIDES = [
  {
    id: '01',
    city: 'Chandigarh',
    title: 'Sector 9 Courtyard Villa',
    subtitle: 'Physical site inspection, GPS geotagging, and sale deed continuity verified in the open.',
    image: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1800&q=85',
    trustScore: 94,
    lastCheck: '2 hours ago',
    layers: 'Location GPS · Owner ID · Document ledger',
  },
  {
    id: '02',
    city: 'Delhi NCR',
    title: 'Vasant Vihar Sky Residence',
    subtitle: 'Full layout compliance check and live owner availability confirmed before your walkthrough.',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=85',
    trustScore: 96,
    lastCheck: '4 hours ago',
    layers: 'Sanctioned Plan · Live Status · Tax Receipts',
  },
  {
    id: '03',
    city: 'Bangalore',
    title: 'Indiranagar Glass Pavilion',
    subtitle: 'Dated photographic audit with zero duplicate broker listings or phantom price quotes.',
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=85',
    trustScore: 92,
    lastCheck: '1 hour ago',
    layers: 'Field Photos · Society NOC · Direct Owner',
  },
  {
    id: '04',
    city: 'Mumbai',
    title: 'Worli Horizon Penthouse',
    subtitle: 'Encumbrance disclosures, society clearances, and asking price ledger reviewed line by line.',
    image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1800&q=85',
    trustScore: 95,
    lastCheck: '3 hours ago',
    layers: 'Title Chain · 24h Freshness · Audit Log',
  },
];

const SLIDE_DURATION_MS = 5500;

const SLIDES_META = [
  { id: 'slide-hero', num: '01', label: 'Hero' },
  { id: 'slide-standard', num: '02', label: 'Standard' },
  { id: 'slide-audit', num: '03', label: 'Field Audit' },
  { id: 'slide-homes', num: '04', label: 'Checked Homes' },
  { id: 'slide-docs', num: '05', label: 'Documentation' },
  { id: 'slide-markets', num: '06', label: 'Markets' },
  { id: 'slide-loop', num: '07', label: 'Truth Loop' },
  { id: 'slide-closing', num: '08', label: 'Start' },
];

const evidenceColumns = [
  {
    num: '/01',
    icon: Building2,
    title: 'PHYSICAL EXISTENCE',
    detail: 'Field inspections verify the building stands at the exact address and matches real photographs.',
    image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600&h=500&fit=crop',
  },
  {
    num: '/02',
    icon: Clock3,
    title: 'LIVE AVAILABILITY',
    detail: 'Every availability confirmation expires automatically so stale listings never waste your visit.',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&h=500&fit=crop',
  },
  {
    num: '/03',
    icon: UserRoundCheck,
    title: 'IDENTITY VERIFIED',
    detail: 'Clear distinction between verified property owners and brokers with transparent response metrics.',
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=600&h=500&fit=crop',
  },
  {
    num: '/04',
    icon: FileCheck2,
    title: 'DOCUMENT CLARITY',
    detail: 'Line-by-line review of deeds, tax receipts, and approvals—clearly noting what is pending.',
    image: 'https://images.unsplash.com/photo-1574362848149-11496d93a7c7?w=600&h=500&fit=crop',
  },
];

const documentMatrix = [
  {
    title: 'Sale Deed Verification',
    detail: 'Chain of ownership paperwork checked for submission completeness and owner name match.',
  },
  {
    title: 'Property Tax Receipts',
    detail: 'Latest municipal tax receipts inspected for property continuity and current payment standing.',
  },
  {
    title: 'Building & Layout Approval',
    detail: 'Sanctioned plan compliance and floor configuration verified against physical inspection.',
  },
  {
    title: 'Society & Builder NOC',
    detail: 'Transfer permissions and society clearance certificates reviewed where applicable.',
  },
  {
    title: 'Encumbrance Status',
    detail: 'Charge and lien disclosures flagged clearly as reviewed, pending, or not provided.',
  },
  {
    title: 'Zero Exposure Privacy',
    detail: 'Raw owner IDs and sensitive deeds stay encrypted—only verification results are published.',
  },
];

function updateSpotlight(e) {
  const rect = e.currentTarget.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 100;
  const y = ((e.clientY - rect.top) / rect.height) * 100;
  e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`);
  e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`);
}

function LocationCard({ location, index, onClick }) {
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const fallbackGradients = [
    'from-[#141F1B] via-[#1C2A24] to-[#0B0E0D]',
    'from-[#1A1D1B] via-[#252A27] to-[#0B0E0D]',
  ];

  const handleMouseMove = (e) => {
    updateSpotlight(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -py * 8, y: px * 8 });
  };

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      style={{
        transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) translateY(${tilt.x !== 0 || tilt.y !== 0 ? '-4px' : '0px'})`,
      }}
      className="glow-card group relative isolate aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#121715] text-left transition-all duration-300"
    >
      {!imageUnavailable ? (
        <img
          src={location.image}
          alt={location.name}
          loading="lazy"
          onError={() => setImageUnavailable(true)}
          className="absolute inset-0 -z-20 h-full w-full object-cover opacity-80 transition-all duration-700 group-hover:scale-108 group-hover:opacity-95"
        />
      ) : (
        <div className={`absolute inset-0 -z-20 bg-gradient-to-br ${fallbackGradients[index % fallbackGradients.length]}`}>
          <Building2 className="absolute -bottom-4 right-2 h-32 w-32 text-white/10" strokeWidth={1} />
        </div>
      )}

      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0B0E0D] via-[#0B0E0D]/35 to-transparent" />

      <div className="absolute inset-x-4 bottom-4 flex items-center justify-between text-[#F4F5F3]">
        <span className="font-display text-lg font-medium tracking-tight sm:text-xl">{location.name}</span>
        <ArrowRight className="h-4 w-4 -translate-x-1 text-emerald-300 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
      </div>
    </button>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { properties, apiStatus, setFilters } = useApp();

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [heroTilt, setHeroTilt] = useState({ x: 0, y: 0 });
  const [activeChapter, setActiveChapter] = useState('slide-hero');

  const featuredProperties = properties
    .filter((property) => (property.trustScore?.total || 0) >= 80)
    .sort((a, b) => (b.trustScore?.total || 0) - (a.trustScore?.total || 0))
    .slice(0, 4);

  const quickCities = ['Chandigarh', 'Mohali', 'Delhi NCR', 'Bangalore', 'Mumbai'];
  const currentSlide = HERO_SLIDES[activeSlideIndex];

  const nextSlide = useCallback(() => {
    setActiveSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setActiveSlideIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  }, []);

  // Auto-advance Hero & Orb 3D Slideshow
  useEffect(() => {
    if (isPaused) return undefined;
    const timer = setInterval(nextSlide, SLIDE_DURATION_MS);
    return () => clearInterval(timer);
  }, [isPaused, nextSlide]);

  // Whole-Page Slideshow Intersection Observer (Chapter tracking + 3D reveal)
  useEffect(() => {
    const chapterEls = Array.from(document.querySelectorAll('[data-slide-id]'));
    const revealEls = Array.from(document.querySelectorAll('.slide-chapter'));

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '60px 0px 60px 0px' }
    );

    revealEls.forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight + 60) {
        el.classList.add('is-visible');
      } else {
        revealObserver.observe(el);
      }
    });

    const chapterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('data-slide-id');
            if (id) setActiveChapter(id);
          }
        });
      },
      { threshold: 0.3 }
    );

    chapterEls.forEach((el) => chapterObserver.observe(el));

    return () => {
      revealObserver.disconnect();
      chapterObserver.disconnect();
    };
  }, []);

  const handleHeroMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setHeroTilt({
      x: Number((-py * 4.5).toFixed(2)),
      y: Number((px * 4.5).toFixed(2)),
    });
  };

  const scrollToSlide = (slideId) => {
    const target = document.getElementById(slideId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const stepChapter = (delta) => {
    const idx = SLIDES_META.findIndex((s) => s.id === activeChapter);
    const nextIdx = Math.max(0, Math.min(SLIDES_META.length - 1, (idx === -1 ? 0 : idx) + delta));
    scrollToSlide(SLIDES_META[nextIdx].id);
  };

  return (
    <div className="relative min-h-screen bg-[#0B0E0D] text-[#F4F5F3]">
      <Navbar />

      {/* Floating Desktop Whole-Page Slideshow Chapter Navigator */}
      <aside
        aria-label="Presentation slide navigation"
        className="glass-panel fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-1.5 rounded-full px-2 py-3 shadow-[0_20px_50px_rgba(0,0,0,0.75)] xl:flex"
      >
        <button
          type="button"
          onClick={() => stepChapter(-1)}
          aria-label="Previous slide section"
          className="flex h-7 w-7 items-center justify-center rounded-full text-[#A1ABA5] transition-colors hover:bg-white/10 hover:text-white"
        >
          <ChevronUp className="h-3.5 w-3.5" />
        </button>

        <div className="my-1 flex flex-col items-center gap-2">
          {SLIDES_META.map((slide) => {
            const isActive = activeChapter === slide.id;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => scrollToSlide(slide.id)}
                title={`${slide.num} — ${slide.label}`}
                aria-label={`Jump to ${slide.label}`}
                className="group relative flex h-6 w-6 items-center justify-center"
              >
                <span
                  className={`block rounded-full transition-all duration-300 ${
                    isActive
                      ? 'h-4 w-2 bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]'
                      : 'h-1.5 w-1.5 bg-white/25 group-hover:scale-125 group-hover:bg-white/75'
                  }`}
                />
                <span className="pointer-events-none absolute right-9 whitespace-nowrap rounded-full border border-white/15 bg-[#121715]/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F4F5F3] opacity-0 shadow-lg backdrop-blur-md transition-all duration-200 group-hover:-translate-x-1 group-hover:opacity-100">
                  {slide.label}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => stepChapter(1)}
          aria-label="Next slide section"
          className="flex h-7 w-7 items-center justify-center rounded-full text-[#A1ABA5] transition-colors hover:bg-white/10 hover:text-white"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </aside>

      <main>
        {apiStatus === 'offline' && (
          <div className="border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-center text-xs font-medium text-amber-300">
            API offline — displaying cached demonstration listings.
          </div>
        )}

        {/* SLIDE 01: 3D Architectural Interactive Slideshow Hero */}
        <section
          id="slide-hero"
          data-slide-id="slide-hero"
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={() => setHeroTilt({ x: 0, y: 0 })}
          className="perspective-hero relative isolate overflow-hidden border-b border-white/10 bg-[#0B0E0D]"
        >
          {/* Multi-Slide 3D Parallax Ken Burns Backdrop */}
          <div
            className="pointer-events-none absolute inset-0 -z-30 overflow-hidden transition-transform duration-300 ease-out"
            style={{
              transform: `translate3d(${heroTilt.y * -2.2}px, ${heroTilt.x * 2.2}px, 0) scale(1.06)`,
            }}
          >
            {HERO_SLIDES.map((slide, idx) => (
              <img
                key={slide.id}
                src={slide.image}
                alt={`${slide.city} — ${slide.title}`}
                className={`absolute inset-0 h-full w-full object-cover object-center transition-all duration-1000 ease-out ${
                  idx === activeSlideIndex
                    ? 'animate-ken-burns opacity-60 scale-100'
                    : 'opacity-0 scale-105'
                }`}
              />
            ))}
          </div>

          {/* Floating 3D Ambient Aurora Glows & Perspective Grid Floor */}
          <div
            aria-hidden="true"
            className="animate-aurora pointer-events-none absolute -top-24 left-1/4 -z-20 h-96 w-96 rounded-full bg-emerald-500/20 blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="animate-aurora-reverse pointer-events-none absolute bottom-10 right-1/5 -z-20 h-80 w-80 rounded-full bg-teal-400/15 blur-[110px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 -z-20 h-64 opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
              backgroundSize: '64px 48px',
              transform: 'perspective(650px) rotateX(64deg) translateY(35%)',
              maskImage: 'linear-gradient(to top, rgba(0,0,0,0.85), transparent)',
            }}
          />

          {/* Cinematic Obsidian Vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              background:
                'linear-gradient(180deg, rgba(11,14,13,0.78) 0%, rgba(11,14,13,0.34) 40%, rgba(11,14,13,0.96) 100%)',
            }}
          />

          <div className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:px-10">
            {/* Top Slideshow Meta Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] uppercase tracking-[0.18em] text-[#A1ABA5]">
              <span className="inline-flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                <span>{currentSlide.city} · {currentSlide.title}</span>
              </span>
              <span className="hidden sm:inline">Chandigarh · Delhi NCR · Bangalore · Mumbai</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-dot shadow-[0_0_10px_#34D399]" />
                Live checks
              </span>
            </div>

            {/* 3D Mouse-Tracked Wordmark Stage */}
            <div
              className="preserve-3d mt-6 text-center transition-transform duration-300 ease-out sm:mt-8"
              style={{
                transform: `perspective(1400px) rotateX(${heroTilt.x * 0.75}deg) rotateY(${heroTilt.y * 0.75}deg)`,
              }}
            >
              <div className="relative inline-block">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-32 w-4/5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400/15 blur-3xl"
                />
                <h1 className="font-display select-none text-[clamp(3.2rem,11vw,8.5rem)] font-light uppercase leading-[0.88] tracking-[-0.04em] text-[#F4F5F3] drop-shadow-[0_18px_45px_rgba(0,0,0,0.85)]">
                  NIWAS
                  <span className="block bg-gradient-to-b from-white via-white/90 to-white/55 bg-clip-text text-[clamp(2.2rem,7vw,5.6rem)] font-normal tracking-[0.06em] text-transparent">
                    VERIFIED HOMES
                  </span>
                </h1>
              </div>
            </div>

            {/* Split Hero Lower Row: Minimal Trust Widget + Welcome CTA & Quiet Dot Controls */}
            <div className="mt-10 grid items-end gap-8 md:mt-14 md:grid-cols-12">
              <div className="md:col-span-5 lg:col-span-4">
                <div
                  className="max-w-[260px] rounded-2xl border border-white/10 bg-[#0B0E0D]/55 p-4 backdrop-blur-md transition-transform duration-300 ease-out"
                  style={{
                    transform: `perspective(1100px) rotateX(${heroTilt.x * 0.65}deg) rotateY(${heroTilt.y * 0.65}deg)`,
                  }}
                >
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#A1ABA5]">
                    <span>Trust Verification</span>
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-300/80" />
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/15">
                      <div
                        className="h-full rounded-full bg-emerald-300/90 transition-all duration-700 ease-out"
                        style={{ width: `${currentSlide.trustScore}%` }}
                      />
                    </div>
                    <span className="font-display tabular-nums text-xs font-medium text-[#F4F5F3]">
                      {currentSlide.trustScore}%
                    </span>
                  </div>

                  <p className="mt-2.5 truncate text-[11px] text-[#A1ABA5]">
                    {currentSlide.city} · Verified {currentSlide.lastCheck}
                  </p>
                </div>
              </div>

              <div className="md:col-span-7 md:text-right lg:col-span-8">
                <h2 className="font-display text-2xl font-light tracking-tight text-white sm:text-4xl">
                  Find a home you can{' '}
                  <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-emerald-400 bg-clip-text font-medium text-transparent">
                    actually trust
                  </span>
                </h2>
                <p
                  key={currentSlide.id}
                  className="animate-fade-in mt-3 max-w-md text-sm leading-relaxed text-[#A1ABA5] md:ml-auto"
                >
                  {currentSlide.subtitle}
                </p>

                {/* Primary CTA + Minimal Unnumbered Dot Controls */}
                <div className="mt-6 flex flex-wrap items-center gap-4 md:justify-end">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={prevSlide}
                      aria-label="Previous hero slide"
                      className="flex h-7 w-7 items-center justify-center rounded-full text-white/50 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <div className="flex items-center gap-1.5">
                      {HERO_SLIDES.map((s, idx) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setActiveSlideIndex(idx)}
                          aria-label={`Show ${s.city} slide`}
                          className={`relative h-1.5 overflow-hidden rounded-full transition-all duration-300 ${
                            idx === activeSlideIndex
                              ? 'w-7 bg-white/25'
                              : 'w-1.5 bg-white/25 hover:bg-white/60'
                          }`}
                        >
                          {idx === activeSlideIndex && !isPaused && (
                            <span
                              key={`prog-${activeSlideIndex}`}
                              style={{ '--slide-duration': `${SLIDE_DURATION_MS}ms` }}
                              className="animate-slide-progress absolute inset-0 rounded-full bg-emerald-300"
                            />
                          )}
                          {idx === activeSlideIndex && isPaused && (
                            <span className="absolute inset-0 rounded-full bg-emerald-300" />
                          )}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsPaused((p) => !p)}
                      aria-label={isPaused ? 'Resume slideshow' : 'Pause slideshow'}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-white/50 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      {isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={nextSlide}
                      aria-label="Next hero slide"
                      className="flex h-7 w-7 items-center justify-center rounded-full text-white/50 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <Link
                    to="/search"
                    className="inline-flex items-center gap-2 rounded-full bg-[#F4F5F3] px-6 py-3 text-xs font-semibold tracking-wide text-[#0B0E0D] shadow-[0_0_32px_rgba(244,245,243,0.28)] transition-all hover:scale-[1.02] hover:bg-white sm:text-sm"
                  >
                    <span>Explore Verified Properties</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Integrated Search Bar with Ambient Focus Halo */}
            <div className="mt-10">
              <SearchBar large />
              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 text-xs">
                <span className="font-medium text-[#6E7872]">Quick search:</span>
                {quickCities.map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => {
                      setFilters({ city, search: city, listingType: '' });
                      navigate(`/search?city=${encodeURIComponent(city)}`);
                    }}
                    className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-medium text-[#A1ABA5] backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-emerald-400/40 hover:bg-white/10 hover:text-white hover:shadow-[0_0_20px_rgba(52,211,153,0.2)]"
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SLIDE 02: Brand Split + Hairline KPI Strip */}
        <section
          id="slide-standard"
          data-slide-id="slide-standard"
          className="mist-glow relative overflow-hidden border-b border-white/10 bg-[#0F1412] px-4 py-16 sm:px-6 sm:py-20 lg:px-10"
        >
          <div className="glow-hairline pointer-events-none absolute inset-x-0 top-0 h-px" />
          <div className="slide-chapter mx-auto max-w-7xl">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6E7872]">
                  Transparency Built for Serious Buyers
                </p>
                <h2 className="font-display mt-4 text-4xl font-light uppercase tracking-tight text-white sm:text-5xl">
                  NIWAS <span className="block text-[#A1ABA5]">STANDARD</span>
                </h2>
                <p className="mt-5 max-w-md text-sm leading-relaxed text-[#A1ABA5]">
                  Incumbent portals optimize for listing volume—leaving outdated and duplicate flats online. We publish dated verification trails so every square foot and asking price is accountable.
                </p>
                <div
                  onMouseMove={updateSpotlight}
                  className="glow-card mt-6 inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3"
                >
                  <img
                    src={HERO_SLIDES[2].image}
                    alt="Verified interior preview"
                    className="h-14 w-20 rounded-xl object-cover"
                  />
                  <div>
                    <p className="text-xs font-semibold text-white">10,000 trustworthy homes</p>
                    <p className="text-[11px] text-[#A1ABA5]">&gt; 100,000 unverified listings</p>
                  </div>
                </div>
              </div>

              <div className="perspective-card lg:col-span-6">
                <div
                  onMouseMove={updateSpotlight}
                  className="glow-card group relative overflow-hidden rounded-3xl border border-white/12 bg-[#121715]"
                >
                  <img
                    src={HERO_SLIDES[1].image}
                    alt="Architectural home exterior"
                    className="h-72 w-full object-cover transition-transform duration-700 group-hover:scale-105 sm:h-80"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0E0D]/80 via-transparent to-transparent" />
                  <div className="glass-panel absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl px-4 py-2.5 text-xs">
                    <span className="font-medium text-white">Dated Audit Ledger</span>
                    <span className="text-emerald-300">100% Evidence Backed</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 4-Column Hairline Metrics Strip */}
            <div className="mt-14 grid grid-cols-2 border-t border-white/10 pt-8 sm:grid-cols-4 sm:divide-x sm:divide-white/10">
              <div className="py-4 transition-colors hover:bg-white/[0.02] sm:pr-6">
                <p className="font-display tabular-nums text-4xl font-light text-white sm:text-5xl">100</p>
                <p className="mt-2 text-xs text-[#A1ABA5]">Point transparent trust score</p>
              </div>
              <div className="py-4 transition-colors hover:bg-white/[0.02] sm:px-6">
                <p className="font-display tabular-nums text-4xl font-light text-white sm:text-5xl">
                  {properties.length}+
                </p>
                <p className="mt-2 text-xs text-[#A1ABA5]">Active audited properties</p>
              </div>
              <div className="py-4 transition-colors hover:bg-white/[0.02] sm:px-6">
                <p className="font-display tabular-nums text-4xl font-light text-emerald-300 sm:text-5xl">24h</p>
                <p className="mt-2 text-xs text-[#A1ABA5]">Fresh availability window</p>
              </div>
              <div className="py-4 transition-colors hover:bg-white/[0.02] sm:pl-6">
                <p className="font-display tabular-nums text-4xl font-light text-white sm:text-5xl">06</p>
                <p className="mt-2 text-xs text-[#A1ABA5]">Public verification layers</p>
              </div>
            </div>
          </div>
        </section>

        {/* SLIDE 03: /01 - /04 Vertical Architectural Columns */}
        <section
          id="slide-audit"
          data-slide-id="slide-audit"
          className="relative overflow-hidden border-b border-white/10 bg-[#0B0E0D] px-4 py-16 sm:px-6 sm:py-20 lg:px-10"
        >
          <div className="glow-hairline pointer-events-none absolute inset-x-0 top-0 h-px" />
          <div className="slide-chapter mx-auto max-w-7xl">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                Verification Architecture
              </p>
              <h2 className="font-display mt-2 text-3xl font-light tracking-tight text-white sm:text-4xl">
                Every claim carries dated receipts
              </h2>
            </div>

            <div className="grid grid-cols-1 divide-y divide-white/10 border-y border-white/10 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
              {evidenceColumns.map(({ num, icon: Icon, title, detail, image }) => (
                <article
                  key={num}
                  onMouseMove={updateSpotlight}
                  className="glow-card group flex flex-col justify-between p-6 transition-all duration-300 hover:-translate-y-1 hover:bg-white/[0.02]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xs font-semibold tracking-widest text-[#6E7872] transition-colors group-hover:text-emerald-300">
                        {num}
                      </span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] transition-all group-hover:border-emerald-400/40 group-hover:shadow-[0_0_20px_rgba(52,211,153,0.3)]">
                        <Icon className="h-4 w-4 text-emerald-300" />
                      </span>
                    </div>
                    <h3 className="font-display mt-6 text-sm font-semibold tracking-[0.12em] text-white">
                      {title}
                    </h3>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#A1ABA5]">{detail}</p>
                  </div>
                  <div className="mt-6 overflow-hidden rounded-2xl border border-white/10">
                    <img
                      src={image}
                      alt={title}
                      loading="lazy"
                      className="h-40 w-full object-cover opacity-85 transition-transform duration-700 group-hover:scale-108 group-hover:opacity-100"
                    />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SLIDE 04: Recently Checked Homes */}
        <section
          id="slide-homes"
          data-slide-id="slide-homes"
          className="mist-glow relative overflow-hidden border-b border-white/10 bg-[#0F1412] px-4 py-16 sm:px-6 sm:py-20 lg:px-10"
        >
          <div className="glow-hairline pointer-events-none absolute inset-x-0 top-0 h-px" />
          <div className="slide-chapter mx-auto max-w-7xl">
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                  Live Verification Feed
                </p>
                <h2 className="font-display mt-2 text-3xl font-light tracking-tight text-white sm:text-4xl">
                  Recently <span className="font-medium">checked homes</span>
                </h2>
              </div>
              <Link
                to="/search"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#F4F5F3] transition-all hover:border-emerald-400/40 hover:text-emerald-300 hover:shadow-[0_0_24px_rgba(52,211,153,0.18)]"
              >
                <span>Browse all properties</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProperties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          </div>
        </section>

        {/* SLIDE 05: Giant Watermark "DOCUMENTATION" Transparency Matrix */}
        <section
          id="slide-docs"
          data-slide-id="slide-docs"
          className="relative isolate overflow-hidden border-b border-white/10 bg-[#0B0E0D] px-4 py-20 sm:px-6 lg:px-10"
        >
          <div className="glow-hairline pointer-events-none absolute inset-x-0 top-0 h-px" />
          <div
            aria-hidden="true"
            className="animate-aurora pointer-events-none absolute left-1/2 top-1/2 -z-10 h-80 w-[44rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/10 blur-[140px]"
          />
          <div
            aria-hidden="true"
            className="font-display pointer-events-none absolute inset-x-0 top-1/2 -z-10 -translate-y-1/2 select-none text-center text-[clamp(3.2rem,12vw,10.5rem)] font-bold uppercase tracking-tight text-white/[0.045]"
          >
            DOCUMENTATION
          </div>

          <div className="slide-chapter mx-auto max-w-7xl">
            <div className="mb-10 max-w-xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A1ABA5]">
                Transparent Legal Paperwork Layer
              </p>
              <h2 className="font-display mt-2 text-3xl font-light tracking-tight text-white sm:text-4xl">
                Know what was checked and what wasn’t
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {documentMatrix.map((doc, idx) => (
                <div
                  key={doc.title}
                  onMouseMove={updateSpotlight}
                  className="glass-panel glow-card rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-widest text-[#6E7872]">
                    <span>0{idx + 1}</span>
                    <span className="inline-flex items-center gap-1.5 text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Checked
                    </span>
                  </div>
                  <h3 className="font-display mt-4 text-base font-semibold text-white">{doc.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#A1ABA5]">{doc.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SLIDE 06: Popular Locations */}
        <section
          id="slide-markets"
          data-slide-id="slide-markets"
          className="relative overflow-hidden border-b border-white/10 bg-[#0F1412] px-4 py-16 sm:px-6 sm:py-20 lg:px-10"
        >
          <div className="glow-hairline pointer-events-none absolute inset-x-0 top-0 h-px" />
          <div className="slide-chapter mx-auto max-w-7xl">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                  Active Markets
                </p>
                <h2 className="font-display mt-2 text-3xl font-light tracking-tight text-white sm:text-4xl">
                  Popular locations
                </h2>
              </div>
              <Link
                to="/search"
                className="hidden items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#F4F5F3] transition-colors hover:text-emerald-300 sm:inline-flex"
              >
                <span>All cities</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {popularLocations.map((location, index) => (
                <LocationCard
                  key={location.name}
                  location={location}
                  index={index}
                  onClick={() => {
                    setFilters({ city: location.name, search: location.name, listingType: '' });
                    navigate(`/search?city=${encodeURIComponent(location.name)}`);
                  }}
                />
              ))}
            </div>
          </div>
        </section>

        {/* SLIDE 07: Circular 3D Orbital Orb + Feedback-Driven Truth Loop */}
        <section
          id="slide-loop"
          data-slide-id="slide-loop"
          className="relative overflow-hidden border-b border-white/10 bg-[#0B0E0D] px-4 py-16 sm:px-6 sm:py-20 lg:px-10"
        >
          <div className="glow-hairline pointer-events-none absolute inset-x-0 top-0 h-px" />
          <div className="slide-chapter mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                Feedback-Driven Truth Loop
              </p>
              <h2 className="font-display text-3xl font-light tracking-tight text-white sm:text-4xl">
                Your path to a <span className="font-medium">verified home</span>
              </h2>
              <ul className="space-y-5 border-t border-white/10 pt-6">
                <li className="flex items-start gap-4">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_10px_#34D399]" />
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">• Inspect Evidence First</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#A1ABA5]">
                      Review GPS pins, physical inspection logs, and exact availability timestamps before ever picking up the phone.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_10px_#34D399]" />
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">• Compare Trust Breakdowns</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#A1ABA5]">
                      Shortlist properties and compare their 100-point transparent scores side by side.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_10px_#34D399]" />
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">• Report Reality Anytime</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#A1ABA5]">
                      Spot an inflated asking price or unavailable flat? Report it in one tap to trigger immediate re-verification.
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="flex justify-center lg:col-span-6">
              <div className="relative flex h-80 w-80 items-center justify-center sm:h-[26rem] sm:w-[26rem]">
                {/* Outer Glowing Orbit Ring */}
                <div
                  aria-hidden="true"
                  className="animate-orbit pointer-events-none absolute inset-0 rounded-full border border-dashed border-emerald-400/25"
                >
                  <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-emerald-400 shadow-[0_0_18px_#34D399]" />
                </div>
                {/* Inner Orbit Ring */}
                <div
                  aria-hidden="true"
                  className="animate-orbit-reverse pointer-events-none absolute inset-4 rounded-full border border-white/12"
                >
                  <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-teal-300 shadow-[0_0_12px_#5EEAD4]" />
                </div>

                {/* Crossfading Central Architectural Orb */}
                <div className="relative h-64 w-64 overflow-hidden rounded-full border border-emerald-400/35 shadow-[0_0_95px_rgba(52,211,153,0.22)] sm:h-80 sm:w-80">
                  {HERO_SLIDES.map((slide, idx) => (
                    <img
                      key={slide.id}
                      src={slide.image}
                      alt={slide.title}
                      className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ease-out ${
                        idx === activeSlideIndex ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
                      }`}
                    />
                  ))}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E0D]/85 via-transparent to-transparent" />
                  <div className="absolute inset-x-5 bottom-6 text-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#0B0E0D]/80 px-3.5 py-1 text-xs font-medium text-emerald-300 backdrop-blur-md">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-dot" />
                      {currentSlide.city} · Verified
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SLIDE 08: Closing Full-Bleed Architectural Slide */}
        <section
          id="slide-closing"
          data-slide-id="slide-closing"
          className="relative isolate overflow-hidden bg-[#0B0E0D] px-4 py-24 sm:px-6 lg:px-10"
        >
          <div className="glow-hairline pointer-events-none absolute inset-x-0 top-0 h-px" />
          <img
            src={HERO_SLIDES[3].image}
            alt="Evening modern villa"
            className="animate-ken-burns pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover opacity-38"
          />
          <div
            aria-hidden="true"
            className="animate-aurora pointer-events-none absolute left-1/2 top-1/2 -z-10 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/20 blur-[130px]"
          />
          <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-[#0B0E0D] via-[#0B0E0D]/60 to-[#0B0E0D]" />

          <div className="slide-chapter mx-auto max-w-4xl text-center">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-300">
              Verified Real Estate
            </p>
            <h2 className="font-display text-3xl font-light uppercase tracking-tight text-white sm:text-5xl">
              Ready to find or list a verified home?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#A1ABA5]">
              Explore transparent listings backed by dated field evidence, or submit your property to earn verified trust visibility.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/search"
                className="inline-flex items-center gap-2 rounded-full bg-[#F4F5F3] px-7 py-3.5 text-sm font-semibold text-[#0B0E0D] shadow-[0_0_35px_rgba(244,245,243,0.3)] transition-all hover:scale-[1.03] hover:bg-white"
              >
                <span>Browse Verified Homes</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/post"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:border-emerald-400/40 hover:bg-white/15 hover:shadow-[0_0_25px_rgba(52,211,153,0.2)]"
              >
                <MapPin className="h-4 w-4" />
                <span>Post a Property</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
