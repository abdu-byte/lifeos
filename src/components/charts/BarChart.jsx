import React, { useState } from "react";

export default function BarChart({ data, height = 180, colorFrom = "#7C5CFC", colorTo = "#22D3EE", suffix = "%", max: maxOverride }) {
  const [hover, setHover] = useState(null);
  if (!data || data.length === 0) return <div className="text-ink-faint text-sm">No data yet</div>;
  const max = maxOverride || Math.max(...data.map((d) => d.value), 1);
  const barW = 100 / data.length;
  const gradId = `barGrad-${colorFrom.replace("#", "")}`;

  return (
    <div className="relative w-full" style={{ height }}>
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colorTo} />
            <stop offset="100%" stopColor={colorFrom} />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2="100" y1={height * (1 - f) - 16} y2={height * (1 - f) - 16} stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
        ))}
        {data.map((d, i) => {
          const h = Math.max((d.value / max) * (height - 24), d.value > 0 ? 3 : 0);
          const x = i * barW + barW * 0.2;
          const w = barW * 0.6;
          const y = height - 20 - h;
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={x} y={y} width={w} height={h} rx={1.6} fill={`url(#${gradId})`} opacity={hover === null || hover === i ? 1 : 0.35} style={{ transition: "opacity .2s" }} />
            </g>
          );
        })}
      </svg>
      <div className="flex text-[10px] text-ink-faint mt-1 font-mono">
        {data.map((d, i) => (
          <div key={i} className="flex-1 text-center truncate">{d.label}</div>
        ))}
      </div>
      {hover !== null && (
        <div className="absolute top-0 left-0 glass rounded-lg px-2 py-1 text-xs font-mono pointer-events-none" style={{ left: `${(hover + 0.5) * barW}%`, transform: "translateX(-50%)" }}>
          {Math.round(data[hover].value)}
          {suffix}
        </div>
      )}
    </div>
  );
}
