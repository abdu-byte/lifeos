import React, { useMemo } from "react";
import { useLifeOS } from "../store/LifeOSContext";
import Card from "../components/Card";
import Ring from "../components/Ring";
import LineChart from "../components/charts/LineChart";
import { fmtHMS, fmtDuration, lastNDateKeys, niceDateLabel } from "../lib/dates";
import { dayStats } from "../lib/calc";
import { pickQuote } from "../lib/defaults";
import { IconBolt, IconFire, IconCheckCircle, IconSparkles, IconPlay } from "../components/Icons";
import { Link } from "react-router-dom";

function Stat({ label, value, icon: Icon, accent = "text-ink" }) {
  return (
    <Card className="!p-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-[11px] uppercase tracking-wider text-ink-faint">{label}</p>
        {Icon && <Icon className="w-4 h-4 text-ink-faint" />}
      </div>
      <p className={`font-display text-2xl font-semibold ${accent}`}>{value}</p>
    </Card>
  );
}

function Orbit({ tasks, todayRecord, currentTaskId, dailyPct }) {
  const satellites = tasks.slice(0, 6);
  const radius = 128;
  return (
    <div className="relative mx-auto" style={{ width: 300, height: 300 }}>
      {satellites.map((t, i) => {
        const angle = (i / satellites.length) * 2 * Math.PI - Math.PI / 2;
        const x = 150 + radius * Math.cos(angle) - 32;
        const y = 150 + radius * Math.sin(angle) - 32;
        const rec = todayRecord.tasks[t.id];
        const pct = rec?.status === "completed" ? 100 : rec?.status === "in-progress" ? 50 : 0;
        const active = currentTaskId === t.id;
        return (
          <div key={t.id} className="absolute animate-fade-up" style={{ left: x, top: y, width: 64, height: 64, animationDelay: `${i * 60}ms` }} title={t.name}>
            <Ring
              size={64}
              stroke={5}
              pct={pct}
              gradFrom={rec?.status === "completed" ? "#34D399" : "#7C5CFC"}
              gradTo={rec?.status === "completed" ? "#22D3EE" : "#9B82FF"}
            >
              <div className={`w-2 h-2 rounded-full ${active ? "bg-cyan animate-pulse-soft" : rec?.status === "completed" ? "bg-mint" : "bg-white/20"}`} />
            </Ring>
            <p className="text-[9px] text-ink-faint text-center mt-1 truncate w-16 -ml-1">{t.name}</p>
          </div>
        );
      })}
      <div className="absolute" style={{ left: 150 - 75, top: 150 - 75 }}>
        <Ring size={150} stroke={12} pct={dailyPct}>
          <div className="text-center">
            <p className="font-display text-3xl font-bold text-gradient">{Math.round(dailyPct)}%</p>
            <p className="text-[10px] text-ink-faint uppercase tracking-wider mt-0.5">Today</p>
          </div>
        </Ring>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const {
    tasks,
    todayRecord,
    days,
    now,
    progress,
    score,
    streaks,
    currentTask,
    nextTask,
    completedToday,
    remainingToday,
    focusSecToday,
    startTask,
  } = useLifeOS();

  const stats = dayStats(todayRecord);
  const quote = useMemo(() => pickQuote(now.getDate() + now.getMonth() * 31), [now]);

  const weekTrend = useMemo(
    () => lastNDateKeys(7, now).map((k) => ({ label: niceDateLabel(k), value: dayStats(days[k]).pct })),
    [days, now]
  );

  const hour = now.getHours();
  const greeting = hour < 5 ? "Still up" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : hour < 21 ? "Good evening" : "Winding down";

  return (
    <div className="space-y-6 pb-10">
      <div className="grid lg:grid-cols-[1.1fr_1.4fr] gap-6">
        <Card className="relative overflow-hidden bg-aurora">
          <p className="text-ink-muted text-sm">{greeting},</p>
          <h2 className="font-display text-2xl font-bold text-ink mb-4">let's build today.</h2>
          <Orbit tasks={tasks} todayRecord={todayRecord} currentTaskId={currentTask?.id} dailyPct={stats.pct} />
          <p className="text-center text-xs text-ink-faint mt-2 italic px-4">"{quote}"</p>
        </Card>

        <div className="grid sm:grid-cols-2 gap-4">
          <Card title="Current Task" subtitle={currentTask ? "In progress" : "Nothing running"} className="flex flex-col justify-between">
            {currentTask ? (
              <>
                <p className="font-display text-xl font-semibold text-ink mt-2">{currentTask.name}</p>
                <p className="text-ink-faint text-xs mt-1">{fmtDuration(currentTask.durationMin)} planned</p>
                <Link to="/routine" className="mt-4 inline-flex items-center gap-1.5 text-xs text-violet-soft font-medium">
                  Open timer →
                </Link>
              </>
            ) : (
              <>
                <p className="text-ink-muted text-sm mt-2">No active task right now.</p>
                {nextTask && (
                  <button
                    onClick={() => startTask(nextTask.id)}
                    className="mt-4 inline-flex items-center gap-2 text-sm bg-brand-gradient text-white px-3.5 py-2 rounded-xl w-fit focus-ring hover:opacity-90"
                  >
                    <IconPlay className="w-4 h-4" /> Start {nextTask.name}
                  </button>
                )}
              </>
            )}
          </Card>
          <Card title="Next Task" subtitle="Highlighted up next">
            {nextTask ? (
              <>
                <p className="font-display text-xl font-semibold text-ink mt-2">{nextTask.name}</p>
                <p className="text-ink-faint text-xs mt-1">{fmtDuration(nextTask.durationMin)} planned</p>
              </>
            ) : (
              <p className="text-ink-muted text-sm mt-2">All tasks handled for today 🎉</p>
            )}
          </Card>
          <Stat label="Completed Tasks" value={completedToday} icon={IconCheckCircle} accent="text-mint" />
          <Stat label="Remaining Tasks" value={Math.max(remainingToday, 0)} icon={IconSparkles} accent="text-amber" />
          <Stat label="Focus Time Today" value={fmtHMS(focusSecToday)} icon={IconBolt} />
          <Stat label="Productivity Score" value={`${score}`} icon={IconFire} accent="text-gradient" />
        </div>
      </div>

      <div className="grid md:grid-cols-5 gap-4">
        {[
          ["Daily", progress.daily],
          ["Weekly", progress.weekly],
          ["Monthly", progress.monthly],
          ["6-Month", progress.sixMonth],
          ["Yearly", progress.yearly],
        ].map(([label, pct]) => (
          <Card key={label} className="!p-4 flex flex-col items-center">
            <Ring size={84} stroke={7} pct={pct}>
              <span className="font-mono text-sm font-semibold text-ink">{Math.round(pct)}%</span>
            </Ring>
            <p className="text-xs text-ink-faint mt-3">{label} Progress</p>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6">
        <Card title="7-Day Productivity Trend" subtitle="Daily completion percentage">
          <LineChart data={weekTrend} color="#22D3EE" max={100} />
        </Card>
        <Card title="Streaks" subtitle="Consecutive productive days">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-ink-muted text-sm">
                <IconFire className="w-4 h-4 text-amber" /> Current streak
              </div>
              <span className="font-display font-bold text-xl text-ink">{streaks.overall.current}d</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-ink-muted text-sm">
                <IconSparkles className="w-4 h-4 text-violet-soft" /> Longest streak
              </div>
              <span className="font-display font-bold text-xl text-ink">{streaks.overall.longest}d</span>
            </div>
            <div className="h-px bg-white/[0.06]" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-ink-muted text-sm">🕌 Prayer streak</div>
              <span className="font-display font-bold text-xl text-ink">{streaks.prayer.current}d</span>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Category Streaks" subtitle="Current / longest, computed from your actual daily records">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {Object.values(streaks.byCategory).map((c) => (
            <div key={c.name} className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3.5">
              <p className="text-xs text-ink-muted truncate mb-2">{c.name}</p>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-xl font-bold text-ink">{c.current}</span>
                <span className="text-[11px] text-ink-faint">current</span>
              </div>
              <p className="text-[11px] text-ink-faint mt-1">
                Longest {c.longest}d · {c.totalDays} total days
              </p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
