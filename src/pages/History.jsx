import React, { useMemo, useState } from "react";
import { useLifeOS } from "../store/LifeOSContext";
import Card from "../components/Card";
import HistoryCalendar from "../components/HistoryCalendar";
import DateRangePicker from "../components/DateRangePicker";
import ConfirmDialog from "../components/ConfirmDialog";
import { fmtHMS, niceDateLabel, resolveRange } from "../lib/dates";
import { dayStats, productivityScoreForDay, isProductiveDay } from "../lib/calc";
import { PRAYERS } from "../lib/defaults";
import { IconTrash, IconCheckCircle } from "../components/Icons";

export default function History() {
  const { days, todayKey, now, deleteDayRecord, setDayNotes, streaks } = useLifeOS();
  const [rangePreset, setRangePreset] = useState("last30");
  const [range, setRange] = useState(() => resolveRange("last30", now));
  const [selected, setSelected] = useState(todayKey);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");

  const day = days[selected];
  const stats = dayStats(day);

  const visibleKeys = useMemo(() => {
    return Object.keys(days)
      .filter((k) => (!range.startKey || k >= range.startKey) && (!range.endKey || k <= range.endKey))
      .sort((a, b) => (a < b ? 1 : -1));
  }, [days, range]);

  const select = (k) => {
    setSelected(k);
    setNoteDraft(days[k]?.notes || "");
  };

  const onRangeChange = (presetId, r) => {
    setRangePreset(presetId);
    setRange(r);
  };

  const confirmDelete = () => {
    deleteDayRecord(selected);
    setConfirmOpen(false);
    const remaining = visibleKeys.filter((k) => k !== selected);
    if (remaining[0]) select(remaining[0]);
  };

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h2 className="font-display text-xl font-semibold text-ink">History</h2>
        <p className="text-ink-faint text-sm mt-0.5">Every day is stored as its own permanent record — nothing is ever overwritten by a new day starting.</p>
      </div>

      <Card>
        <DateRangePicker value={rangePreset} onChange={onRangeChange} now={now} />
      </Card>

      <div className="grid lg:grid-cols-[300px_1fr] gap-6 items-start">
        <div className="space-y-6">
          <Card>
            <HistoryCalendar days={days} selectedKey={selected} onSelect={select} todayKey={todayKey} />
          </Card>

          <Card className="!p-3 max-h-[50vh] overflow-y-auto">
            <p className="text-[11px] text-ink-faint uppercase tracking-wider px-2 mb-2">
              {visibleKeys.length} day{visibleKeys.length === 1 ? "" : "s"} in range
            </p>
            <div className="space-y-1">
              {visibleKeys.length === 0 && <p className="text-ink-faint text-sm p-2">No records in this range.</p>}
              {visibleKeys.map((k) => {
                const s = dayStats(days[k]);
                return (
                  <button
                    key={k}
                    onClick={() => select(k)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-sm flex items-center justify-between focus-ring transition ${
                      selected === k ? "bg-white/[0.08] text-ink" : "text-ink-muted hover:bg-white/[0.04]"
                    }`}
                  >
                    <span>{k === todayKey ? "Today" : niceDateLabel(k)}</span>
                    <span className="font-mono text-xs text-ink-faint">{Math.round(s.pct)}%</span>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        {day ? (
          <div className="space-y-5">
            <Card>
              <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold text-ink">{selected === todayKey ? "Today" : niceDateLabel(selected)}</h3>
                  <p className="text-ink-faint text-xs mt-0.5">{selected}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-display text-2xl font-bold text-gradient">{Math.round(stats.pct)}%</p>
                    <p className="text-[10px] text-ink-faint uppercase tracking-wider">Productivity</p>
                  </div>
                  <button onClick={() => setConfirmOpen(true)} className="p-2 rounded-xl text-ink-faint hover:text-rose focus-ring" title="Delete this record">
                    <IconTrash className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                <MiniStat label="Completed" value={stats.completedTasks} />
                <MiniStat label="Missed" value={stats.missedTasks} />
                <MiniStat label="Skipped" value={stats.skippedTasks} />
                <MiniStat label="Prayers" value={`${stats.completedPrayers}/5`} />
                <MiniStat label="Focus" value={fmtHMS(stats.focusSec)} />
                <MiniStat label="Score" value={productivityScoreForDay(day)} />
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs">
                <span className={`px-2 py-1 rounded-full border ${isProductiveDay(day) ? "text-mint bg-mint/10 border-mint/25" : "text-ink-faint bg-white/[0.03] border-white/[0.06]"}`}>
                  {isProductiveDay(day) ? "Productive day" : "Below productive threshold"}
                </span>
              </div>
            </Card>

            <Card title="Tasks & Timer Sessions">
              <div className="space-y-3">
                {Object.entries(day.tasks).length === 0 && <p className="text-ink-faint text-sm">No tasks recorded.</p>}
                {Object.entries(day.tasks).map(([id, t]) => (
                  <div key={id} className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        {t.status === "completed" ? (
                          <IconCheckCircle className="w-4 h-4 text-mint shrink-0" />
                        ) : (
                          <span className={`w-4 h-4 rounded-full border shrink-0 ${t.status === "skipped" ? "border-ink-faint" : "border-amber"}`} />
                        )}
                        <span className="text-sm text-ink">{t.name}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-ink-faint">
                        <span className="capitalize">{t.status}</span>
                        <span className="font-mono">
                          {fmtHMS(t.timeSpentSec || 0)} / {t.durationMin}m planned
                        </span>
                      </div>
                    </div>
                    {t.timerSessions?.length > 0 && (
                      <div className="mt-2 pl-6 space-y-1">
                        {t.timerSessions.map((s, i) => (
                          <p key={i} className="text-[11px] text-ink-faint font-mono">
                            {new Date(s.start).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} →{" "}
                            {new Date(s.end).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} ({fmtHMS(s.durationSec)})
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Prayers that day">
              <div className="grid grid-cols-5 gap-2">
                {PRAYERS.map((p) => {
                  const rec = day.prayers?.[p];
                  return (
                    <div key={p} className={`rounded-xl p-3 text-center border ${rec?.completed ? "bg-mint/10 border-mint/30" : "bg-white/[0.03] border-white/[0.06]"}`}>
                      <p className="text-xs font-medium text-ink">{p}</p>
                      <p className="text-[10px] text-ink-faint mt-1">
                        {rec?.completed ? new Date(rec.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}
                      </p>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card title="Streak status as of this day">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2.5">
                  <p className="text-ink-faint text-[11px]">Overall (current)</p>
                  <p className="font-display font-semibold text-ink">{streaks.overall.current}d</p>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2.5">
                  <p className="text-ink-faint text-[11px]">Overall (longest)</p>
                  <p className="font-display font-semibold text-ink">{streaks.overall.longest}d</p>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2.5">
                  <p className="text-ink-faint text-[11px]">Prayer streak</p>
                  <p className="font-display font-semibold text-ink">{streaks.prayer.current}d</p>
                </div>
              </div>
            </Card>

            <Card title="Notes">
              <textarea
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                onBlur={() => setDayNotes(selected, noteDraft)}
                rows={3}
                placeholder="Add a note about this day…"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-ink text-sm focus-ring outline-none resize-none placeholder:text-ink-faint"
              />
            </Card>
          </div>
        ) : (
          <Card className="text-center py-12 text-ink-muted">No data recorded for this day.</Card>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this day's record?"
        description={`This will permanently delete all data for ${selected}. This cannot be undone.`}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2.5 text-center">
      <p className="font-display font-semibold text-ink text-sm">{value}</p>
      <p className="text-[10px] text-ink-faint mt-0.5">{label}</p>
    </div>
  );
}
