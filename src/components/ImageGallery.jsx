import React, { useState, useEffect } from 'react';
import { Building2, ChevronLeft, ChevronRight } from 'lucide-react';

export default function ImageGallery({ images = [] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [unavailableImages, setUnavailableImages] = useState({});
  const [isHovering, setIsHovering] = useState(false);

  const markImageUnavailable = (index) => {
    setUnavailableImages((previous) => ({ ...previous, [index]: true }));
  };

  useEffect(() => {
    if (isHovering || images.length <= 1) return undefined;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    }, 3800);
    return () => clearInterval(timer);
  }, [isHovering, images.length]);

  if (!images || images.length === 0) {
    return (
      <div className="flex h-80 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#121715] text-[#6E7872]">
        <Building2 className="h-10 w-10 text-white/20" strokeWidth={1.5} />
        <span className="text-sm font-medium">No property photos available</span>
      </div>
    );
  }

  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <div
      className="relative flex flex-col gap-3"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Subtle Ambient Backlit Aura behind Slide Frame */}
      {!unavailableImages[currentIndex] && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 -z-10 rounded-[2.5rem] opacity-25 blur-3xl transition-all duration-700"
          style={{
            backgroundImage: `url(${images[currentIndex]})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      )}

      <div className="group relative h-[280px] w-full overflow-hidden rounded-3xl border border-white/15 bg-[#141A17] shadow-[0_32px_80px_-20px_rgba(0,0,0,0.85)] sm:h-[420px] lg:h-[520px]">
        {!unavailableImages[currentIndex] ? (
          <img
            key={currentIndex}
            src={images[currentIndex]}
            alt={`Property image ${currentIndex + 1}`}
            onError={() => markImageUnavailable(currentIndex)}
            className="animate-slide-swap h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#141A17] to-[#0B0E0D] text-white/75">
            <Building2 className="h-14 w-14 text-white/20" strokeWidth={1} />
            <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-sm backdrop-blur">
              Property photo unavailable
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0E0D]/55 via-transparent to-transparent" />

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrevious}
              aria-label="Previous photo"
              className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-[#0B0E0D]/80 p-2.5 text-white opacity-90 shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-white hover:text-[#0B0E0D] sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next photo"
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-[#0B0E0D]/80 p-2.5 text-white opacity-90 shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-white hover:text-[#0B0E0D] sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <div className="tabular-nums absolute bottom-4 right-4 rounded-full border border-white/15 bg-[#0B0E0D]/80 px-3.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
              {currentIndex + 1} / {images.length}
            </div>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex snap-x gap-2.5 overflow-x-auto pb-1 scrollbar-hide">
          {images.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`relative h-20 w-24 shrink-0 snap-start overflow-hidden rounded-xl border transition-all duration-300 ${
                currentIndex === idx
                  ? 'border-emerald-400 ring-2 ring-emerald-400/40 shadow-[0_0_20px_rgba(52,211,153,0.28)] opacity-100 scale-[1.02]'
                  : 'border-white/10 opacity-50 hover:opacity-90'
              }`}
            >
              {!unavailableImages[idx] ? (
                <img
                  src={img}
                  alt={`Thumbnail ${idx + 1}`}
                  onError={() => markImageUnavailable(idx)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full items-center justify-center bg-[#141A17] text-[#6E7872]">
                  <Building2 className="h-5 w-5" />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
