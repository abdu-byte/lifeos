import React from "react";

const PALETTE = ["#7C5CFC", "#22D3EE", "#34D399", "#FBBF24", "#FB7185", "#9B82FF", "#60A5FA"];

export default function PieChart({ data, size = 160, thickness = 26 }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let acc = 0;

  if (!total) {
    return (
      <div className="flex items-center justify-center text-ink-faint text-sm" style={{ height: size }}>
        No data yet
      </div>
    );
  }

  return (
    <div className="flex items-center gap-5">
      <svg width={size} height={size} className="-rotate-90 shrink-0">
        {data.map((d, i) => {
          const frac = d.value / total;
          const dash = frac * c;
          const offset = c - acc * c;
          acc += frac;
          return (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={d.color || PALETTE[i % PALETTE.length]}
              strokeWidth={thickness}
              strokeDasharray={`${dash} ${c - dash}`}
              strokeDashoffset={offset}
              strokeLinecap={data.length > 1 ? "butt" : "round"}
            />
          );
        })}
      </svg>
      <div className="flex flex-col gap-2 text-sm">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.color || PALETTE[i % PALETTE.length] }} />
            <span className="text-ink-muted">{d.label}</span>
            <span className="font-mono text-ink ml-auto pl-3">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
