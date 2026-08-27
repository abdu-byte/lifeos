import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../store/AuthContext";
import AuthLayout from "../../components/AuthLayout";
import AuthInput from "../../components/AuthInput";
import { IconEmail } from "../../components/Icons";

export default function ForgotPassword() {
  const { sendReset, authError, setAuthError, isFirebaseConfigured } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await sendReset(email);
      setSent(true);
    } catch {
      /* handled */
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="We'll email you a secure link to choose a new one."
      error={authError}
      notice={!isFirebaseConfigured && "Firebase isn't configured yet. Add your project keys to .env — see the README."}
    >
      {sent ? (
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-mint/10 border border-mint/25 flex items-center justify-center mx-auto mb-4">
            <IconEmail className="w-6 h-6 text-mint" />
          </div>
          <p className="text-ink text-sm">
            If an account exists for <span className="font-medium">{email}</span>, a reset link is on its way. Check your inbox.
          </p>
        </div>
      ) : (
        <form onSubmit={submit}>
          <AuthInput label="Email" type="email" icon={IconEmail} value={email} onChange={(v) => { setEmail(v); setAuthError(null); }} placeholder="you@example.com" autoComplete="email" />
          <button
            type="submit"
            disabled={busy || !isFirebaseConfigured}
            className="w-full py-3 rounded-xl bg-brand-gradient text-white font-medium focus-ring hover:opacity-90 transition disabled:opacity-50"
          >
            {busy ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}

      <p className="text-center text-ink-faint text-sm mt-6">
        <Link to="/login" className="text-violet-soft font-medium">
          ← Back to log in
        </Link>
      </p>
    </AuthLayout>
  );
}
