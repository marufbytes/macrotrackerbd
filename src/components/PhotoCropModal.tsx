import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, ZoomIn, ZoomOut, X } from 'lucide-react';

interface Props {
  file: File;
  kind: 'avatarUrl' | 'coverUrl';
  onSave: (dataUrl: string) => Promise<void>;
  onCancel: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

export default function PhotoCropModal({ file, kind, onSave, onCancel }: Props) {
  const isAvatar = kind === 'avatarUrl';
  const [src, setSrc] = useState('');
  const [imgSize, setImgSize] = useState<{ w: number; h: number } | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const viewportRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; origX: number; origY: number } | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      setViewport({ w: rect.width, h: rect.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel, saving]);

  const baseScale = imgSize && viewport.w && viewport.h
    ? Math.max(viewport.w / imgSize.w, viewport.h / imgSize.h)
    : 1;

  const clampOffset = useCallback(
    (x: number, y: number, z: number) => {
      if (!imgSize || !viewport.w || !viewport.h) return { x: 0, y: 0 };
      const dispW = imgSize.w * baseScale * z;
      const dispH = imgSize.h * baseScale * z;
      const maxX = Math.max(0, (dispW - viewport.w) / 2);
      const maxY = Math.max(0, (dispH - viewport.h) / 2);
      return {
        x: Math.min(maxX, Math.max(-maxX, x)),
        y: Math.min(maxY, Math.max(-maxY, y)),
      };
    },
    [imgSize, viewport.w, viewport.h, baseScale],
  );

  // Keep offset inside bounds if viewport resizes
  useEffect(() => {
    setOffset((prev) => clampOffset(prev.x, prev.y, zoom));
  }, [clampOffset, zoom]);

  // Native non-passive wheel listener so scrolling zooms instead of scrolling the page
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom((prev) => {
        const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prev - e.deltaY * 0.002));
        return Math.round(next * 100) / 100;
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!imgSize || saving) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const nx = d.origX + (e.clientX - d.startX);
    const ny = d.origY + (e.clientY - d.startY);
    setOffset(clampOffset(nx, ny, zoom));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
    }
  };

  const handleSave = async () => {
    const img = imgRef.current;
    if (!img || !imgSize || !viewport.w || !viewport.h) return;
    setSaving(true);
    setError('');
    try {
      const [outW, outH] = isAvatar ? [256, 256] : [1200, 400];
      const totalScale = baseScale * zoom;
      const dispW = imgSize.w * totalScale;
      const dispH = imgSize.h * totalScale;
      const imgLeft = (viewport.w - dispW) / 2 + offset.x;
      const imgTop = (viewport.h - dispH) / 2 + offset.y;

      const sx = -imgLeft / totalScale;
      const sy = -imgTop / totalScale;
      const sw = viewport.w / totalScale;
      const sh = viewport.h / totalScale;

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not process this image.');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

      let quality = 0.82;
      let dataUrl = canvas.toDataURL('image/jpeg', quality);
      while (dataUrl.length > 480 * 1024 && quality > 0.5) {
        quality -= 0.08;
        dataUrl = canvas.toDataURL('image/jpeg', quality);
      }

      await onSave(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this photo.');
      setSaving(false);
    }
  };

  const dispW = imgSize ? imgSize.w * baseScale * zoom : 0;
  const dispH = imgSize ? imgSize.h * baseScale * zoom : 0;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0B1114]/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        e.stopPropagation();
        if (!saving) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Adjust Photo"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-3xl border border-[#D5E0DB] bg-white p-5 text-[#0F1F1C] shadow-2xl dark:border-[#223139] dark:bg-[#131C21] dark:text-slate-100"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">Adjust Photo</h3>
            <p className="text-xs text-[#4A5D57] dark:text-slate-400">
              Drag to reposition and scroll or use the slider to zoom.
            </p>
          </div>
          <button
            onClick={onCancel}
            disabled={saving}
            aria-label="Close"
            className="rounded-lg p-1.5 text-[#4A5D57] transition hover:bg-[#F4F8F6] disabled:opacity-50 dark:text-slate-400 dark:hover:bg-[#1A262D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex justify-center">
          <div
            ref={viewportRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`relative select-none touch-none overflow-hidden bg-slate-900 cursor-grab active:cursor-grabbing ${
              isAvatar ? 'h-64 w-64 rounded-2xl' : 'aspect-[3/1] w-full rounded-2xl'
            }`}
          >
            {src && (
              <img
                ref={imgRef}
                src={src}
                alt="Crop preview"
                draggable={false}
                onLoad={(e) => {
                  const el = e.currentTarget;
                  setImgSize({ w: el.naturalWidth, h: el.naturalHeight });
                  setZoom(1);
                  setOffset({ x: 0, y: 0 });
                }}
                onError={() => setError('Could not read this image. Please try another file.')}
                style={
                  imgSize
                    ? {
                        width: `${dispW}px`,
                        height: `${dispH}px`,
                        maxWidth: 'none',
                        transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                      }
                    : { opacity: 0 }
                }
                className="pointer-events-none absolute left-1/2 top-1/2"
              />
            )}

            {/* Frame guide */}
            {isAvatar ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.55)]"
              />
            ) : (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-white/80"
              />
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <ZoomOut className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom"
            className="h-1.5 w-full cursor-pointer accent-emerald-600"
          />
          <ZoomIn className="h-4 w-4 shrink-0 text-slate-400" />
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] px-4 py-2 text-sm font-semibold text-[#4A5D57] transition hover:bg-[#E2EBE7] disabled:opacity-50 dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving || !imgSize}
            className="flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#047857] disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Photo
          </button>
        </div>
      </div>
    </div>
  );
}
