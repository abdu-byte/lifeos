import React from "react";
import { useLifeOS } from "../store/LifeOSContext";
import Card from "../components/Card";
import { achievementDefs } from "../lib/calc";
import { IconStar, IconFire, IconCode, IconChartPie, IconCpu, IconSparkles } from "../components/Icons";

const ICONS = { sparkle: IconSparkles, flame: IconFire, code: IconCode, chart: IconChartPie, brain: IconCpu, cpu: IconCpu, moon: () => <span>🕌</span>, star: IconStar };

export default function Achievements() {
  const { unlocked } = useLifeOS();
  const defs = achievementDefs();
  const unlockedMap = new Map(unlocked.map((u) => [u.id, u.unlockedAt]));

  return (
    <div className="space-y-6 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">Achievements</h2>
          <p className="text-ink-faint text-sm mt-0.5">
            {unlockedMap.size} of {defs.length} unlocked
          </p>
        </div>
        <div className="w-40 h-2 rounded-full bg-white/[0.06] overflow-hidden">
          <div className="h-full bg-brand-gradient" style={{ width: `${(unlockedMap.size / defs.length) * 100}%` }} />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {defs.map((a) => {
          const Icon = ICONS[a.icon] || IconStar;
          const unlockedAt = unlockedMap.get(a.id);
          const isUnlocked = Boolean(unlockedAt);
          return (
            <Card key={a.id} className={`!p-5 transition ${isUnlocked ? "" : "opacity-50 saturate-0"}`}>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-3 ${isUnlocked ? "bg-brand-gradient" : "bg-white/[0.06]"}`}>
                <Icon className={`w-5 h-5 ${isUnlocked ? "text-white" : "text-ink-faint"}`} />
              </div>
              <h4 className="font-display font-semibold text-ink text-sm">{a.label}</h4>
              <p className="text-xs text-ink-faint mt-1">{a.desc}</p>
              {isUnlocked && (
                <p className="text-[10px] text-mint mt-2 uppercase tracking-wider">
                  Unlocked {new Date(unlockedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                </p>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
