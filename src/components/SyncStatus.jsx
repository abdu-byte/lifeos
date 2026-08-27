import React from "react";
import { useLifeOS } from "../store/LifeOSContext";
import { IconCloudUp, IconWifi, IconCheckCircle } from "./Icons";

const CONFIG = {
  saving: { icon: IconCloudUp, label: "Saving…", cls: "text-amber", spin: true },
  offline: { icon: IconWifi, label: "Offline — will sync when reconnected", cls: "text-rose" },
  synced: { icon: IconCheckCircle, label: "Data synced", cls: "text-mint" },
};

export default function SyncStatus({ compact = false }) {
  const { syncStatus, lastSavedAt } = useLifeOS();
  const { icon: Icon, label, cls, spin } = CONFIG[syncStatus] || CONFIG.synced;

  return (
    <div className="flex items-center gap-1.5 text-xs" title={lastSavedAt ? `Last saved: ${lastSavedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : undefined}>
      <Icon className={`w-3.5 h-3.5 ${cls} ${spin ? "animate-pulse-soft" : ""}`} />
      {!compact && <span className={cls}>{label}</span>}
      {!compact && lastSavedAt && syncStatus !== "saving" && (
        <span className="text-ink-faint">· Last saved {lastSavedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
      )}
    </div>
  );
}
