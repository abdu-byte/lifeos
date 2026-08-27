import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../store/AuthContext";
import AuthLayout from "../../components/AuthLayout";
import AuthInput from "../../components/AuthInput";
import { IconLock } from "../../components/Icons";

export default function ResetPassword() {
  const { verifyResetCode, confirmReset, authError, setAuthError, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const oobCode = params.get("oobCode");

  const [checking, setChecking] = useState(true);
  const [validEmail, setValidEmail] = useState(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setChecking(false);
      return;
    }
    if (!oobCode) {
      setChecking(false);
      return;
    }
    verifyResetCode(oobCode)
      .then((email) => setValidEmail(email))
      .catch(() => {})
      .finally(() => setChecking(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oobCode]);

  const submit = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      setAuthError("Passwords don't match.");
      return;
    }
    setBusy(true);
    try {
      await confirmReset(oobCode, password);
      setDone(true);
      setTimeout(() => navigate("/login", { replace: true }), 2500);
    } catch {
      /* handled */
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle={validEmail ? `Resetting the password for ${validEmail}` : undefined}
      error={authError}
    >
      {checking ? (
        <p className="text-ink-muted text-sm text-center">Verifying your reset link…</p>
      ) : done ? (
        <p className="text-mint text-sm text-center">Password updated. Redirecting you to log in…</p>
      ) : !oobCode || !validEmail ? (
        <div className="text-center">
          <p className="text-ink-muted text-sm mb-4">This reset link is missing or no longer valid.</p>
          <Link to="/forgot-password" className="text-violet-soft text-sm font-medium">
            Request a new link
          </Link>
        </div>
      ) : (
        <form onSubmit={submit}>
          <AuthInput
            label="New password"
            type="password"
            icon={IconLock}
            value={password}
            onChange={(v) => { setPassword(v); setAuthError(null); }}
            placeholder="At least 6 characters"
            autoComplete="new-password"
          />
          <AuthInput
            label="Confirm new password"
            type="password"
            icon={IconLock}
            value={confirm}
            onChange={(v) => { setConfirm(v); setAuthError(null); }}
            placeholder="Repeat password"
            autoComplete="new-password"
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-xl bg-brand-gradient text-white font-medium focus-ring hover:opacity-90 transition disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save new password"}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
