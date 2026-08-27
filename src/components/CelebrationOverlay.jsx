import React, { useEffect } from "react";
import { useLifeOS } from "../store/LifeOSContext";
import { IconCheckCircle } from "./Icons";

export default function CelebrationOverlay() {
  const { celebration, clearCelebration, nextTask } = useLifeOS();

  useEffect(() => {
    if (!celebration) return;
    const t = setTimeout(clearCelebration, 6000);
    return () => clearTimeout(t);
  }, [celebration, clearCelebration]);

  if (!celebration) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md animate-fade-up" onClick={clearCelebration}>
      <div className="glass rounded-3xl p-10 max-w-md mx-4 text-center shadow-glow" onClick={(e) => e.stopPropagation()}>
        <div className="w-20 h-20 rounded-full bg-brand-gradient flex items-center justify-center mx-auto mb-6 animate-pulse-soft">
          <IconCheckCircle className="w-10 h-10 text-white" />
        </div>
        <h2 className="font-display text-2xl font-bold text-ink mb-2">Time is over! Great job.</h2>
        <p className="text-ink-muted mb-1">
          You completed <span className="text-ink font-semibold">{celebration.taskName}</span>.
        </p>
        <p className="text-ink-muted mb-6">Now start your next task.</p>
        {nextTask && (
          <div className="rounded-xl bg-white/[0.05] border border-white/[0.08] px-4 py-3 mb-6">
            <p className="text-xs text-ink-faint uppercase tracking-wider mb-1">Up next</p>
            <p className="text-ink font-medium">{nextTask.name}</p>
          </div>
        )}
        <button
          onClick={clearCelebration}
          className="w-full py-3 rounded-xl bg-brand-gradient text-white font-medium focus-ring hover:opacity-90 transition"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
