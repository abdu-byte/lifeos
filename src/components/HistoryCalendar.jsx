import React, { useMemo, useState } from "react";
import { dateKey } from "../lib/dates";
import { dayStats } from "../lib/calc";
import { IconChevronLeft, IconChevronRight } from "./Icons";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function statusFor(days, key) {
  const day = days[key];
  if (!day) return "none";
  const pct = dayStats(day).pct;
  if (pct >= 70) return "productive";
  if (pct >= 30) return "partial";
  return "low";
}

const DOT_CLASS = {
  productive: "bg-mint",
  partial: "bg-amber",
  low: "bg-rose",
  none: "bg-white/10",
};

export default function HistoryCalendar({ days, selectedKey, onSelect, todayKey }) {
  const [cursor, setCursor] = useState(() => {
    const d = selectedKey ? new Date(selectedKey) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const cells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const out = [];
    for (let i = 0; i < startOffset; i++) out.push(null);
    for (let d = 1; d <= daysInMonth; d++) out.push(new Date(year, month, d));
    return out;
  }, [cursor]);

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} className="p-1.5 rounded-lg text-ink-faint hover:text-ink focus-ring">
          <IconChevronLeft className="w-4 h-4" />
        </button>
        <p className="font-display text-sm font-semibold text-ink">{cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</p>
        <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} className="p-1.5 rounded-lg text-ink-faint hover:text-ink focus-ring">
          <IconChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
        {WEEKDAYS.map((w) => (
          <p key={w} className="text-[10px] text-ink-faint uppercase tracking-wide">
            {w[0]}
          </p>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const key = dateKey(d);
          const status = statusFor(days, key);
          const isSelected = key === selectedKey;
          const isToday = key === todayKey;
          return (
            <button
              key={key}
              onClick={() => onSelect(key)}
              className={`aspect-square rounded-lg flex flex-col items-center justify-center gap-0.5 text-xs focus-ring transition ${
                isSelected ? "bg-brand-gradient text-white" : isToday ? "bg-white/[0.08] text-ink" : "text-ink-muted hover:bg-white/[0.05]"
              }`}
            >
              <span>{d.getDate()}</span>
              <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? "bg-white" : DOT_CLASS[status]}`} />
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3 mt-4 text-[10px] text-ink-faint">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-mint" /> Productive
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber" /> Partial
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-rose" /> Low
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-white/10" /> No data
        </span>
      </div>
    </div>
  );
}