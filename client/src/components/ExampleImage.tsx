import { useEffect, useState } from "react";
import Icon from "./Icon";
import { T } from "../content";

/**
 * A small "Example" link shown next to a photo-slot label. Clicking it opens a
 * popup (lightbox) with the reference photograph for that angle, so sellers can
 * see exactly how the animal should be framed before uploading.
 */
export default function ExampleImage({ src, label, hint }: { src: string; label: string; hint?: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button type="button" className="eg-link" onClick={() => setOpen(true)} aria-label={`${T("View example")}: ${label}`}>
        <Icon name="image" size={13} /> {T("Example")}
      </button>
      {open && (
        <div className="eg-modal" role="dialog" aria-modal="true" aria-label={`${label} — ${T("Example")}`} onClick={() => setOpen(false)}>
          <div className="eg-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="eg-modal-head">
              <div><Icon name="image" size={15} /> <b>{label}</b> <span className="muted xs">· {T("Example")}</span></div>
              <button type="button" className="eg-close" onClick={() => setOpen(false)} aria-label={T("Close")}><Icon name="x" size={18} /></button>
            </div>
            <img src={src} alt={`${label} ${T("example")}`} />
            {hint && <div className="eg-modal-foot">{hint}</div>}
          </div>
        </div>
      )}
    </>
  );
}
