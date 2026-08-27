import React from "react";

export default function Card({ children, className = "", title, subtitle, right, as: As = "div" }) {
  return (
    <As className={`glass rounded-2xl shadow-glass p-5 ${className}`}>
      {(title || right) && (
        <div className="flex items-start justify-between mb-4">
          <div>
            {title && <h3 className="font-display text-[15px] font-semibold text-ink tracking-wide">{title}</h3>}
            {subtitle && <p className="text-xs text-ink-faint mt-0.5">{subtitle}</p>}
          </div>
          {right}
        </div>
      )}
      {children}
    </As>
  );
}
