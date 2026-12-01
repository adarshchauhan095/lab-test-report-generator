import React, { useRef, useState } from 'react';
import { Upload, Trash2, ArrowUp, ArrowDown, ShieldCheck, AlertCircle, SlidersHorizontal } from 'lucide-react';
import type { PhotoAsset } from '@/types/domain';
import { BRAND_CONFIG } from '@/config/brand';
import { platformService } from '@/services/platformService';

interface PhotoUploaderPanelProps {
  userId: string;
  invitationId: string;
  photos: PhotoAsset[];
  maxPhotos?: number;
  onChange: (nextPhotos: PhotoAsset[]) => void;
}

export function PhotoUploaderPanel({
  userId,
  invitationId,
  photos,
  maxPhotos = BRAND_CONFIG.limits.maxPhotosPerInvitation,
  onChange,
}: PhotoUploaderPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [error, setError] = useState('');
  const [adjustingId, setAdjustingId] = useState<string | null>(null);

  const totalBytes = photos.reduce((acc, p) => acc + p.sizeBytes, 0);

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setError('');
    setUploading(true);
    let updated = [...photos];

    try {
      for (let i = 0; i < fileList.length; i++) {
        if (updated.length >= maxPhotos) {
          throw new Error(`Maximum ${maxPhotos} photos reached.`);
        }
        const file = fileList[i];
        setProgressText(`Validating, stripping EXIF & optimizing ${file.name} (${i + 1}/${fileList.length})...`);
        const role: PhotoAsset['role'] = updated.length === 0 ? 'couple' : 'gallery';
        const asset = await platformService.uploadInvitationPhoto(userId, invitationId, file, role, updated);
        updated = [...updated, asset];
        onChange(updated);
      }
    } catch (err: any) {
      setError(err?.message || 'Photo upload failed.');
    } finally {
      setUploading(false);
      setProgressText('');
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleRemove = async (photo: PhotoAsset) => {
    await platformService.removePhotoAsset(photo);
    const filtered = photos
      .filter((p) => p.id !== photo.id)
      .map((p, idx) => ({ ...p, order: idx, role: idx === 0 ? ('couple' as const) : ('gallery' as const) }));
    onChange(filtered);
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= photos.length) return;
    const copy = [...photos];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(
      copy.map((p, idx) => ({
        ...p,
        order: idx,
        role: idx === 0 ? ('couple' as const) : ('gallery' as const),
      }))
    );
  };

  const handlePositionUpdate = (id: string, axis: 'x' | 'y' | 'scale', value: number) => {
    onChange(
      photos.map((p) =>
        p.id === id ? { ...p, position: { ...p.position, [axis]: value } } : p
      )
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs text-stone-600">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-stone-900">Temporary Privacy-Protected Photo Storage</p>
            <p className="mt-0.5">
              Allowed: JPG, PNG, WebP (Max {maxPhotos} photos, 2MB/file, 8MB total). EXIF GPS data is automatically stripped and all photos are permanently deleted after event expiry.
            </p>
          </div>
        </div>
        <div className="text-xs font-mono text-stone-700 shrink-0">
          {photos.length}/{maxPhotos} • {(totalBytes / 1024).toFixed(0)} KB
        </div>
      </div>

      {/* Drop / Select Zone */}
      <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-300 bg-white hover:border-rose-700 hover:bg-rose-50/20 p-6 text-center cursor-pointer transition">
        <Upload className="w-7 h-7 text-rose-800 mb-2" />
        <span className="text-sm font-semibold text-stone-900">
          {uploading ? progressText : 'Tap or click to upload celebration photos'}
        </span>
        <span className="text-xs text-stone-500 mt-1">
          First photo becomes the main invitation spotlight
        </span>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={uploading || photos.length >= maxPhotos}
          onChange={handleFilesSelected}
          className="hidden"
        />
      </label>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Uploaded List with Reorder & Focal Point Crop Adjuster */}
      {photos.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {photos.map((photo, idx) => (
            <div key={photo.id} className="rounded-xl border border-stone-200 bg-white p-3 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-lg overflow-hidden border border-stone-200 shrink-0">
                  <img
                    src={photo.thumbnailUrl || photo.url}
                    alt={`Uploaded asset ${idx + 1}`}
                    className="w-full h-full object-cover"
                    style={{
                      objectPosition: `${photo.position.x}% ${photo.position.y}%`,
                      transform: `scale(${photo.position.scale || 1})`,
                    }}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-stone-100 text-stone-700">
                    {idx === 0 ? 'Main Cover Photo' : `Gallery #${idx}`}
                  </span>
                  <p className="text-xs text-stone-500 mt-1 font-mono">
                    {photo.width}×{photo.height} • {(photo.sizeBytes / 1024).toFixed(1)} KB
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move photo up"
                    className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === photos.length - 1}
                    aria-label="Move photo down"
                    className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustingId(adjustingId === photo.id ? null : photo.id)}
                    aria-label="Adjust crop and position"
                    className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(photo)}
                    aria-label="Remove photo"
                    className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {adjustingId === photo.id && (
                <div className="pt-2 border-t border-stone-100 grid grid-cols-3 gap-2 text-[11px] text-stone-600">
                  <label className="space-y-1">
                    <span>Horizontal ({photo.position.x}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={photo.position.x}
                      onChange={(e) => handlePositionUpdate(photo.id, 'x', Number(e.target.value))}
                      className="w-full"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>Vertical ({photo.position.y}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={photo.position.y}
                      onChange={(e) => handlePositionUpdate(photo.id, 'y', Number(e.target.value))}
                      className="w-full"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>Zoom ({photo.position.scale.toFixed(1)}×)</span>
                    <input
                      type="range"
                      min={1}
                      max={1.8}
                      step={0.1}
                      value={photo.position.scale}
                      onChange={(e) => handlePositionUpdate(photo.id, 'scale', Number(e.target.value))}
                      className="w-full"
                    />
                  </label>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
