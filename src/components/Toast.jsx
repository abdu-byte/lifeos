import React, { useEffect } from "react";
import { useLifeOS } from "../store/LifeOSContext";
import { IconBell, IconClose } from "./Icons";

export default function Toast() {
  const { toast, clearToast } = useLifeOS();

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(clearToast, 4500);
    return () => clearTimeout(t);
  }, [toast, clearToast]);

  if (!toast) return null;

  return (
    <div key={toast.id} className="fixed bottom-5 right-5 z-[90] max-w-sm animate-fade-up">
      <div className="glass rounded-2xl px-4 py-3.5 flex items-start gap-3 shadow-glass">
        <div className="w-8 h-8 rounded-lg bg-brand-gradient flex items-center justify-center shrink-0">
          <IconBell className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-ink">{toast.title}</p>
          {toast.body && <p className="text-xs text-ink-muted mt-0.5">{toast.body}</p>}
        </div>
        <button onClick={clearToast} className="text-ink-faint hover:text-ink shrink-0 focus-ring rounded">
          <IconClose className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
