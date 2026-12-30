import { useEffect, useRef, useState, useCallback } from "react";
import Icon from "./Icon";
import { T } from "../content";

export interface LightboxItem { url: string; label?: string }

const MIN = 1, MAX = 4, STEP = 0.5;

/**
 * Full-screen image lightbox with zoom + pan. Click the backdrop or press Esc to
 * close, use the +/−/reset controls or the mouse wheel to zoom, drag to pan when
 * zoomed, and the arrows (or ←/→ keys) to move between gallery photos.
 */
export default function Lightbox({ items, index, onClose, onIndex }: {
  items: LightboxItem[];
  index: number;
  onClose: () => void;
  onIndex: (i: number) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const item = items[index];

  const reset = useCallback(() => { setZoom(1); setPan({ x: 0, y: 0 }); }, []);
  const go = useCallback((d: number) => {
    if (items.length < 2) return;
    onIndex((index + d + items.length) % items.length);
    reset();
  }, [index, items.length, onIndex, reset]);

  const zoomBy = useCallback((d: number) => {
    setZoom((z) => {
      const nz = Math.min(MAX, Math.max(MIN, +(z + d).toFixed(2)));
      if (nz === 1) setPan({ x: 0, y: 0 });
      return nz;
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "+" || e.key === "=") zoomBy(STEP);
      else if (e.key === "-") zoomBy(-STEP);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose, go, zoomBy]);

  function onDown(e: React.PointerEvent) {
    if (zoom === 1) return;
    drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onMove(e: React.PointerEvent) {
    if (!drag.current) return;
    setPan({ x: drag.current.px + (e.clientX - drag.current.x), y: drag.current.py + (e.clientY - drag.current.y) });
  }
  function onUp() { drag.current = null; }

  return (
    <div className="lb-modal" role="dialog" aria-modal="true" aria-label={item.label || T("Photo")} onClick={onClose}>
      <div className="lb-bar" onClick={(e) => e.stopPropagation()}>
        <span className="lb-title">{item.label ? T(item.label) : ""}{items.length > 1 ? ` · ${index + 1}/${items.length}` : ""}</span>
        <div className="lb-tools">
          <button type="button" onClick={() => zoomBy(-STEP)} disabled={zoom <= MIN} aria-label={T("Zoom out")}><Icon name="minus" size={18} /></button>
          <span className="lb-zoom">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => zoomBy(STEP)} disabled={zoom >= MAX} aria-label={T("Zoom in")}><Icon name="plus" size={18} /></button>
          <button type="button" onClick={reset} disabled={zoom === 1 && pan.x === 0 && pan.y === 0} aria-label={T("Reset zoom")}><Icon name="scan" size={16} /></button>
          <button type="button" onClick={onClose} aria-label={T("Close")}><Icon name="x" size={20} /></button>
        </div>
      </div>

      {items.length > 1 && (
        <button type="button" className="lb-nav lb-prev" onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label={T("Previous")}><Icon name="chevron-left" size={28} /></button>
      )}

      <div className="lb-stage" onClick={(e) => e.stopPropagation()}>
        <img
          src={item.url}
          alt={item.label || ""}
          className="lb-img"
          draggable={false}
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, cursor: zoom > 1 ? (drag.current ? "grabbing" : "grab") : "zoom-in" }}
          onClick={() => zoom === 1 ? zoomBy(STEP) : reset()}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onWheel={(e) => zoomBy(e.deltaY < 0 ? STEP : -STEP)}
        />
      </div>

      {items.length > 1 && (
        <button type="button" className="lb-nav lb-next" onClick={(e) => { e.stopPropagation(); go(1); }} aria-label={T("Next")}><Icon name="chevron-right" size={28} /></button>
      )}
    </div>
  );
}
