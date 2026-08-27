import React from "react";
import { useLifeOS } from "../store/LifeOSContext";
import Ring from "./Ring";
import { fmtHMS, fmtDuration } from "../lib/dates";
import { IconPlay, IconPause, IconRestart, IconSkip, IconCheck, IconEdit, IconTrash, IconCheckCircle } from "./Icons";

const PRIORITY_COLOR = { high: "text-rose bg-rose/10 border-rose/20", medium: "text-amber bg-amber/10 border-amber/20", low: "text-mint bg-mint/10 border-mint/20" };

export default function TaskCard({ task, index, total, onEdit, onMove }) {
  const { todayRecord, timer, timerRemaining, startTask, pauseTimer, resumeTimer, restartTimer, skipTask, completeTask, deleteTask } = useLifeOS();
  const rec = todayRecord.tasks[task.id] || { status: "pending", timeSpentSec: 0 };
  const isActive = timer?.taskId === task.id;
  const totalSec = task.durationMin * 60;
  const remaining = isActive ? timerRemaining : totalSec;
  const pct = isActive ? ((totalSec - remaining) / totalSec) * 100 : rec.status === "completed" ? 100 : 0;

  const statusBadge =
    rec.status === "completed" ? (
      <span className="flex items-center gap-1 text-mint text-xs font-medium">
        <IconCheckCircle className="w-4 h-4" /> Completed
      </span>
    ) : rec.status === "skipped" ? (
      <span className="text-ink-faint text-xs font-medium">Skipped</span>
    ) : isActive && timer.status === "paused" ? (
      <span className="text-amber text-xs font-medium">Paused</span>
    ) : isActive ? (
      <span className="text-cyan text-xs font-medium">Running</span>
    ) : (
      <span className="text-ink-faint text-xs font-medium">Pending</span>
    );

  return (
    <div className={`glass rounded-2xl p-5 transition-all ${isActive ? "shadow-glow border-violet/30" : ""}`}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        <Ring size={76} stroke={6} pct={pct} gradFrom={rec.status === "completed" ? "#34D399" : "#7C5CFC"} gradTo={rec.status === "completed" ? "#22D3EE" : "#22D3EE"}>
          <span className="font-mono text-[11px] text-ink tabular-nums">{isActive ? fmtHMS(remaining) : rec.status === "completed" ? "Done" : fmtDuration(task.durationMin)}</span>
        </Ring>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-display font-semibold text-ink">{task.name}</h4>
            <span className={`text-[10px] px-2 py-0.5 rounded-full border capitalize ${PRIORITY_COLOR[task.priority] || PRIORITY_COLOR.medium}`}>{task.priority}</span>
          </div>
          <div className="flex items-center gap-3 mt-1">
            {statusBadge}
            <span className="text-ink-faint text-xs">Planned {fmtDuration(task.durationMin)}</span>
          </div>
          {task.notes && <p className="text-xs text-ink-faint mt-1.5 italic">{task.notes}</p>}
          <div className="w-full h-1.5 rounded-full bg-white/[0.06] mt-3 overflow-hidden">
            <div className="h-full bg-brand-gradient transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
          {rec.status !== "completed" && rec.status !== "skipped" && !isActive && (
            <button onClick={() => startTask(task.id)} className="flex items-center gap-1.5 bg-brand-gradient text-white text-xs font-medium px-3.5 py-2 rounded-xl focus-ring hover:opacity-90">
              <IconPlay className="w-3.5 h-3.5" /> Start
            </button>
          )}
          {isActive && timer.status === "running" && (
            <button onClick={pauseTimer} className="flex items-center gap-1.5 bg-white/[0.06] text-ink text-xs font-medium px-3 py-2 rounded-xl border border-white/[0.08] focus-ring hover:bg-white/[0.1]">
              <IconPause className="w-3.5 h-3.5" /> Pause
            </button>
          )}
          {isActive && timer.status === "paused" && (
            <button onClick={resumeTimer} className="flex items-center gap-1.5 bg-brand-gradient text-white text-xs font-medium px-3 py-2 rounded-xl focus-ring hover:opacity-90">
              <IconPlay className="w-3.5 h-3.5" /> Resume
            </button>
          )}
          {isActive && (
            <>
              <button onClick={restartTimer} title="Restart" className="p-2 rounded-xl bg-white/[0.06] border border-white/[0.08] text-ink-muted hover:text-ink focus-ring">
                <IconRestart className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => skipTask(task.id)} title="Skip" className="p-2 rounded-xl bg-white/[0.06] border border-white/[0.08] text-ink-muted hover:text-ink focus-ring">
                <IconSkip className="w-3.5 h-3.5" />
              </button>
              <button onClick={completeTask} title="Finish now" className="p-2 rounded-xl bg-mint/10 border border-mint/20 text-mint focus-ring">
                <IconCheck className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <div className="flex items-center gap-1 ml-1">
            <button onClick={() => onMove(index, -1)} disabled={index === 0} className="p-2 rounded-xl text-ink-faint hover:text-ink disabled:opacity-20 focus-ring">
              ↑
            </button>
            <button onClick={() => onMove(index, 1)} disabled={index === total - 1} className="p-2 rounded-xl text-ink-faint hover:text-ink disabled:opacity-20 focus-ring">
              ↓
            </button>
            <button onClick={() => onEdit(task)} className="p-2 rounded-xl text-ink-faint hover:text-ink focus-ring">
              <IconEdit className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => deleteTask(task.id)} className="p-2 rounded-xl text-ink-faint hover:text-rose focus-ring">
              <IconTrash className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
