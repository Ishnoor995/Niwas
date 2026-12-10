import { MapPin, AlertTriangle, Crosshair, AlertCircle } from 'lucide-react';
import { cities } from '../../data/properties';
import PropertyMap from '../PropertyMap';
import { CITY_COORDINATES, POST_FIELD_CLASS, haversineKm } from './postHelpers';

export default function StepLocation({
  formData,
  errors = {},
  onChange,
  onMapPick,
  addToast,
}) {
  const selectedPosition =
    formData.latitude && formData.longitude
      ? [Number(formData.latitude), Number(formData.longitude)]
      : null;

  const cityCoords = CITY_COORDINATES[formData.city];
  const mapCenter = selectedPosition || cityCoords || [30.7333, 76.7794];

  const pinDistanceKm =
    selectedPosition && cityCoords
      ? haversineKm(selectedPosition[0], selectedPosition[1], cityCoords[0], cityCoords[1])
      : null;

  const showPinFarWarning = pinDistanceKm !== null && pinDistanceKm > 25;

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      addToast('Browser geolocation is unavailable on this device.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onMapPick({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        addToast('Current GPS coordinates captured on map.');
      },
      () => {
        addToast('Could not read GPS position. Click the map to drop your pin manually.', 'error');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display flex items-center gap-2.5 text-xl font-medium text-white">
          <MapPin className="h-5 w-5 text-emerald-400" /> Location &amp; Coordinates
        </h2>
        <span className="text-[11px] uppercase tracking-[0.16em] text-[#6E7872]">
          Step 2 of 6
        </span>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs leading-relaxed text-[#A1ABA5]">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <p>
          <strong className="text-white">GPS Verification:</strong> During the on-site visit, our verifier must capture geo-tagged photos within <strong className="text-emerald-300">100 meters</strong> of this map pin.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
            City *
          </label>
          <select
            name="city"
            value={formData.city}
            onChange={onChange}
            className={`${POST_FIELD_CLASS} ${errors.city ? 'border-red-400/70' : ''}`}
          >
            <option value="">Select City</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          {errors.city && (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-red-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.city}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
            Sector / Locality *
          </label>
          <input
            type="text"
            name="locality"
            value={formData.locality}
            onChange={onChange}
            placeholder="e.g. Sector 62 or Phase 7"
            className={`${POST_FIELD_CLASS} ${errors.locality ? 'border-red-400/70' : ''}`}
          />
          {errors.locality && (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-red-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.locality}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
            Society / Project Name
          </label>
          <input
            type="text"
            name="societyName"
            value={formData.societyName || ''}
            onChange={onChange}
            placeholder="e.g. Homeland Heights / DLF Valley"
            className={POST_FIELD_CLASS}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
            Pincode *
          </label>
          <input
            type="text"
            name="pincode"
            maxLength={6}
            value={formData.pincode || ''}
            onChange={onChange}
            placeholder="e.g. 160017"
            className={`${POST_FIELD_CLASS} tabular-nums ${errors.pincode ? 'border-red-400/70' : ''}`}
          />
          {errors.pincode && (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-red-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.pincode}
            </p>
          )}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
          Street Address / House or Tower Number
        </label>
        <textarea
          name="address"
          value={formData.address}
          onChange={onChange}
          rows={2}
          placeholder="Plot / flat number, street name, nearest landmark..."
          className={POST_FIELD_CLASS}
        />
      </div>

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
            Drop exact location pin on map *
          </p>
          <button
            type="button"
            onClick={handleUseCurrentGps}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-emerald-300 hover:bg-white/10"
          >
            <Crosshair className="h-3.5 w-3.5" />
            Use Current GPS
          </button>
        </div>

        <div className="h-72 overflow-hidden rounded-2xl">
          <PropertyMap
            properties={[]}
            center={mapCenter}
            zoom={selectedPosition ? 15 : 12}
            selectedPosition={selectedPosition}
            onMapClick={onMapPick}
          />
        </div>

        <p className="tabular-nums mt-2 text-xs text-[#A1ABA5]">
          {selectedPosition
            ? `Saved coordinates: ${formData.latitude}, ${formData.longitude}`
            : 'Click anywhere on the map above to save exact latitude and longitude.'}
        </p>
        {errors.pin && (
          <p className="mt-1.5 flex items-center gap-1 text-xs text-red-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.pin}
          </p>
        )}

        {showPinFarWarning && (
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/12 p-3.5 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <p>
              <strong>Pin Distance Notice:</strong> Your map pin is approximately{' '}
              <span className="tabular-nums font-semibold">{Math.round(pinDistanceKm)} km</span> away from{' '}
              <strong>{formData.city}</strong> city center. Double-check the pin so our field verifier reaches the right address.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
