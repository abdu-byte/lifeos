// Pure calculation functions — every value here is derived strictly from
// the permanent daily records (never from "today's" live task config), so
// analytics, streaks, and scores computed for a past date stay accurate
// forever, even after tasks are renamed, retimed, added, or removed.

import { PRAYERS, ACHIEVEMENTS } from "./defaults";
import { dateKey, addDays, lastNDateKeys } from "./dates";

export function emptyDay(key, tasks) {
  const taskMap = {};
  tasks.forEach((t) => {
    taskMap[t.id] = {
      name: t.name,
      category: t.category || t.name,
      durationMin: t.durationMin, // snapshotted at creation — never re-synced from later task edits
      status: "pending",
      timeSpentSec: 0,
      completedAt: null,
      startedAt: null,
      notes: "",
      timerSessions: [], // [{start, end, durationSec}] — supports the History/Excel "timer sessions" view
    };
  });
  const prayerMap = {};
  PRAYERS.forEach((p) => (prayerMap[p] = { completed: false, missed: false, time: null }));
  const now = new Date().toISOString();
  return { date: key, tasks: taskMap, prayers: prayerMap, notes: "", createdAt: now, updatedAt: now };
}

export function dayStats(day) {
  if (!day) return { totalUnits: 0, completedUnits: 0, pct: 0, completedTasks: 0, missedTasks: 0, skippedTasks: 0, totalTasks: 0, completedPrayers: 0, focusSec: 0 };
  const taskEntries = Object.values(day.tasks || {});
  const totalTasks = taskEntries.length;
  const completedTasks = taskEntries.filter((t) => t.status === "completed").length;
  const skippedTasks = taskEntries.filter((t) => t.status === "skipped").length;
  const missedTasks = taskEntries.filter((t) => t.status === "pending" || t.status === "in-progress").length;
  const focusSec = taskEntries.reduce((s, t) => s + (t.timeSpentSec || 0), 0);
  const completedPrayers = PRAYERS.filter((p) => day.prayers?.[p]?.completed).length;
  const totalUnits = totalTasks + PRAYERS.length;
  const completedUnits = completedTasks + completedPrayers;
  const pct = totalUnits ? (completedUnits / totalUnits) * 100 : 0;
  return { totalUnits, completedUnits, pct, completedTasks, missedTasks, skippedTasks, totalTasks, completedPrayers, focusSec };
}

// Productivity score for ONE day, using only that day's own recorded planned
// durations — never the live/current tasks list — so a past day's score
// can't silently change just because today's routine was edited later.
export function productivityScoreForDay(day) {
  if (!day) return 0;
  const stats = dayStats(day);
  const plannedSec = Object.values(day.tasks || {}).reduce((s, t) => s + (t.durationMin || 0) * 60, 0);
  const focusBonus = plannedSec ? Math.min(stats.focusSec / plannedSec, 1) * 100 : 0;
  return Math.round(stats.pct * 0.75 + focusBonus * 0.25);
}

export function periodProgress(days, n, from = new Date()) {
  const keys = lastNDateKeys(n, from);
  const pcts = keys.map((k) => dayStats(days[k]).pct);
  const avg = pcts.reduce((a, b) => a + b, 0) / (pcts.length || 1);
  return { avg, keys, pcts };
}

export function allProgress(days, from = new Date()) {
  return {
    daily: dayStats(days[dateKey(from)]).pct,
    weekly: periodProgress(days, 7, from).avg,
    monthly: periodProgress(days, 30, from).avg,
    sixMonth: periodProgress(days, 182, from).avg,
    yearly: periodProgress(days, 365, from).avg,
  };
}

// ---------------------------------------------------------------------------
// Streaks — always computed by walking the actual stored dates, never by
// incrementing a stored counter. A day with no record is neither productive
// nor unproductive — it simply isn't part of any run.
// ---------------------------------------------------------------------------

// Current streak ending today: walks backward from `from` day by day.
export function currentStreak(days, predicate, from = new Date()) {
  let streak = 0;
  let cursor = new Date(from);
  for (let i = 0; i < 3650; i++) {
    const key = dateKey(cursor);
    const day = days[key];
    const ok = day && predicate(day);
    if (ok) {
      streak++;
      cursor = addDays(cursor, -1);
    } else if (key === dateKey(from)) {
      // Today may simply not be finished yet — don't let that break the streak,
      // just don't count it either; keep checking from yesterday.
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

// Longest historical run of consecutive predicate-true calendar dates.
export function longestStreak(days, predicate) {
  const keys = Object.keys(days).sort();
  let longest = 0;
  let run = 0;
  let prevDate = null;
  keys.forEach((k) => {
    const day = days[k];
    const ok = predicate(day);
    const d = new Date(k);
    if (ok) {
      if (prevDate && Math.round((d - prevDate) / 86400000) === 1) run++;
      else run = 1;
      longest = Math.max(longest, run);
      prevDate = d;
    } else {
      run = 0;
      prevDate = null;
    }
  });
  return longest;
}

export function totalSuccessDays(days, predicate) {
  return Object.values(days).filter((d) => predicate(d)).length;
}

// Per-date running streak value (for the Excel "Streaks" sheet / calendar) —
// the length of the consecutive run ending exactly at each date in `sortedKeys`.
export function streakSeriesForDates(days, sortedKeys, predicate) {
  const series = {};
  let run = 0;
  let prevDate = null;
  sortedKeys.forEach((k) => {
    const day = days[k];
    const ok = day && predicate(day);
    const d = new Date(k);
    if (ok) {
      if (prevDate && Math.round((d - prevDate) / 86400000) === 1) run++;
      else run = 1;
      series[k] = run;
      prevDate = d;
    } else {
      run = 0;
      series[k] = 0;
      prevDate = null;
    }
  });
  return series;
}

export function categoryHoursByName(days, taskName) {
  let sec = 0;
  Object.values(days).forEach((day) => {
    Object.values(day.tasks || {}).forEach((t) => {
      if (t.name === taskName) sec += t.timeSpentSec || 0;
    });
  });
  return sec / 3600;
}

export function categoryHoursByNameForKeys(days, taskName, keys) {
  let sec = 0;
  keys.forEach((k) => {
    const day = days[k];
    if (!day) return;
    Object.values(day.tasks || {}).forEach((t) => {
      if (t.name === taskName) sec += t.timeSpentSec || 0;
    });
  });
  return sec / 3600;
}

export function focusSecondsForKey(days, key) {
  const day = days[key];
  if (!day) return 0;
  return Object.values(day.tasks || {}).reduce((s, t) => s + (t.timeSpentSec || 0), 0);
}

export function allFivePrayers(day) {
  return Boolean(day && PRAYERS.every((p) => day.prayers?.[p]?.completed));
}

export function isPerfectDay(day) {
  const s = dayStats(day);
  return s.totalUnits > 0 && s.completedUnits === s.totalUnits;
}

export function isProductiveDay(day) {
  return dayStats(day).pct >= 50;
}

// Category streaks are matched by task NAME (not id), so a category like
// "Python Study" keeps its streak history intact even if the task is later
// edited, deleted, and re-added with a new id — the historical record is
// what's authoritative, not today's task list.
export function taskCompletedByName(name) {
  return (day) => Object.values(day.tasks || {}).some((t) => t.name === name && t.status === "completed");
}

export function computeStreaks(days, tasks) {
  const overall = {
    current: currentStreak(days, isProductiveDay),
    longest: longestStreak(days, isProductiveDay),
    totalDays: totalSuccessDays(days, isProductiveDay),
  };
  const prayer = {
    current: currentStreak(days, allFivePrayers),
    longest: longestStreak(days, allFivePrayers),
    totalDays: totalSuccessDays(days, allFivePrayers),
  };
  const byCategory = {};
  const seenNames = new Set();
  tasks.forEach((t) => {
    if (seenNames.has(t.name)) return;
    seenNames.add(t.name);
    const predicate = taskCompletedByName(t.name);
    byCategory[t.name] = {
      name: t.name,
      current: currentStreak(days, predicate),
      longest: longestStreak(days, predicate),
      totalDays: totalSuccessDays(days, predicate),
    };
  });
  return { overall, prayer, byCategory };
}

// ---------------------------------------------------------------------------
// Achievements — stored as [{ id, unlockedAt }], never bare strings, so the
// History/Excel "Achievements" view can show exactly when each was earned.
// Previously-unlocked dates are always preserved.
// ---------------------------------------------------------------------------

export function checkAchievements(days, tasks, unlockedList) {
  const byId = new Map((unlockedList || []).map((u) => [u.id, u]));
  const nowIso = new Date().toISOString();
  const add = (id) => {
    if (!byId.has(id)) byId.set(id, { id, unlockedAt: nowIso });
  };

  const dayList = Object.values(days);

  if (dayList.some((d) => dayStats(d).completedUnits > 0)) add("first-day");

  const overallLongest = longestStreak(days, isProductiveDay);
  if (overallLongest >= 7) add("streak-7");
  if (overallLongest >= 30) add("streak-30");

  const hourGoals = [
    ["hours-python-100", "Python Study"],
    ["hours-trading-100", "Trading"],
    ["hours-ai-course-100", "AI Course"],
    ["hours-ai-app-100", "AI App Development"],
  ];
  hourGoals.forEach(([id, name]) => {
    if (categoryHoursByName(days, name) >= 100) add(id);
  });

  if (dayList.some(allFivePrayers)) add("prayers-perfect-day");
  if (longestStreak(days, allFivePrayers) >= 30) add("prayers-30-perfect");
  if (dayList.some(isPerfectDay)) add("perfect-day");

  return Array.from(byId.values());
}

export function achievementDefs() {
  return ACHIEVEMENTS;
}
