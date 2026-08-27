import React from "react";
import { IconWarning } from "./Icons";

export default function AuthLayout({ title, subtitle, children, error, notice }) {
  return (
    <div className="min-h-screen bg-base bg-aurora flex items-center justify-center p-5">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2.5 justify-center mb-8">
          <div className="w-10 h-10 rounded-xl bg-brand-gradient flex items-center justify-center shadow-glow">
            <span className="font-display font-bold text-white text-base">L</span>
          </div>
          <div className="text-left">
            <p className="font-display font-semibold text-ink leading-none tracking-wide">LifeOS</p>
            <p className="text-[10px] text-ink-faint mt-1 tracking-widest uppercase">Daily Command Center</p>
          </div>
        </div>

        <div className="glass rounded-3xl p-7 sm:p-8 shadow-glass animate-fade-up">
          <h1 className="font-display text-xl font-semibold text-ink text-center">{title}</h1>
          {subtitle && <p className="text-ink-faint text-sm text-center mt-1.5">{subtitle}</p>}

          {notice && (
            <div className="mt-5 rounded-xl bg-cyan/10 border border-cyan/25 px-3.5 py-2.5 text-cyan text-xs">{notice}</div>
          )}
          {error && (
            <div className="mt-5 rounded-xl bg-rose/10 border border-rose/25 px-3.5 py-2.5 text-rose text-xs flex items-start gap-2">
              <IconWarning className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
