import React, { useMemo } from "react";
import { useLifeOS } from "../store/LifeOSContext";
import Card from "../components/Card";
import LineChart from "../components/charts/LineChart";
import BarChart from "../components/charts/BarChart";
import PieChart from "../components/charts/PieChart";
import { lastNDateKeys, niceDateLabel, monthKey } from "../lib/dates";
import { dayStats, categoryHoursByNameForKeys, focusSecondsForKey } from "../lib/calc";
import { PRAYERS } from "../lib/defaults";

function bucketWeeks(now, weeks = 8) {
  const buckets = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const keys = lastNDateKeys(7, new Date(now.getTime() - w * 7 * 86400000));
    buckets.push({ label: `Wk ${weeks - w}`, keys });
  }
  return buckets;
}

function bucketMonths(now, months = 6) {
  const buckets = [];
  for (let m = months - 1; m >= 0; m--) {
    const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const label = d.toLocaleDateString(undefined, { month: "short" });
    const mk = monthKey(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`);
    buckets.push({ label, monthKey: mk });
  }
  return buckets;
}

export default function Analytics() {
  const { days, tasks, now } = useLifeOS();

  const daily14 = useMemo(() => lastNDateKeys(14, now).map((k) => ({ label: niceDateLabel(k), value: dayStats(days[k]).pct })), [days, now]);

  const weekBuckets = useMemo(() => bucketWeeks(now, 8), [now]);
  const weekly8 = useMemo(
    () =>
      weekBuckets.map((b) => ({
        label: b.label,
        value: b.keys.reduce((s, k) => s + dayStats(days[k]).pct, 0) / b.keys.length,
      })),
    [weekBuckets, days]
  );

  const monthBuckets = useMemo(() => bucketMonths(now, 6), [now]);
  const monthly6 = useMemo(
    () =>
      monthBuckets.map((b) => {
        const keysInMonth = Object.keys(days).filter((k) => monthKey(k) === b.monthKey);
        const avg = keysInMonth.length ? keysInMonth.reduce((s, k) => s + dayStats(days[k]).pct, 0) / keysInMonth.length : 0;
        return { label: b.label, value: avg };
      }),
    [monthBuckets, days]
  );

  const sixMonthTrend = useMemo(() => {
    const keys = lastNDateKeys(182, now).filter((_, i) => i % 7 === 0);
    return keys.map((k) => ({ label: niceDateLabel(k), value: dayStats(days[k]).pct }));
  }, [days, now]);

  const yearBuckets = useMemo(() => bucketMonths(now, 12), [now]);
  const yearly12 = useMemo(
    () =>
      yearBuckets.map((b) => {
        const keysInMonth = Object.keys(days).filter((k) => monthKey(k) === b.monthKey);
        const avg = keysInMonth.length ? keysInMonth.reduce((s, k) => s + dayStats(days[k]).pct, 0) / keysInMonth.length : 0;
        return { label: b.label, value: avg };
      }),
    [yearBuckets, days]
  );

  const categoryWeekly = (name) => weekBuckets.map((b) => ({ label: b.label, value: Math.round(categoryHoursByNameForKeys(days, name, b.keys) * 10) / 10 }));

  const prayerWeekly = useMemo(
    () =>
      lastNDateKeys(7, now).map((k) => {
        const day = days[k];
        const c = day ? PRAYERS.filter((p) => day.prayers?.[p]?.completed).length : 0;
        return { label: niceDateLabel(k), value: (c / 5) * 100 };
      }),
    [days, now]
  );

  const focusTrend = useMemo(() => lastNDateKeys(14, now).map((k) => ({ label: niceDateLabel(k), value: Math.round((focusSecondsForKey(days, k) / 60) * 10) / 10 })), [days, now]);

  const todayStats = dayStats(days[lastNDateKeys(1, now)[0]]);
  const taskPie = [
    { label: "Completed", value: todayStats.completedTasks, color: "#34D399" },
    { label: "Pending", value: Math.max(todayStats.totalTasks - todayStats.completedTasks, 0), color: "#5B6376" },
  ];

  const categoryDistribution = useMemo(
    () => tasks.map((t) => ({ label: t.name, value: Math.round(categoryHoursByNameForKeys(days, t.name, Object.keys(days)) * 10) / 10 })).filter((d) => d.value > 0),
    [tasks, days]
  );

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h2 className="font-display text-xl font-semibold text-ink">Analytics</h2>
        <p className="text-ink-faint text-sm mt-0.5">Every chart here recalculates automatically from your task and prayer history.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="Daily Productivity" subtitle="Last 14 days">
          <LineChart data={daily14} color="#7C5CFC" max={100} />
        </Card>
        <Card title="Weekly Productivity" subtitle="Last 8 weeks, average % per week">
          <BarChart data={weekly8} colorFrom="#7C5CFC" colorTo="#9B82FF" max={100} />
        </Card>
        <Card title="Monthly Productivity" subtitle="Last 6 months, average %">
          <BarChart data={monthly6} colorFrom="#22D3EE" colorTo="#7C5CFC" max={100} />
        </Card>
        <Card title="Six-Month Progress" subtitle="Weekly sampled trend">
          <LineChart data={sixMonthTrend} color="#34D399" max={100} />
        </Card>
        <Card title="Yearly Progress" subtitle="Monthly average across the year" className="lg:col-span-2">
          <BarChart data={yearly12} colorFrom="#FBBF24" colorTo="#FB7185" max={100} />
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="Python Hours" subtitle="Hours logged per week">
          <BarChart data={categoryWeekly("Python Study")} colorFrom="#7C5CFC" colorTo="#9B82FF" suffix="h" max={undefined} />
        </Card>
        <Card title="Trading Hours" subtitle="Hours logged per week">
          <BarChart data={categoryWeekly("Trading")} colorFrom="#22D3EE" colorTo="#34D399" suffix="h" />
        </Card>
        <Card title="AI Course Hours" subtitle="Hours logged per week">
          <BarChart data={categoryWeekly("AI Course")} colorFrom="#FBBF24" colorTo="#FB7185" suffix="h" />
        </Card>
        <Card title="AI App Development Hours" subtitle="Hours logged per week">
          <BarChart data={categoryWeekly("AI App Development")} colorFrom="#FB7185" colorTo="#9B82FF" suffix="h" />
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="Prayer Completion" subtitle="Last 7 days, % of 5 prayers">
          <BarChart data={prayerWeekly} colorFrom="#34D399" colorTo="#22D3EE" max={100} />
        </Card>
        <Card title="Focus Time" subtitle="Minutes focused per day, last 14 days">
          <LineChart data={focusTrend} color="#9B82FF" />
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="Task Completion Today">
          <PieChart data={taskPie} />
        </Card>
        <Card title="Category Distribution" subtitle="All-time hours by task">
          <PieChart data={categoryDistribution.length ? categoryDistribution : [{ label: "No data yet", value: 0 }]} />
        </Card>
      </div>
    </div>
  );
}
