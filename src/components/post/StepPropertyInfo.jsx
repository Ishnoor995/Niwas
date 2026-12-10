import { Home, AlertCircle } from 'lucide-react';
import { propertyTypes, allAmenities } from '../../data/properties';
import { POST_FIELD_CLASS } from './postHelpers';

export default function StepPropertyInfo({ formData, errors = {}, onChange }) {
  const area = Number(formData.area);
  const price = Number(formData.price);
  const pricePerSqFt = area > 0 && price > 0 ? Math.round(price / area) : null;

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display flex items-center gap-2.5 text-xl font-medium text-white">
          <Home className="h-5 w-5 text-emerald-400" /> Property Information
        </h2>
        <span className="text-[11px] uppercase tracking-[0.16em] text-[#6E7872]">
          Step 1 of 6
        </span>
      </div>

      <div>
        <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
          Listing Type
        </label>
        <div className="inline-flex rounded-xl border border-white/10 bg-[#0B0E0D] p-1">
          {['Buy', 'Rent', 'Commercial'].map((type) => (
            <label
              key={type}
              className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                formData.listingType === type
                  ? 'bg-[#F4F5F3] text-[#0B0E0D] shadow-xs'
                  : 'text-[#A1ABA5] hover:text-white'
              }`}
            >
              <input
                type="radio"
                name="listingType"
                value={type}
                checked={formData.listingType === type}
                onChange={onChange}
                className="sr-only"
              />
              {type}
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
            Property Type *
          </label>
          <select
            name="propertyType"
            value={formData.propertyType}
            onChange={onChange}
            className={`${POST_FIELD_CLASS} ${errors.propertyType ? 'border-red-400/70' : ''}`}
          >
            <option value="">Select Type</option>
            {propertyTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          {errors.propertyType && (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-red-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.propertyType}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
            BHK
          </label>
          <div className="flex gap-2">
            {['1', '2', '3', '4', '5+'].map((bhk) => (
              <label
                key={bhk}
                className={`flex-1 cursor-pointer rounded-xl border py-2.5 text-center text-xs font-semibold transition-colors ${
                  formData.bhk === bhk
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/10 bg-[#0B0E0D] text-[#A1ABA5] hover:border-white/25'
                }`}
              >
                <input
                  type="radio"
                  name="bhk"
                  value={bhk}
                  checked={formData.bhk === bhk}
                  onChange={onChange}
                  className="sr-only"
                />
                {bhk}
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
            Area (sq ft) *
          </label>
          <input
            type="number"
            name="area"
            min="1"
            value={formData.area}
            onChange={onChange}
            placeholder="e.g. 1450"
            className={`${POST_FIELD_CLASS} ${errors.area ? 'border-red-400/70' : ''}`}
          />
          {errors.area && (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-red-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.area}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
            Asking Price (₹ INR) *
          </label>
          <input
            type="number"
            name="price"
            min="1"
            value={formData.price}
            onChange={onChange}
            placeholder="e.g. 7200000"
            className={`${POST_FIELD_CLASS} ${errors.price ? 'border-red-400/70' : ''}`}
          />
          {errors.price && (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-red-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.price}
            </p>
          )}
        </div>
      </div>

      {pricePerSqFt !== null && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-xs">
          <span className="font-medium text-emerald-200">
            Calculated Rate per sq ft
          </span>
          <span className="font-display tabular-nums text-base font-semibold text-emerald-300">
            ₹{pricePerSqFt.toLocaleString('en-IN')} / sq ft
            {formData.listingType === 'Rent' ? ' / mo' : ''}
          </span>
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
          Listing Title *
        </label>
        <input
          type="text"
          name="title"
          value={formData.title}
          onChange={onChange}
          placeholder="e.g. 3 BHK Park-Facing Apartment in Sector 62"
          className={`${POST_FIELD_CLASS} ${errors.title ? 'border-red-400/70' : ''}`}
        />
        {errors.title && (
          <p className="mt-1.5 flex items-center gap-1 text-xs text-red-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.title}
          </p>
        )}
      </div>

      <div>
        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
          Description
        </label>
        <textarea
          name="description"
          value={formData.description}
          onChange={onChange}
          rows={3}
          placeholder="Describe floor plan, facing, natural light, neighborhood, and highlights..."
          className={POST_FIELD_CLASS}
        />
      </div>

      <div>
        <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
          Amenities
        </label>
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
          {allAmenities.map((amenity) => (
            <label
              key={amenity}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-[#0B0E0D] px-3 py-2 text-xs font-medium text-[#F4F5F3]"
            >
              <input
                type="checkbox"
                name="amenities"
                value={amenity}
                checked={formData.amenities.includes(amenity)}
                onChange={onChange}
                className="accent-emerald-400"
              />
              <span>{amenity}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
