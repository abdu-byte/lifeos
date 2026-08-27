import React from "react";

export default function LineChart({ data, height = 180, color = "#22D3EE", max: maxOverride, area = true }) {
  if (!data || data.length === 0) return <div className="text-ink-faint text-sm">No data yet</div>;
  const max = maxOverride || Math.max(...data.map((d) => d.value), 1);
  const w = 100;
  const step = data.length > 1 ? w / (data.length - 1) : 0;
  const pts = data.map((d, i) => {
    const x = i * step;
    const y = height - 20 - (d.value / max) * (height - 30);
    return [x, y];
  });
  const path = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0]},${p[1]}`).join(" ");
  const areaPath = `${path} L${pts[pts.length - 1][0]},${height - 20} L0,${height - 20} Z`;
  const gradId = `lineGrad-${color.replace("#", "")}`;

  return (
    <div className="w-full" style={{ height }}>
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2="100" y1={20 + (height - 30) * f} y2={20 + (height - 30) * f} stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
        ))}
        {area && <path d={areaPath} fill={`url(#${gradId})`} stroke="none" />}
        <path d={path} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {pts.map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r="1.4" fill={color} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <div className="flex text-[10px] text-ink-faint mt-1 font-mono">
        {data.map((d, i) => (
          <div key={i} className="flex-1 text-center truncate">{d.label}</div>
        ))}
      </div>
    </div>
  );
}
