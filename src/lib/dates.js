export const pad = (n) => String(n).padStart(2, "0");

export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function keyToDate(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

export function lastNDateKeys(n, from = new Date()) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(dateKey(addDays(from, -i)));
  return out;
}

export function startOfWeek(date = new Date()) {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function fmtHMS(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

export function fmtDuration(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

export function fmtClock(date = new Date()) {
  let h = date.getHours();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${pad(h)}:${pad(date.getMinutes())}:${pad(date.getSeconds())} ${ampm}`;
}

export function fmtFullDate(date = new Date()) {
  return date.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

export function niceDateLabel(key) {
  return keyToDate(key).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function monthKey(key) {
  return key.slice(0, 7);
}

// ---------------------------------------------------------------------------
// Named date-range presets — the single source of truth shared by the
// History page filters and the Excel export picker, so "Last 7 Days" always
// means the same thing everywhere in the app.
// ---------------------------------------------------------------------------

export const RANGE_PRESETS = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "last7", label: "Last 7 Days" },
  { id: "last14", label: "Last 14 Days" },
  { id: "last30", label: "Last 30 Days" },
  { id: "thisMonth", label: "This Month" },
  { id: "lastMonth", label: "Last Month" },
  { id: "last3Months", label: "Last 3 Months" },
  { id: "last6Months", label: "Last 6 Months" },
  { id: "thisYear", label: "This Year" },
  { id: "all", label: "All Data" },
  { id: "custom", label: "Custom Range" },
];

export function resolveRange(presetId, now = new Date(), custom = {}) {
  const today = dateKey(now);
  switch (presetId) {
    case "today":
      return { startKey: today, endKey: today, label: "Today" };
    case "yesterday": {
      const y = dateKey(addDays(now, -1));
      return { startKey: y, endKey: y, label: "Yesterday" };
    }
    case "last7":
      return { startKey: dateKey(addDays(now, -6)), endKey: today, label: "Last 7 Days" };
    case "last14":
      return { startKey: dateKey(addDays(now, -13)), endKey: today, label: "Last 14 Days" };
    case "last30":
      return { startKey: dateKey(addDays(now, -29)), endKey: today, label: "Last 30 Days" };
    case "thisMonth": {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      return { startKey: dateKey(start), endKey: today, label: "This Month" };
    }
    case "lastMonth": {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      return { startKey: dateKey(start), endKey: dateKey(end), label: "Last Month" };
    }
    case "last3Months":
      return { startKey: dateKey(addDays(now, -89)), endKey: today, label: "Last 3 Months" };
    case "last6Months":
      return { startKey: dateKey(addDays(now, -181)), endKey: today, label: "Last 6 Months" };
    case "thisYear": {
      const start = new Date(now.getFullYear(), 0, 1);
      return { startKey: dateKey(start), endKey: today, label: "This Year" };
    }
    case "all":
      return { startKey: null, endKey: null, label: "All Data" };
    case "custom":
      return { startKey: custom.startKey || today, endKey: custom.endKey || today, label: "Custom Range" };
    default:
      return { startKey: today, endKey: today, label: "Today" };
  }
}
