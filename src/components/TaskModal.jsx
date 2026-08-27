import React, { useState, useEffect } from "react";
import { IconClose } from "./Icons";

export default function TaskModal({ open, onClose, onSave, initial }) {
  const [name, setName] = useState("");
  const [hours, setHours] = useState(1);
  const [minutes, setMinutes] = useState(0);
  const [priority, setPriority] = useState("medium");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (open) {
      setName(initial?.name || "");
      setHours(initial ? Math.floor(initial.durationMin / 60) : 1);
      setMinutes(initial ? initial.durationMin % 60 : 0);
      setPriority(initial?.priority || "medium");
      setNotes(initial?.notes || "");
    }
  }, [open, initial]);

  if (!open) return null;

  const submit = (e) => {
    e.preventDefault();
    const durationMin = Math.max(1, Number(hours || 0) * 60 + Number(minutes || 0));
    if (!name.trim()) return;
    onSave({ name: name.trim(), durationMin, priority, notes });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={onClose}>
      <form onSubmit={submit} className="glass rounded-2xl p-6 w-full max-w-md shadow-glass" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-display text-lg font-semibold text-ink">{initial ? "Edit Task" : "Add Task"}</h3>
          <button type="button" onClick={onClose} className="text-ink-faint hover:text-ink focus-ring rounded">
            <IconClose className="w-5 h-5" />
          </button>
        </div>

        <label className="block text-xs text-ink-faint mb-1.5">Task name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Deep Work Session"
          className="w-full mb-4 px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-ink text-sm focus-ring outline-none placeholder:text-ink-faint"
          autoFocus
        />

        <label className="block text-xs text-ink-faint mb-1.5">Duration</label>
        <div className="flex gap-3 mb-4">
          <div className="flex-1">
            <input
              type="number"
              min={0}
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-ink text-sm focus-ring outline-none"
            />
            <p className="text-[10px] text-ink-faint mt-1">hours</p>
          </div>
          <div className="flex-1">
            <input
              type="number"
              min={0}
              max={59}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-ink text-sm focus-ring outline-none"
            />
            <p className="text-[10px] text-ink-faint mt-1">minutes</p>
          </div>
        </div>

        <label className="block text-xs text-ink-faint mb-1.5">Priority</label>
        <div className="flex gap-2 mb-4">
          {["low", "medium", "high"].map((p) => (
            <button
              type="button"
              key={p}
              onClick={() => setPriority(p)}
              className={`flex-1 py-2 rounded-xl text-xs font-medium capitalize border focus-ring transition ${
                priority === p ? "bg-brand-gradient border-transparent text-white" : "border-white/[0.08] text-ink-muted hover:text-ink"
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <label className="block text-xs text-ink-faint mb-1.5">Notes (optional)</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className="w-full mb-5 px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-ink text-sm focus-ring outline-none resize-none placeholder:text-ink-faint"
          placeholder="Any context for this task…"
        />

        <button type="submit" className="w-full py-3 rounded-xl bg-brand-gradient text-white font-medium focus-ring hover:opacity-90 transition">
          {initial ? "Save changes" : "Add task"}
        </button>
      </form>
    </div>
  );
}
