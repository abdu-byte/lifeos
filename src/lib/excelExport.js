// Builds a real, multi-sheet .xlsx workbook from the permanent daily
// records — this is the ONLY user-facing export format (see Settings).
// A hidden/internal JSON backup still exists for technical recovery, but
// it is never the primary "Export" button.

import * as XLSX from "xlsx";
import { PRAYERS, ACHIEVEMENTS } from "./defaults";
import { fmtHMS } from "./dates";
import { dayStats, productivityScoreForDay, categoryHoursByNameForKeys, streakSeriesForDates, isProductiveDay, allFivePrayers, taskCompletedByName } from "./calc";

const CATEGORY_HOUR_COLUMNS = [
  ["Python Hours", "Python Study"],
  ["Trading Hours", "Trading"],
  ["AI Course Hours", "AI Course"],
  ["AI App Development Hours", "AI App Development"],
];

const STREAK_CATEGORY_COLUMNS = [
  ["Python Streak", "Python Study"],
  ["Trading Streak", "Trading"],
  ["AI Course Streak", "AI Course"],
  ["AI App Development Streak", "AI App Development"],
];

function sheetFromRows(rows) {
  return rows.length ? XLSX.utils.json_to_sheet(rows) : null;
}

function addSheetIfUseful(wb, name, rows) {
  const ws = sheetFromRows(rows);
  if (ws) XLSX.utils.book_append_sheet(wb, ws, name);
}

function fmtClockShort(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function buildWorkbook(days, sortedKeys, unlockedAchievements) {
  const wb = XLSX.utils.book_new();

  const overallSeries = streakSeriesForDates(days, sortedKeys, isProductiveDay);
  const prayerSeries = streakSeriesForDates(days, sortedKeys, allFivePrayers);
  const categorySeries = Object.fromEntries(STREAK_CATEGORY_COLUMNS.map(([, name]) => [name, streakSeriesForDates(days, sortedKeys, taskCompletedByName(name))]));

  // Sheet 1 — Daily Summary
  const summaryRows = sortedKeys.map((k) => {
    const day = days[k];
    const stats = dayStats(day);
    const row = {
      Date: k,
      "Daily Progress %": Math.round(stats.pct),
      "Productivity Score": productivityScoreForDay(day),
      "Focus Time": fmtHMS(stats.focusSec),
      "Completed Tasks": stats.completedTasks,
      "Missed Tasks": stats.missedTasks,
      "Skipped Tasks": stats.skippedTasks,
      "Prayer Completion %": Math.round((stats.completedPrayers / PRAYERS.length) * 100),
    };
    CATEGORY_HOUR_COLUMNS.forEach(([label, name]) => {
      row[label] = Math.round(categoryHoursByNameForKeys(days, name, [k]) * 100) / 100;
    });
    row["Overall Streak"] = overallSeries[k] || 0;
    return row;
  });
  addSheetIfUseful(wb, "Daily Summary", summaryRows);

  // Sheet 2 — Tasks
  const taskRows = [];
  sortedKeys.forEach((k) => {
    const day = days[k];
    Object.values(day.tasks || {}).forEach((t) => {
      taskRows.push({
        Date: k,
        Task: t.name,
        Category: t.category || t.name,
        "Planned Duration": `${t.durationMin} min`,
        "Actual Duration": fmtHMS(t.timeSpentSec || 0),
        Status: t.status,
        "Start Time": fmtClockShort(t.startedAt),
        "End Time": fmtClockShort(t.completedAt),
        Notes: t.notes || "",
      });
    });
  });
  addSheetIfUseful(wb, "Tasks", taskRows);

  // Sheet 3 — Prayers
  const prayerRows = [];
  sortedKeys.forEach((k) => {
    const day = days[k];
    PRAYERS.forEach((p) => {
      const rec = day.prayers?.[p];
      prayerRows.push({
        Date: k,
        Prayer: p,
        Status: rec?.completed ? "Completed" : rec?.missed ? "Missed" : "Not marked",
        "Completion Time": fmtClockShort(rec?.time),
      });
    });
  });
  addSheetIfUseful(wb, "Prayers", prayerRows);

  // Sheet 4 — Productivity
  const productivityRows = sortedKeys.map((k) => {
    const day = days[k];
    const stats = dayStats(day);
    return {
      Date: k,
      "Productivity Score": productivityScoreForDay(day),
      "Daily Progress %": Math.round(stats.pct),
      "Focus Time": fmtHMS(stats.focusSec),
      "Completed Tasks": stats.completedTasks,
      "Total Tasks": stats.totalTasks,
      "Prayer Completion %": Math.round((stats.completedPrayers / PRAYERS.length) * 100),
    };
  });
  addSheetIfUseful(wb, "Productivity", productivityRows);

  // Sheet 5 — Streaks
  const streakRows = sortedKeys.map((k) => {
    const row = { Date: k, "Overall Streak": overallSeries[k] || 0 };
    STREAK_CATEGORY_COLUMNS.forEach(([label, name]) => (row[label] = categorySeries[name][k] || 0));
    row["Prayer Streak"] = prayerSeries[k] || 0;
    return row;
  });
  addSheetIfUseful(wb, "Streaks", streakRows);

  // Sheet 6 — Achievements (only those unlocked within this range)
  const start = sortedKeys[0];
  const end = sortedKeys[sortedKeys.length - 1];
  const unlockedInRange = (unlockedAchievements || []).filter((u) => {
    const d = u.unlockedAt?.slice(0, 10);
    return d && (!start || d >= start) && (!end || d <= end);
  });
  const achievementRows = unlockedInRange
    .map((u) => {
      const def = ACHIEVEMENTS.find((a) => a.id === u.id);
      if (!def) return null;
      return { Date: u.unlockedAt.slice(0, 10), Achievement: def.label, Category: def.category, Description: def.desc };
    })
    .filter(Boolean)
    .sort((a, b) => (a.Date < b.Date ? -1 : 1));
  addSheetIfUseful(wb, "Achievements", achievementRows);

  return wb;
}

export function filenameForRange(startKey, endKey, presetLabel) {
  if (presetLabel === "All Data") return "LifeOS_All_Data.xlsx";
  if (startKey === endKey) return `LifeOS_${startKey}.xlsx`;
  return `LifeOS_${startKey}_to_${endKey}.xlsx`;
}

// days: full map of { [date]: dayRecord }. unlockedAchievements: [{id, unlockedAt}].
// startKey/endKey: inclusive date bounds, or null/null for "all data".
export function exportToExcel(days, unlockedAchievements, startKey, endKey, presetLabel) {
  const sortedKeys = Object.keys(days)
    .filter((k) => (!startKey || k >= startKey) && (!endKey || k <= endKey))
    .sort();

  if (sortedKeys.length === 0) {
    throw new Error("No data found in the selected range.");
  }

  const wb = buildWorkbook(days, sortedKeys, unlockedAchievements);
  const filename = filenameForRange(sortedKeys[0], sortedKeys[sortedKeys.length - 1], presetLabel);
  XLSX.writeFile(wb, filename);
  return { filename, dayCount: sortedKeys.length };
}
