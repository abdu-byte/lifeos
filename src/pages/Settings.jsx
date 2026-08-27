import React, { useRef, useState } from "react";
import { useLifeOS } from "../store/LifeOSContext";
import Card from "../components/Card";
import ConfirmDialog from "../components/ConfirmDialog";
import DateRangePicker from "../components/DateRangePicker";
import { requestNotifyPermission } from "../lib/notify";
import { exportToExcel } from "../lib/excelExport";
import { resolveRange, niceDateLabel } from "../lib/dates";
import { IconDownload, IconUpload, IconTable } from "../components/Icons";
import { Link } from "react-router-dom";

function Toggle({ checked, onChange, label, desc }) {
  return (
    <div className="flex items-center justify-between py-3">
      <div className="pr-4">
        <p className="text-sm text-ink font-medium">{label}</p>
        {desc && <p className="text-xs text-ink-faint mt-0.5">{desc}</p>}
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`w-11 h-6 rounded-full shrink-0 relative transition-colors focus-ring ${checked ? "bg-brand-gradient" : "bg-white/[0.12]"}`}
      >
        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${checked ? "left-5.5 translate-x-0.5" : "left-0.5"}`} style={{ left: checked ? "22px" : "2px" }} />
      </button>
    </div>
  );
}

export default function Settings() {
  const { settings, setSettings, tasks, days, unlocked, now, deleteDateRange, resetAllData, exportRawBackup, importRawBackup } = useLifeOS();
  const fileRef = useRef();

  const [exportPreset, setExportPreset] = useState("last30");
  const [exportRange, setExportRange] = useState(() => resolveRange("last30", now));
  const [exportMsg, setExportMsg] = useState(null);

  const [deletePreset, setDeletePreset] = useState("last7");
  const [deleteRange, setDeleteRange] = useState(() => resolveRange("last7", now));
  const [confirmRangeOpen, setConfirmRangeOpen] = useState(false);
  const [confirmAllOpen, setConfirmAllOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [advancedOpen, setAdvancedOpen] = useState(false);

  const update = (patch) => setSettings((prev) => ({ ...prev, ...patch }));

  const doExcelExport = () => {
    try {
      const { filename, dayCount } = exportToExcel(days, unlocked, exportRange.startKey, exportRange.endKey, exportRange.label);
      setExportMsg({ ok: true, text: `Downloaded ${filename} — ${dayCount} day${dayCount === 1 ? "" : "s"} included.` });
    } catch (e) {
      setExportMsg({ ok: false, text: e.message || "Nothing to export in that range." });
    }
    setTimeout(() => setExportMsg(null), 5000);
  };

  const doDeleteRange = async () => {
    setDeleteBusy(true);
    await deleteDateRange(deleteRange.startKey, deleteRange.endKey);
    setDeleteBusy(false);
    setConfirmRangeOpen(false);
  };

  const doDeleteAll = async () => {
    setDeleteBusy(true);
    await deleteDateRange(null, null);
    setDeleteBusy(false);
    setConfirmAllOpen(false);
  };

  const doJsonExport = async () => {
    const data = await exportRawBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lifeos-technical-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const doJsonImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        importRawBackup(data);
      } catch {
        alert("That file doesn't look like a valid LifeOS backup.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 pb-10 max-w-2xl">
      <div>
        <h2 className="font-display text-xl font-semibold text-ink">Settings</h2>
        <p className="text-ink-faint text-sm mt-0.5">Fine-tune how LifeOS looks, sounds, and reminds you.</p>
      </div>

      <Card title="Notifications & Sound">
        <Toggle
          checked={settings.notificationsEnabled}
          onChange={(v) => {
            update({ notificationsEnabled: v });
            if (v) requestNotifyPermission();
          }}
          label="Browser notifications"
          desc="Get notified when a timer finishes or a task is due."
        />
        <Toggle checked={settings.soundEnabled} onChange={(v) => update({ soundEnabled: v })} label="Sound effects" desc="Play a chime on completion, skip, and reminders." />
        <Toggle checked={settings.prayerRemindersEnabled} onChange={(v) => update({ prayerRemindersEnabled: v })} label="Prayer reminders" desc="Enable gentle reminders around prayer times." />
      </Card>

      <Card title="Appearance">
        <div className="flex items-center justify-between py-3">
          <div>
            <p className="text-sm text-ink font-medium">Theme</p>
            <p className="text-xs text-ink-faint mt-0.5">Switch between dark and light mode.</p>
          </div>
          <div className="flex gap-2">
            {["dark", "light"].map((t) => (
              <button
                key={t}
                onClick={() => update({ theme: t })}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize border focus-ring ${
                  settings.theme === t ? "bg-brand-gradient border-transparent text-white" : "border-white/[0.08] text-ink-muted"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card title="Goals">
        <div className="flex items-center justify-between py-3">
          <div>
            <p className="text-sm text-ink font-medium">Long-term goal horizon</p>
            <p className="text-xs text-ink-faint mt-0.5">Which long-range progress ring to emphasize.</p>
          </div>
          <div className="flex gap-2">
            {[["6month", "6-Month"], ["yearly", "Yearly"]].map(([v, label]) => (
              <button
                key={v}
                onClick={() => update({ goalPeriod: v })}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border focus-ring ${
                  settings.goalPeriod === v ? "bg-brand-gradient border-transparent text-white" : "border-white/[0.08] text-ink-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card title="Routine Tasks" subtitle={`${tasks.length} tasks configured`}>
        <p className="text-sm text-ink-muted mb-3">Add, edit, remove, or reorder tasks from the Daily Routine page.</p>
        <Link to="/routine" className="inline-flex text-sm text-violet-soft font-medium">
          Open Daily Routine →
        </Link>
      </Card>

      <Card title="Export as Excel" subtitle="Download a real .xlsx workbook — never JSON, CSV, or plain text.">
        <DateRangePicker value={exportPreset} onChange={(id, r) => { setExportPreset(id); setExportRange(r); }} now={now} />
        {exportRange.startKey && exportRange.endKey && exportPreset !== "all" && (
          <p className="text-xs text-ink-faint mt-3">
            {exportRange.startKey === exportRange.endKey ? niceDateLabel(exportRange.startKey) : `${niceDateLabel(exportRange.startKey)} → ${niceDateLabel(exportRange.endKey)}`}
          </p>
        )}
        {exportMsg && <p className={`text-xs mt-3 ${exportMsg.ok ? "text-mint" : "text-rose"}`}>{exportMsg.text}</p>}
        <button onClick={doExcelExport} className="mt-4 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-medium focus-ring hover:opacity-90">
          <IconTable className="w-4 h-4" /> Export as Excel
        </button>
      </Card>

      <Card title="Data Management" subtitle="Permanently remove historical records. Destructive actions always ask for confirmation.">
        <p className="text-xs text-ink-faint mb-2">Delete a date range</p>
        <DateRangePicker value={deletePreset} onChange={(id, r) => { setDeletePreset(id); setDeleteRange(r); }} now={now} compact />
        <button
          onClick={() => setConfirmRangeOpen(true)}
          className="mt-3 px-4 py-2.5 rounded-xl bg-rose/10 border border-rose/25 text-rose text-sm font-medium focus-ring hover:bg-rose/15"
        >
          Delete selected range
        </button>

        <div className="h-px bg-white/[0.06] my-5" />

        <p className="text-sm text-ink-muted mb-3">Permanently erase every daily record and reset LifeOS on this account. This cannot be undone.</p>
        <button onClick={() => setConfirmAllOpen(true)} className="px-4 py-2.5 rounded-xl bg-rose/10 border border-rose/25 text-rose text-sm font-medium focus-ring hover:bg-rose/15">
          Delete all data
        </button>
      </Card>

      <Card>
        <button onClick={() => setAdvancedOpen((v) => !v)} className="text-xs text-ink-faint hover:text-ink focus-ring rounded">
          {advancedOpen ? "Hide" : "Show"} advanced technical backup (JSON)
        </button>
        {advancedOpen && (
          <div className="mt-4 flex flex-wrap gap-3">
            <button onClick={doJsonExport} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.08] text-sm text-ink focus-ring hover:bg-white/[0.1]">
              <IconDownload className="w-4 h-4" /> Export raw JSON
            </button>
            <button onClick={() => fileRef.current?.click()} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.08] text-sm text-ink focus-ring hover:bg-white/[0.1]">
              <IconUpload className="w-4 h-4" /> Restore from JSON
            </button>
            <input type="file" accept="application/json" ref={fileRef} onChange={doJsonImport} className="hidden" />
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={confirmRangeOpen}
        title="Delete this date range?"
        description={`This will permanently delete data from ${deleteRange.startKey ? niceDateLabel(deleteRange.startKey) : "the beginning"} → ${
          deleteRange.endKey ? niceDateLabel(deleteRange.endKey) : "today"
        }.`}
        onCancel={() => setConfirmRangeOpen(false)}
        onConfirm={doDeleteRange}
        busy={deleteBusy}
      />
      <ConfirmDialog
        open={confirmAllOpen}
        title="Delete ALL data?"
        description="This permanently deletes every daily record you have ever saved, on every device. This cannot be undone."
        onCancel={() => setConfirmAllOpen(false)}
        onConfirm={doDeleteAll}
        busy={deleteBusy}
      />
    </div>
  );
}
