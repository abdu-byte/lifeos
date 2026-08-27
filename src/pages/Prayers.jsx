import React, { useMemo } from "react";
import { useLifeOS } from "../store/LifeOSContext";
import Card from "../components/Card";
import Ring from "../components/Ring";
import BarChart from "../components/charts/BarChart";
import { PRAYERS } from "../lib/defaults";
import { lastNDateKeys, niceDateLabel } from "../lib/dates";

function prayerPctForDays(days, keys) {
  let done = 0,
    total = 0;
  keys.forEach((k) => {
    const day = days[k];
    if (!day) return;
    PRAYERS.forEach((p) => {
      total++;
      if (day.prayers?.[p]?.completed) done++;
    });
  });
  return total ? (done / total) * 100 : 0;
}

export default function Prayers() {
  const { todayRecord, todayKey, days, now, togglePrayer, streaks } = useLifeOS();

  const periods = useMemo(() => {
    return {
      daily: prayerPctForDays(days, [todayKey]),
      weekly: prayerPctForDays(days, lastNDateKeys(7, now)),
      monthly: prayerPctForDays(days, lastNDateKeys(30, now)),
      sixMonth: prayerPctForDays(days, lastNDateKeys(182, now)),
      yearly: prayerPctForDays(days, lastNDateKeys(365, now)),
    };
  }, [days, now, todayKey]);

  const weekData = useMemo(
    () =>
      lastNDateKeys(7, now).map((k) => {
        const day = days[k];
        const completed = day ? PRAYERS.filter((p) => day.prayers?.[p]?.completed).length : 0;
        return { label: niceDateLabel(k), value: (completed / 5) * 100 };
      }),
    [days, now]
  );

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h2 className="font-display text-xl font-semibold text-ink">Prayer Tracker</h2>
        <p className="text-ink-faint text-sm mt-0.5">Mark each prayer as it's completed — your progress updates automatically.</p>
      </div>

      <Card>
        <div className="grid sm:grid-cols-5 gap-3">
          {PRAYERS.map((name) => {
            const rec = todayRecord.prayers[name] || { completed: false, missed: false, time: null };
            return (
              <button
                key={name}
                onClick={() => togglePrayer(name)}
                className={`rounded-2xl p-4 border text-left transition-all focus-ring ${
                  rec.completed ? "bg-mint/10 border-mint/30" : "bg-white/[0.03] border-white/[0.07] hover:border-white/[0.15]"
                }`}
              >
                <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center mb-3 ${rec.completed ? "bg-mint border-mint" : "border-white/20"}`}>
                  {rec.completed && <span className="text-base text-black text-xs">✓</span>}
                </div>
                <p className="font-display font-semibold text-ink">{name}</p>
                <p className="text-[11px] text-ink-faint mt-1">
                  {rec.completed && rec.time ? new Date(rec.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Not marked"}
                </p>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid md:grid-cols-5 gap-4">
        {[
          ["Daily", periods.daily],
          ["Weekly", periods.weekly],
          ["Monthly", periods.monthly],
          ["6-Month", periods.sixMonth],
          ["Yearly", periods.yearly],
        ].map(([label, pct]) => (
          <Card key={label} className="!p-4 flex flex-col items-center">
            <Ring size={80} stroke={7} pct={pct} gradFrom="#34D399" gradTo="#22D3EE">
              <span className="font-mono text-sm font-semibold text-ink">{Math.round(pct)}%</span>
            </Ring>
            <p className="text-xs text-ink-faint mt-3">{label}</p>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6">
        <Card title="Prayer Consistency" subtitle="Last 7 days, % of 5 prayers completed">
          <BarChart data={weekData} colorFrom="#34D399" colorTo="#22D3EE" max={100} />
        </Card>
        <Card title="Prayer Streaks" subtitle="All five prayers completed same-day">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-ink-muted text-sm">Current streak</span>
              <span className="font-display font-bold text-xl text-ink">{streaks.prayer.current}d</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted text-sm">Longest streak</span>
              <span className="font-display font-bold text-xl text-ink">{streaks.prayer.longest}d</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
