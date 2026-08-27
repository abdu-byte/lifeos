import React from "react";
import { IconWarning } from "./Icons";

export default function ConfirmDialog({ open, title, description, confirmLabel = "Delete Permanently", onCancel, onConfirm, busy }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={onCancel}>
      <div className="glass rounded-2xl p-6 w-full max-w-md shadow-glass" onClick={(e) => e.stopPropagation()}>
        <div className="w-11 h-11 rounded-xl bg-rose/10 border border-rose/25 flex items-center justify-center mb-4">
          <IconWarning className="w-5 h-5 text-rose" />
        </div>
        <h3 className="font-display text-lg font-semibold text-ink mb-2">{title}</h3>
        <p className="text-sm text-ink-muted mb-6 leading-relaxed">{description}</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.08] text-ink text-sm font-medium focus-ring hover:bg-white/[0.1]">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={busy}
            className="flex-1 py-2.5 rounded-xl bg-rose text-white text-sm font-medium focus-ring hover:opacity-90 disabled:opacity-50"
          >
            {busy ? "Deleting…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
