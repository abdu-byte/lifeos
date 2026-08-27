import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from "react";
import * as storage from "../lib/storage";
import { DEFAULT_TASKS, DEFAULT_SETTINGS } from "../lib/defaults";
import { dateKey } from "../lib/dates";
import { emptyDay, allProgress, productivityScoreForDay, computeStreaks, checkAchievements } from "../lib/calc";
import { fireNotification, playChime } from "../lib/notify";
import { useAuth } from "./AuthContext";

const LifeOSCtx = createContext(null);

const DEFAULT_CONFIG = { tasks: DEFAULT_TASKS, settings: DEFAULT_SETTINGS, timer: null, achievements: [] };

// Mounted only once a uid is known, and remounted (via `key={user.uid}` in
// App.jsx) whenever the signed-in user changes, so no data can ever leak
// between accounts sharing the same browser.
export function LifeOSProvider({ children }) {
  const { user } = useAuth();
  const uid = user.uid;

  // "config" = the small current-state doc (tasks list, settings, active
  // timer, unlocked achievements). "days" = the live map built from ONE
  // Firestore document per calendar day — see lib/storage.js for why that
  // split is what actually fixes historical data being lost.
  const [config, setConfigState] = useState(() => storage.readConfigCache(uid, DEFAULT_CONFIG));
  const [days, setDaysState] = useState(() => storage.readDaysCache(uid));
  const [synced, setSynced] = useState(false);
  const [now, setNow] = useState(new Date());
  const [celebration, setCelebration] = useState(null);
  const [toast, setToast] = useState(null);
  const [syncStatus, setSyncStatus] = useState(typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "synced");
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const pendingWrites = useRef(0);
  const configSyncedRef = useRef(false);
  const daysSyncedRef = useRef(false);

  const tasks = config.tasks || DEFAULT_TASKS;
  const settings = config.settings || DEFAULT_SETTINGS;
  const timer = config.timer || null;
  const unlocked = config.achievements || [];

  const todayKey = dateKey(now);

  // ---- online/offline status ----
  useEffect(() => {
    const goOnline = () => setSyncStatus(pendingWrites.current > 0 ? "saving" : "synced");
    const goOffline = () => setSyncStatus("offline");
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  const trackedWrite = useCallback((run) => {
    pendingWrites.current++;
    if (navigator.onLine !== false) setSyncStatus("saving");
    run()
      .then(() => setLastSavedAt(new Date()))
      .catch((e) => console.error("LifeOS: write failed (will retry — Firestore queues offline writes automatically)", e))
      .finally(() => {
        pendingWrites.current = Math.max(0, pendingWrites.current - 1);
        if (pendingWrites.current === 0) setSyncStatus(navigator.onLine === false ? "offline" : "synced");
      });
  }, []);

  // ---- subscriptions: config doc + the whole dailyRecords collection ----
  useEffect(() => {
    configSyncedRef.current = false;
    daysSyncedRef.current = false;
    setSynced(false);

    const unsubConfig = storage.subscribeConfig(uid, (value) => {
      setConfigState(value ? { ...DEFAULT_CONFIG, ...value } : DEFAULT_CONFIG);
      configSyncedRef.current = true;
      if (daysSyncedRef.current) setSynced(true);
    });
    const unsubDays = storage.subscribeDailyRecords(uid, (map) => {
      setDaysState(map);
      daysSyncedRef.current = true;
      if (configSyncedRef.current) setSynced(true);
    });
    return () => {
      unsubConfig();
      unsubDays();
    };
  }, [uid]);

  // ---- config write-through (tasks / settings / timer / achievements) ----
  const updateConfig = useCallback(
    (patch) => {
      setConfigState((prev) => ({ ...prev, ...patch }));
      trackedWrite(() => storage.writeConfig(uid, patch));
    },
    [uid, trackedWrite]
  );

  const setTasks = useCallback((updater) => updateConfig({ tasks: typeof updater === "function" ? updater(tasks) : updater }), [tasks, updateConfig]);
  const setSettings = useCallback((updater) => updateConfig({ settings: typeof updater === "function" ? updater(settings) : updater }), [settings, updateConfig]);
  const setTimer = useCallback((updater) => updateConfig({ timer: typeof updater === "function" ? updater(timer) : updater }), [timer, updateConfig]);
  const setUnlocked = useCallback((next) => updateConfig({ achievements: next }), [updateConfig]);

  // ---- the ONE write path for daily records: always scoped to a single date ----
  const updateDay = useCallback(
    (date, updaterOrRecord) => {
      setDaysState((prev) => {
        const current = prev[date] || emptyDay(date, tasks);
        const draft = typeof updaterOrRecord === "function" ? updaterOrRecord(current) : updaterOrRecord;
        const nowIso = new Date().toISOString();
        const next = { ...draft, date, createdAt: current.createdAt || draft.createdAt || nowIso, updatedAt: nowIso };
        trackedWrite(() => storage.writeDailyRecord(uid, date, next));
        return { ...prev, [date]: next };
      });
    },
    [uid, tasks, trackedWrite]
  );

  // Creates today's record ONLY if it doesn't already exist — and only once
  // the initial sync has completed, so we never risk creating a "fresh"
  // record locally before we've actually confirmed whether one already
  // exists remotely (this is the specific race that used to wipe history).
  const ensureDayExists = useCallback(
    (date) => {
      if (!synced) return;
      setDaysState((prev) => {
        if (prev[date]) return prev;
        const fresh = emptyDay(date, tasks);
        trackedWrite(() => storage.writeDailyRecord(uid, date, fresh));
        return { ...prev, [date]: fresh };
      });
    },
    [synced, uid, tasks, trackedWrite]
  );

  useEffect(() => {
    ensureDayExists(todayKey);
  }, [todayKey, synced, ensureDayExists]);

  // If tasks are added while today's record already exists, make sure today
  // picks up the new task too — this NEVER touches any other date.
  useEffect(() => {
    if (!synced) return;
    updateDay(todayKey, (day) => {
      let changed = false;
      const nextTasks = { ...day.tasks };
      tasks.forEach((t) => {
        if (!nextTasks[t.id]) {
          nextTasks[t.id] = { name: t.name, category: t.category || t.name, durationMin: t.durationMin, status: "pending", timeSpentSec: 0, completedAt: null, startedAt: null, notes: "", timerSessions: [] };
          changed = true;
        }
      });
      return changed ? { ...day, tasks: nextTasks } : day;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, synced]);

  // global tick every second — drives clock + timer countdown + completion detection
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const timerRemaining = useMemo(() => {
    if (!timer) return 0;
    if (timer.status === "running") return Math.max(0, Math.round((timer.endTimestamp - now.getTime()) / 1000));
    return timer.remainingSec;
  }, [timer, now]);

  const notify = useCallback(
    (title, body, chime = "complete") => {
      setToast({ title, body, id: Date.now() });
      if (settings.notificationsEnabled) fireNotification(title, body);
      if (settings.soundEnabled) playChime(chime);
    },
    [settings]
  );

  // ---- task record mutation on a specific date ----
  const patchTaskOnDate = useCallback(
    (date, taskId, patch) => {
      updateDay(date, (day) => {
        const existing = day.tasks[taskId] || { name: "", category: "", durationMin: 0, status: "pending", timeSpentSec: 0, completedAt: null, startedAt: null, notes: "", timerSessions: [] };
        return { ...day, tasks: { ...day.tasks, [taskId]: { ...existing, ...patch } } };
      });
    },
    [updateDay]
  );

  // ---- timer actions — a running timer always stays attributed to the
  // calendar day it STARTED on (timer.date), even if it's still running
  // after midnight. This is what makes cross-midnight sessions safe. ----
  const startTask = useCallback(
    (taskId) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;
      ensureDayExists(todayKey);
      const totalSec = task.durationMin * 60;
      const startedAtIso = new Date().toISOString();
      setTimer({ taskId, date: todayKey, status: "running", endTimestamp: Date.now() + totalSec * 1000, remainingSec: totalSec, totalSec, startedAtIso });
      patchTaskOnDate(todayKey, taskId, { status: "in-progress", startedAt: startedAtIso });
    },
    [tasks, todayKey, ensureDayExists, setTimer, patchTaskOnDate]
  );

  const pauseTimer = useCallback(() => {
    setTimer((prev) => {
      if (!prev || prev.status !== "running") return prev;
      const remainingSec = Math.max(0, Math.round((prev.endTimestamp - Date.now()) / 1000));
      return { ...prev, status: "paused", remainingSec };
    });
  }, [setTimer]);

  const resumeTimer = useCallback(() => {
    setTimer((prev) => {
      if (!prev || prev.status !== "paused") return prev;
      return { ...prev, status: "running", endTimestamp: Date.now() + prev.remainingSec * 1000 };
    });
  }, [setTimer]);

  const restartTimer = useCallback(() => {
    setTimer((prev) => (prev ? { ...prev, status: "paused", remainingSec: prev.totalSec } : prev));
  }, [setTimer]);

  const clearTimer = useCallback(() => setTimer(null), [setTimer]);

  const appendTimerSession = useCallback(
    (date, taskId, startedAtIso, endedAtIso, durationSec) => {
      updateDay(date, (day) => {
        const existing = day.tasks[taskId];
        if (!existing) return day;
        const session = { start: startedAtIso, end: endedAtIso, durationSec };
        return { ...day, tasks: { ...day.tasks, [taskId]: { ...existing, timerSessions: [...(existing.timerSessions || []), session] } } };
      });
    },
    [updateDay]
  );

  const skipTask = useCallback(
    (taskId) => {
      const isActiveTimer = timer && timer.taskId === taskId;
      const date = isActiveTimer ? timer.date : todayKey;
      const id = taskId || timer?.taskId;
      if (!id) return;
      patchTaskOnDate(date, id, { status: "skipped" });
      if (isActiveTimer) clearTimer();
      notify("Task skipped", "You can restart it any time from Routine.", "skip");
    },
    [timer, todayKey, patchTaskOnDate, clearTimer, notify]
  );

  const completeTask = useCallback(
    (taskId, opts = {}) => {
      const id = taskId || timer?.taskId;
      if (!id) return;
      const isActiveTimer = timer && timer.taskId === id;
      const date = isActiveTimer ? timer.date : todayKey;
      const task = tasks.find((t) => t.id === id);
      const totalSec = isActiveTimer ? timer.totalSec : task ? task.durationMin * 60 : 0;
      const spent = isActiveTimer ? totalSec - (opts.auto ? 0 : timerRemaining) : totalSec;
      const nowIso = new Date().toISOString();
      patchTaskOnDate(date, id, { status: "completed", completedAt: nowIso, timeSpentSec: spent });
      if (isActiveTimer && timer.startedAtIso) appendTimerSession(date, id, timer.startedAtIso, nowIso, spent);
      if (isActiveTimer) clearTimer();
      if (opts.auto) {
        setCelebration({ taskName: task?.name || "Task" });
        notify("Time is over! Great job.", `You completed "${task?.name}". Now start your next task.`, "complete");
      } else {
        notify("Task completed", `${task?.name || "Task"} marked complete.`, "complete");
      }
    },
    [timer, todayKey, tasks, timerRemaining, patchTaskOnDate, appendTimerSession, clearTimer, notify]
  );

  // watch for timer completion (checked every tick via timerRemaining)
  useEffect(() => {
    if (timer && timer.status === "running" && timerRemaining <= 0) {
      completeTask(timer.taskId, { auto: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerRemaining]);

  const finishTaskNow = useCallback(() => {
    if (!timer) return;
    completeTask(timer.taskId, { auto: false });
  }, [timer, completeTask]);

  // ---- task CRUD (affects the current/live tasks list only — historical
  // days keep whatever durationMin/name they already snapshotted) ----
  const addTask = useCallback(
    (task) => {
      setTasks((prev) => [...prev, { id: `t-${Date.now()}`, priority: "medium", notes: "", order: prev.length, category: task.name, ...task }]);
    },
    [setTasks]
  );
  const updateTask = useCallback((id, patch) => setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t))), [setTasks]);
  const deleteTask = useCallback(
    (id) => {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      if (timer?.taskId === id) clearTimer();
    },
    [setTasks, timer, clearTimer]
  );
  const reorderTasks = useCallback(
    (orderedIds) => {
      setTasks((prev) => {
        const map = Object.fromEntries(prev.map((t) => [t.id, t]));
        return orderedIds.map((id, i) => ({ ...map[id], order: i }));
      });
    },
    [setTasks]
  );

  // ---- prayers (today) ----
  const togglePrayer = useCallback(
    (name) => {
      updateDay(todayKey, (day) => {
        const cur = day.prayers[name] || { completed: false, missed: false, time: null };
        const completed = !cur.completed;
        return { ...day, prayers: { ...day.prayers, [name]: { completed, missed: false, time: completed ? new Date().toISOString() : null } } };
      });
    },
    [todayKey, updateDay]
  );
  const setPrayerMissed = useCallback(
    (name, missed) => {
      updateDay(todayKey, (day) => ({ ...day, prayers: { ...day.prayers, [name]: { completed: false, missed, time: null } } }));
    },
    [todayKey, updateDay]
  );

  // ---- notes (any date — used by History) ----
  const setDayNotes = useCallback((date, notes) => updateDay(date, (day) => ({ ...day, notes })), [updateDay]);

  // ---- destructive data management (History / Settings) ----
  const deleteDayRecord = useCallback(
    (date) => {
      setDaysState((prev) => {
        const next = { ...prev };
        delete next[date];
        return next;
      });
      trackedWrite(() => storage.deleteDailyRecord(uid, date));
    },
    [uid, trackedWrite]
  );
  const deleteDateRange = useCallback(
    async (startKey, endKey) => {
      const count = await storage.deleteDailyRecordsInRange(uid, startKey, endKey);
      setDaysState((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((k) => {
          if ((!startKey || k >= startKey) && (!endKey || k <= endKey)) delete next[k];
        });
        return next;
      });
      return count;
    },
    [uid]
  );
  const resetAllData = useCallback(async () => {
    await storage.resetAllData(uid);
    window.location.reload();
  }, [uid]);

  // ---- achievements recompute (dated, preserves original unlock dates) ----
  useEffect(() => {
    if (!synced) return;
    const next = checkAchievements(days, tasks, unlocked);
    const changed = next.length !== unlocked.length || next.some((n) => !unlocked.find((u) => u.id === n.id));
    if (changed) setUnlocked(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, synced]);

  // ---- derived metrics — all computed purely from the stored daily records ----
  const progress = useMemo(() => allProgress(days, now), [days, now]);
  const todayRecord = days[todayKey] || emptyDay(todayKey, tasks);
  const score = useMemo(() => productivityScoreForDay(todayRecord), [todayRecord]);
  const streaks = useMemo(() => computeStreaks(days, tasks), [days, tasks]);

  const orderedTasks = useMemo(() => [...tasks].sort((a, b) => a.order - b.order), [tasks]);

  const currentTask = useMemo(() => {
    if (timer && (timer.status === "running" || timer.status === "paused")) return tasks.find((t) => t.id === timer.taskId) || null;
    return null;
  }, [timer, tasks]);

  const nextTask = useMemo(() => {
    const pendingOrdered = orderedTasks.filter((t) => {
      const rec = todayRecord.tasks[t.id];
      return !rec || rec.status === "pending";
    });
    return pendingOrdered.find((t) => t.id !== currentTask?.id) || null;
  }, [orderedTasks, todayRecord, currentTask]);

  const completedToday = Object.values(todayRecord.tasks).filter((t) => t.status === "completed").length;
  const remainingToday = tasks.length - completedToday;
  const focusSecToday = Object.values(todayRecord.tasks).reduce((s, t) => s + (t.timeSpentSec || 0), 0);

  const lifetimeStats = useMemo(() => {
    const dayList = Object.values(days);
    const totalFocusSec = dayList.reduce((s, d) => s + Object.values(d.tasks || {}).reduce((s2, t) => s2 + (t.timeSpentSec || 0), 0), 0);
    const totalCompleted = dayList.reduce((s, d) => s + Object.values(d.tasks || {}).filter((t) => t.status === "completed").length, 0);
    return { totalFocusSec, totalCompleted, daysTracked: dayList.length };
  }, [days]);

  const value = {
    synced,
    syncStatus,
    lastSavedAt,
    tasks: orderedTasks,
    rawTasks: tasks,
    settings,
    days,
    timer,
    timerRemaining,
    now,
    todayKey,
    todayRecord,
    unlocked,
    celebration,
    toast,
    progress,
    score,
    streaks,
    currentTask,
    nextTask,
    completedToday,
    remainingToday,
    focusSecToday,
    lifetimeStats,
    setSettings,
    addTask,
    updateTask,
    deleteTask,
    reorderTasks,
    startTask,
    pauseTimer,
    resumeTimer,
    restartTimer,
    skipTask,
    completeTask: finishTaskNow,
    clearCelebration: () => setCelebration(null),
    clearToast: () => setToast(null),
    togglePrayer,
    setPrayerMissed,
    setDayNotes,
    deleteDayRecord,
    deleteDateRange,
    resetAllData,
    exportRawBackup: () => storage.exportAllRaw(uid),
    importRawBackup: async (data) => {
      await storage.importAllRaw(uid, data);
      window.location.reload();
    },
  };

  return <LifeOSCtx.Provider value={value}>{children}</LifeOSCtx.Provider>;
}

export function useLifeOS() {
  const ctx = useContext(LifeOSCtx);
  if (!ctx) throw new Error("useLifeOS must be used within LifeOSProvider");
  return ctx;
}
