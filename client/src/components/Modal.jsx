import { useEffect } from "react";

// Koristi se za razlog odbijanja i potvrdu brisanja
export default function Modal({ open, title, onClose, children, actions }) {
  useEffect(() => {
    if (!open) return;
    const naTaster = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", naTaster);
    return () => window.removeEventListener("keydown", naTaster);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-pozadina" onClick={onClose}>
      <div className="card modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        {title && <h2>{title}</h2>}
        {children}
        {actions && <div className="modal-dugmad">{actions}</div>}
      </div>
    </div>
  );
}
