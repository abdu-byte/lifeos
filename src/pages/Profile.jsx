import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../store/AuthContext";
import { useLifeOS } from "../store/LifeOSContext";
import Card from "../components/Card";
import AuthInput from "../components/AuthInput";
import { fmtHMS } from "../lib/dates";
import { IconCamera, IconLogout, IconEmail, IconLock, IconUser, IconCalendar, IconCheckCircle, IconFire } from "../components/Icons";

function resizeToDataUrl(file, maxSize = 240) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function Profile() {
  const { user, profile, logOut, changeDisplayName, changeEmail, changePassword, changeAvatar, authError, setAuthError } = useAuth();
  const { streaks, score, lifetimeStats } = useLifeOS();
  const navigate = useNavigate();
  const fileRef = useRef();

  const [name, setName] = useState(user.displayName || "");
  const [savingName, setSavingName] = useState(false);

  const [newEmail, setNewEmail] = useState(user.email || "");
  const [emailPassword, setEmailPassword] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);
  const [emailDone, setEmailDone] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordDone, setPasswordDone] = useState(false);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const created = user.metadata?.creationTime ? new Date(user.metadata.creationTime) : null;

  const onPickPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const dataUrl = await resizeToDataUrl(file);
      await changeAvatar(dataUrl);
    } catch {
      /* handled via authError inside changeAvatar */
    } finally {
      setUploadingPhoto(false);
    }
  };

  const saveName = async (e) => {
    e.preventDefault();
    setSavingName(true);
    try {
      await changeDisplayName(name);
    } catch {
      /* handled */
    } finally {
      setSavingName(false);
    }
  };

  const saveEmail = async (e) => {
    e.preventDefault();
    setSavingEmail(true);
    setEmailDone(false);
    try {
      await changeEmail(newEmail, emailPassword);
      setEmailPassword("");
      setEmailDone(true);
    } catch {
      /* handled */
    } finally {
      setSavingEmail(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    setPasswordDone(false);
    try {
      await changePassword(newPassword, currentPassword);
      setCurrentPassword("");
      setNewPassword("");
      setPasswordDone(true);
    } catch {
      /* handled */
    } finally {
      setSavingPassword(false);
    }
  };

  const doLogout = async () => {
    await logOut();
    navigate("/login", { replace: true });
  };

  return (
    <div className="space-y-6 pb-10 max-w-2xl">
      <div>
        <h2 className="font-display text-xl font-semibold text-ink">Profile</h2>
        <p className="text-ink-faint text-sm mt-0.5">Manage your account, security, and see your all-time stats.</p>
      </div>

      {authError && <div className="rounded-xl bg-rose/10 border border-rose/25 px-3.5 py-2.5 text-rose text-xs">{authError}</div>}

      <Card>
        <div className="flex items-center gap-5">
          <div className="relative shrink-0">
            <div className="w-20 h-20 rounded-2xl overflow-hidden bg-brand-gradient flex items-center justify-center">
              {profile?.photoURL ? (
                <img src={profile.photoURL} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="font-display text-2xl font-bold text-white">{(user.displayName || user.email || "?")[0].toUpperCase()}</span>
              )}
            </div>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploadingPhoto}
              className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-base border border-white/[0.15] flex items-center justify-center text-ink-muted hover:text-ink focus-ring"
              title="Change profile picture"
            >
              <IconCamera className="w-3.5 h-3.5" />
            </button>
            <input type="file" accept="image/*" ref={fileRef} onChange={onPickPhoto} className="hidden" />
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-ink">{user.displayName || "Unnamed"}</p>
            <p className="text-ink-faint text-sm">{user.email}</p>
            {created && (
              <p className="text-xs text-ink-faint mt-1 flex items-center gap-1.5">
                <IconCalendar className="w-3.5 h-3.5" /> Joined {created.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
              </p>
            )}
          </div>
        </div>
      </Card>

      <Card title="Lifetime Productivity">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 text-center">
            <IconCheckCircle className="w-4 h-4 text-mint mx-auto mb-1.5" />
            <p className="font-display font-semibold text-ink">{lifetimeStats.totalCompleted}</p>
            <p className="text-[10px] text-ink-faint mt-0.5">Tasks completed</p>
          </div>
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 text-center">
            <IconFire className="w-4 h-4 text-amber mx-auto mb-1.5" />
            <p className="font-display font-semibold text-ink">{streaks.overall.longest}d</p>
            <p className="text-[10px] text-ink-faint mt-0.5">Longest streak</p>
          </div>
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 text-center">
            <p className="font-display font-semibold text-ink font-mono">{fmtHMS(lifetimeStats.totalFocusSec)}</p>
            <p className="text-[10px] text-ink-faint mt-0.5">Total focus time</p>
          </div>
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 text-center">
            <p className="font-display font-semibold text-ink">{score}</p>
            <p className="text-[10px] text-ink-faint mt-0.5">Today's score</p>
          </div>
        </div>
      </Card>

      <Card title="Name">
        <form onSubmit={saveName} className="flex gap-3">
          <div className="flex-1">
            <AuthInput icon={IconUser} value={name} onChange={setName} placeholder="Your name" required={false} />
          </div>
          <button type="submit" disabled={savingName} className="h-fit px-4 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-medium focus-ring hover:opacity-90 disabled:opacity-50">
            {savingName ? "Saving…" : "Save"}
          </button>
        </form>
      </Card>

      <Card title="Email address">
        <form onSubmit={saveEmail}>
          <AuthInput label="New email" type="email" icon={IconEmail} value={newEmail} onChange={setNewEmail} placeholder="you@example.com" />
          <AuthInput label="Confirm with current password" type="password" icon={IconLock} value={emailPassword} onChange={setEmailPassword} placeholder="Current password" autoComplete="current-password" />
          {emailDone && <p className="text-mint text-xs mb-3">Email updated.</p>}
          <button type="submit" disabled={savingEmail} className="px-4 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-medium focus-ring hover:opacity-90 disabled:opacity-50">
            {savingEmail ? "Updating…" : "Update email"}
          </button>
        </form>
      </Card>

      <Card title="Password">
        <form onSubmit={savePassword}>
          <AuthInput label="Current password" type="password" icon={IconLock} value={currentPassword} onChange={setCurrentPassword} placeholder="Current password" autoComplete="current-password" />
          <AuthInput label="New password" type="password" icon={IconLock} value={newPassword} onChange={setNewPassword} placeholder="At least 6 characters" autoComplete="new-password" />
          {passwordDone && <p className="text-mint text-xs mb-3">Password updated.</p>}
          <button type="submit" disabled={savingPassword} className="px-4 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-medium focus-ring hover:opacity-90 disabled:opacity-50">
            {savingPassword ? "Updating…" : "Update password"}
          </button>
        </form>
      </Card>

      <Card>
        <button onClick={doLogout} className="flex items-center gap-2 text-rose text-sm font-medium focus-ring rounded-lg">
          <IconLogout className="w-4 h-4" /> Log out securely
        </button>
      </Card>
    </div>
  );
}
