import { useState, useRef } from 'react';
import {
  Camera,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  AlertCircle,
  X,
} from 'lucide-react';
import { apiRequest, uploadFiles } from '../../api/client';
import { REQUIRED_PHOTO_SLOTS, computeFileSha256 } from './postHelpers';

async function getOptionalGps() {
  if (!navigator.geolocation) return null;
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 4500 }
    );
  });
}

export default function StepPhotos({
  formData,
  setFormData,
  errors = {},
  user,
  openAuthDialog,
  addToast,
}) {
  const [selectedCategory, setSelectedCategory] = useState(REQUIRED_PHOTO_SLOTS[0].label);
  const [isUploading, setIsUploading] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const photos = formData.photos || [];

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const processAndUploadFiles = async (fileList, { capturedLive, label }) => {
    const remaining = 12 - photos.length;
    const files = Array.from(fileList || []).slice(0, remaining);
    if (!files.length) return;

    if (!user) {
      addToast('Sign in before uploading photos.', 'error');
      openAuthDialog();
      return;
    }

    setIsUploading(true);
    try {
      const gps = capturedLive ? await getOptionalGps() : null;
      const clientHashes = await Promise.all(files.map((f) => computeFileSha256(f)));

      // Check local duplicate photo hashes inside current listing
      const existingHashes = new Set(photos.map((p) => p.hash).filter(Boolean));
      const localDup = clientHashes.find((h) => existingHashes.has(h));
      if (localDup) {
        addToast('Identical photo already added to this listing. Use distinct room photos.', 'error');
        setIsUploading(false);
        return;
      }

      const { files: uploaded } = await uploadFiles('/uploads/images', files);
      const duplicateCheck = await apiRequest('/verification/photos/check-hash', {
        method: 'POST',
        body: JSON.stringify({ hashes: uploaded.map((u) => u.hash).filter(Boolean) }),
      }).catch(() => ({ matches: [] }));

      const newEntries = uploaded.map((item, idx) => {
        const hash = item.hash || clientHashes[idx];
        const duplicateMatched =
          item.duplicateDetected ||
          (duplicateCheck?.matches || []).some((m) => m.hash === hash);
        const category = label || REQUIRED_PHOTO_SLOTS[Math.min(photos.length + idx, REQUIRED_PHOTO_SLOTS.length - 1)].label;

        return {
          name: item.name,
          url: item.url,
          hash,
          label: category,
          captured_live: Boolean(capturedLive),
          gps: gps || undefined,
          timestamp: item.timestamp || new Date().toISOString(),
          duplicateDetected: duplicateMatched,
        };
      });

      setFormData((prev) => ({
        ...prev,
        photos: [...(prev.photos || []), ...newEntries],
      }));

      const hasDups = newEntries.some((p) => p.duplicateDetected);
      if (hasDups) {
        addToast('Warning: one uploaded photo matches another listing hash.', 'error');
      } else {
        addToast(
          `${newEntries.length} ${capturedLive ? 'live-captured' : 'gallery'} photo added.`
        );
      }
    } catch (err) {
      addToast(`Photo upload failed: ${err.message}`, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const openLiveCamera = async () => {
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
        });
        streamRef.current = stream;
        setCameraOpen(true);
        setTimeout(() => {
          if (videoRef.current) videoRef.current.srcObject = stream;
        }, 60);
        return;
      } catch {
        // Fallback to native file input with capture="environment"
      }
    }
    document.getElementById('niwas-native-camera-input')?.click();
  };

  const snapLivePhoto = async () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 1280;
    canvas.height = videoRef.current.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
    stopCameraStream();
    if (!blob) return;
    const file = new File([blob], `live-${Date.now()}.jpg`, { type: 'image/jpeg' });
    await processAndUploadFiles([file], { capturedLive: true, label: selectedCategory });
  };

  const liveCount = photos.filter((p) => p.captured_live).length;

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display flex items-center gap-2.5 text-xl font-medium text-white">
          <Camera className="h-5 w-5 text-emerald-400" /> Property Photos (Live Capture Preferred)
        </h2>
        <span className="tabular-nums text-xs font-semibold text-emerald-300">
          {photos.length} / 5 minimum · {liveCount} live-captured
        </span>
      </div>

      {/* 4-Character Verification Code Prompt */}
      <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
              Physical Presence Code
            </p>
            <p className="text-xs text-[#E4E7E4]">
              Write or hold this 4-character code visibly in one <strong>Exterior / Entrance</strong> photo to prove you are physically at the property.
            </p>
          </div>
          <div className="rounded-xl border border-emerald-400/50 bg-[#0B0E0D] px-4 py-2 font-display text-2xl font-bold tracking-[0.28em] text-emerald-300">
            {formData.challengeCode}
          </div>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-emerald-200">
          <input
            type="checkbox"
            checked={Boolean(formData.challengeCodeConfirmed)}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, challengeCodeConfirmed: e.target.checked }))
            }
            className="accent-emerald-400"
          />
          <span>I included code &ldquo;{formData.challengeCode}&rdquo; in an Exterior / Entrance photo</span>
        </label>
        {errors.challengeCode && (
          <p className="flex items-center gap-1 text-xs text-red-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.challengeCode}
          </p>
        )}
      </div>

      {/* Required 5 Room Slots Checklist */}
      <div>
        <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
          1. Select space before capturing / uploading (all 5 required)
        </label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {REQUIRED_PHOTO_SLOTS.map((slot) => {
            const done = photos.some((p) => p.label === slot.label);
            const active = selectedCategory === slot.label;
            return (
              <button
                key={slot.key}
                type="button"
                onClick={() => setSelectedCategory(slot.label)}
                className={`rounded-xl border p-2.5 text-left transition-colors ${
                  active
                    ? 'border-white bg-white/10 text-white'
                    : done
                      ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                      : 'border-white/10 bg-[#0B0E0D] text-[#A1ABA5] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold truncate">{slot.label}</span>
                  {done && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dual Capture Mode: Live Camera vs Gallery */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={openLiveCamera}
          disabled={isUploading}
          className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/12 p-6 text-center transition-colors hover:bg-emerald-500/18"
        >
          <Camera className="h-7 w-7 text-emerald-300" />
          <span className="text-sm font-semibold text-white">
            Capture Live Photo ({selectedCategory})
          </span>
          <span className="text-[11px] text-emerald-200/80">
            Records GPS + timestamp · Eligible for Level 2 badge
          </span>
        </button>

        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-[#0B0E0D] p-6 text-center transition-colors hover:border-white/30">
          <Upload className="h-7 w-7 text-[#6E7872]" />
          <span className="text-sm font-semibold text-white">
            {isUploading ? 'Hashing & Uploading…' : `Upload from Gallery (${selectedCategory})`}
          </span>
          <span className="text-[11px] text-amber-300/90">
            Marked &ldquo;Not live-captured&rdquo; · Lower initial trust level
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={isUploading}
            className="sr-only"
            onChange={(e) => {
              processAndUploadFiles(e.target.files, {
                capturedLive: false,
                label: selectedCategory,
              });
              e.target.value = '';
            }}
          />
        </label>

        <input
          id="niwas-native-camera-input"
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            processAndUploadFiles(e.target.files, {
              capturedLive: true,
              label: selectedCategory,
            });
            e.target.value = '';
          }}
        />
      </div>

      {/* Live Web Camera Viewfinder Modal */}
      {cameraOpen && (
        <div className="rounded-2xl border border-emerald-400/40 bg-[#0B0E0D] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-emerald-300">
              Live Camera — {selectedCategory}
            </span>
            <button
              type="button"
              onClick={stopCameraStream}
              className="rounded-full p-1 text-[#A1ABA5] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <video ref={videoRef} autoPlay playsInline className="h-60 w-full rounded-xl bg-black object-cover" />
          <button
            type="button"
            onClick={snapLivePhoto}
            className="w-full rounded-full bg-emerald-400 py-2.5 text-xs font-semibold text-[#0B0E0D] hover:bg-emerald-300"
          >
            Snap Live Photo with GPS &amp; Timestamp
          </button>
        </div>
      )}

      {errors.photos && (
        <p className="flex items-center gap-1 text-xs text-red-400">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.photos}
        </p>
      )}

      {photos.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo, index) => (
            <div
              key={`${photo.url}-${index}`}
              className="overflow-hidden rounded-2xl border border-white/12 bg-[#0B0E0D]"
            >
              <div className="relative aspect-[4/3]">
                <img src={photo.url} alt={photo.label} className="h-full w-full object-cover" />
                <span
                  className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold backdrop-blur-md ${
                    photo.captured_live
                      ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                      : 'border border-amber-400/40 bg-amber-500/25 text-amber-200'
                  }`}
                >
                  {photo.captured_live ? (
                    <>
                      <ShieldCheck className="h-3 w-3" /> Live Captured
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3 w-3" /> Not live-captured
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      photos: prev.photos.filter((_, i) => i !== index),
                    }))
                  }
                  className="absolute right-2 top-2 rounded-full bg-black/75 p-1.5 text-white hover:bg-red-500/80"
                  title="Remove photo"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="p-3 space-y-1 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">{photo.label}</span>
                  {photo.gps && (
                    <span className="tabular-nums text-emerald-300">
                      GPS {photo.gps.lat}, {photo.gps.lng}
                    </span>
                  )}
                </div>
                {photo.hash && (
                  <p className="truncate font-mono text-[10px] text-[#6E7872]">
                    SHA-256: {photo.hash.slice(0, 18)}…
                  </p>
                )}
                {photo.duplicateDetected && (
                  <p className="font-semibold text-red-400">
                    Duplicate hash flagged across listings
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
