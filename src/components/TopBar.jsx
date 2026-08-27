import React from "react";
import { useLifeOS } from "../store/LifeOSContext";
import { fmtClock, fmtFullDate } from "../lib/dates";
import { IconMenu, IconFire } from "./Icons";
import SyncStatus from "./SyncStatus";

export default function TopBar({ onMenu, title }) {
  const { now, streaks } = useLifeOS();
  return (
    <div className="sticky top-0 z-20 backdrop-blur-xl bg-base/70 border-b border-white/[0.06]">
      <div className="flex items-center justify-between px-5 lg:px-8 h-16">
        <div className="flex items-center gap-3">
          <button onClick={onMenu} className="lg:hidden p-2 -ml-2 text-ink-muted focus-ring rounded-lg">
            <IconMenu className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display font-semibold text-lg text-ink leading-none">{title}</h1>
            <p className="text-xs text-ink-faint mt-1 hidden sm:block">{fmtFullDate(now)}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <SyncStatus compact />
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.07] text-amber text-xs font-mono">
            <IconFire className="w-4 h-4" />
            {streaks.overall.current} day streak
          </div>
          <div className="font-mono text-sm text-ink-muted tabular-nums w-[104px] text-right">{fmtClock(now)}</div>
        </div>
      </div>
    </div>
  );
}
