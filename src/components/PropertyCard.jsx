import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MapPin, Bed, Maximize, AlertTriangle, ShieldCheck, UserCheck, FileText, Building2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatPrice, formatArea } from '../utils/formatters';
import { getBadgeExpiryStatus, getFreshnessStatus } from '../utils/verification';

export default function PropertyCard({ property }) {
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const [cardTilt, setCardTilt] = useState({ x: 0, y: 0 });
  const { savedProperties, toggleSaveProperty } = useApp();
  const isSaved = savedProperties.includes(property.id);

  const score = property.trustScore?.total || 0;
  let scoreStyles = 'bg-red-500/15 text-red-300 border-red-500/30';
  if (score >= 80) scoreStyles = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 shadow-[0_0_16px_rgba(52,211,153,0.18)]';
  else if (score >= 60) scoreStyles = 'bg-teal-500/15 text-teal-300 border-teal-500/30';
  else if (score >= 40) scoreStyles = 'bg-amber-500/15 text-amber-300 border-amber-500/30';

  const freshness = property.lastVerifiedAt
    ? getFreshnessStatus(property.lastVerifiedAt)
    : null;
  const badgeExpiry = getBadgeExpiryStatus(property.lastVerifiedAt);
  const docsChecked = property.verification?.documentsReviewed?.checked || 0;

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    e.currentTarget.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    e.currentTarget.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    setCardTilt({
      x: Number((-(py - 0.5) * 5).toFixed(2)),
      y: Number(((px - 0.5) * 5).toFixed(2)),
    });
  };

  return (
    <article
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setCardTilt({ x: 0, y: 0 })}
      style={{
        transform: `perspective(1000px) rotateX(${cardTilt.x}deg) rotateY(${cardTilt.y}deg) translateY(${cardTilt.x !== 0 || cardTilt.y !== 0 ? '-4px' : '0px'})`,
      }}
      className="property-card glow-card group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#121715]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#141A17]">
        {!imageUnavailable ? (
          <Link to={`/property/${property.id}`} className="block h-full w-full">
            <img
              src={property.images?.[0] || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=800'}
              alt={property.title}
              loading="lazy"
              onError={() => setImageUnavailable(true)}
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-106"
            />
          </Link>
        ) : (
          <Link to={`/property/${property.id}`} className="flex h-full items-end bg-gradient-to-br from-[#141A17] to-[#0B0E0D] p-5 text-[#F4F5F3]">
            <Building2 className="absolute right-4 top-4 h-20 w-20 text-white/10" strokeWidth={1} />
            <span className="relative rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur-sm">
              {property.propertyType}
            </span>
          </Link>
        )}

        {!imageUnavailable && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0E0D]/80 via-transparent to-[#0B0E0D]/25" />
        )}

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full border border-white/15 bg-[#0B0E0D]/75 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#F4F5F3] backdrop-blur-md">
            {property.listingType}
          </span>
          {property.availabilityStatus === 'available' && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-[#0B0E0D]/80 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-dot shadow-[0_0_8px_#34D399]" />
              Available
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleSaveProperty(property.id);
          }}
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#0B0E0D]/75 text-[#A1ABA5] backdrop-blur-md transition-all hover:scale-105 hover:bg-[#0B0E0D] hover:text-red-400"
          aria-label={isSaved ? 'Remove from saved properties' : 'Save property'}
        >
          <Heart className={`h-4 w-4 ${isSaved ? 'fill-red-400 text-red-400' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <Link to={`/property/${property.id}`} className="group/title block">
          <h3
            className="line-clamp-2 min-h-[2.5rem] text-[15px] font-semibold leading-snug tracking-tight text-[#F4F5F3] transition-colors group-hover/title:text-emerald-300"
            title={property.title}
          >
            {property.title}
          </h3>
        </Link>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="font-display tabular-nums text-xl font-medium tracking-tight text-white">
            {formatPrice(property.price, property.listingType)}
          </div>
          <div
            className={`tabular-nums shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold ${scoreStyles}`}
            title="Niwas Transparent Trust Score"
          >
            {score}/100
          </div>
        </div>

        <div className="mt-2.5 flex items-center gap-3 overflow-hidden text-xs text-[#A1ABA5]">
          {property.bedrooms && (
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap">
              <Bed className="h-3.5 w-3.5 text-[#6E7872]" />
              {property.bedrooms} BHK
            </span>
          )}
          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap">
            <Maximize className="h-3.5 w-3.5 text-[#6E7872]" />
            {formatArea(property.area, property.propertyType)}
          </span>
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6E7872]" />
            <span className="truncate">{property.locality}</span>
          </span>
        </div>

        <div className="mt-auto pt-4">
          <div className="space-y-2 border-t border-white/10 pt-3">
            {freshness && (
              <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${badgeExpiry.expired ? 'bg-amber-500/15 text-amber-300' : `${freshness.bgColor} ${freshness.color}`}`}>
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {badgeExpiry.lastVerifiedLabel}
                  {badgeExpiry.expired ? ' (Expired)' : ''}
                </span>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {property.verification?.ownerVerified?.status === 'verified' && (
                <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-[#A1ABA5]">
                  <UserCheck className="h-3 w-3 text-emerald-400" /> Owner identity verified
                </span>
              )}
              {property.verification?.locationVerified?.status === 'verified' && (
                <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-[#A1ABA5]">
                  <MapPin className="h-3 w-3 text-emerald-400" /> GPS
                </span>
              )}
              {(property.papers_sighted || docsChecked > 0) && (
                <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-[#A1ABA5]">
                  <FileText className="h-3 w-3 text-teal-400" /> Documents sighted
                </span>
              )}
            </div>

            {property.reports && property.reports.length > 0 && (
              <div className="flex items-center gap-1 pt-0.5 text-xs font-medium text-red-400">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{property.reports.length} open report{property.reports.length > 1 ? 's' : ''}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
