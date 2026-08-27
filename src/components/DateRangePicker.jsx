import React, { useState } from "react";
import { RANGE_PRESETS, resolveRange, dateKey } from "../lib/dates";

// Controlled: `value` is a preset id ("today", "last7", "custom", ...).
// Calls onChange(presetId, { startKey, endKey, label }) whenever the
// resolved range changes — including when custom start/end dates move.
export default function DateRangePicker({ value, onChange, now = new Date(), compact = false }) {
  const [customStart, setCustomStart] = useState(dateKey(now));
  const [customEnd, setCustomEnd] = useState(dateKey(now));

  const pick = (presetId) => {
    const range = resolveRange(presetId, now, { startKey: customStart, endKey: customEnd });
    onChange(presetId, range);
  };

  const updateCustom = (which, val) => {
    const next = { startKey: which === "start" ? val : customStart, endKey: which === "end" ? val : customEnd };
    if (which === "start") setCustomStart(val);
    else setCustomEnd(val);
    onChange("custom", resolveRange("custom", now, next));
  };

  return (
    <div>
      <div className={`flex flex-wrap gap-2 ${compact ? "" : "mb-3"}`}>
        {RANGE_PRESETS.map((p) => (
          <button
            key={p.id}
            onClick={() => pick(p.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border focus-ring transition ${
              value === p.id ? "bg-brand-gradient border-transparent text-white" : "border-white/[0.08] text-ink-muted hover:text-ink hover:border-white/[0.15]"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {value === "custom" && (
        <div className="flex flex-wrap items-end gap-3 mt-2">
          <div>
            <label className="block text-[11px] text-ink-faint mb-1">Start date</label>
            <input
              type="date"
              value={customStart}
              max={customEnd}
              onChange={(e) => updateCustom("start", e.target.value)}
              className="px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-ink text-sm focus-ring outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] text-ink-faint mb-1">End date</label>
            <input
              type="date"
              value={customEnd}
              min={customStart}
              max={dateKey(now)}
              onChange={(e) => updateCustom("end", e.target.value)}
              className="px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-ink text-sm focus-ring outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}
