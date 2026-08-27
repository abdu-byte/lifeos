import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../store/AuthContext";
import AuthLayout from "../../components/AuthLayout";
import AuthInput from "../../components/AuthInput";
import { IconEmail, IconLock, IconGoogle } from "../../components/Icons";

export default function LogIn() {
  const { logIn, logInWithGoogle, authError, setAuthError, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await logIn(email, password);
      navigate(from, { replace: true });
    } catch {
      /* handled */
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setBusy(true);
    try {
      await logInWithGoogle();
      navigate(from, { replace: true });
    } catch {
      /* handled */
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to pick up exactly where you left off."
      error={authError}
      notice={!isFirebaseConfigured && "Firebase isn't configured yet. Add your project keys to .env — see the README for the two-minute setup."}
    >
      <form onSubmit={submit}>
        <AuthInput label="Email" type="email" icon={IconEmail} value={email} onChange={(v) => { setEmail(v); setAuthError(null); }} placeholder="you@example.com" autoComplete="email" />
        <AuthInput
          label="Password"
          type="password"
          icon={IconLock}
          value={password}
          onChange={(v) => { setPassword(v); setAuthError(null); }}
          placeholder="••••••••"
          autoComplete="current-password"
        />
        <div className="flex justify-end -mt-2 mb-4">
          <Link to="/forgot-password" className="text-xs text-violet-soft font-medium">
            Forgot password?
          </Link>
        </div>
        <button
          type="submit"
          disabled={busy || !isFirebaseConfigured}
          className="w-full py-3 rounded-xl bg-brand-gradient text-white font-medium focus-ring hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {busy ? "Logging in…" : "Log in"}
        </button>
      </form>

      <div className="flex items-center gap-3 my-5">
        <div className="h-px bg-white/[0.08] flex-1" />
        <span className="text-ink-faint text-[11px] uppercase tracking-wider">or</span>
        <div className="h-px bg-white/[0.08] flex-1" />
      </div>

      <button
        onClick={google}
        disabled={busy || !isFirebaseConfigured}
        className="w-full py-3 rounded-xl bg-white/[0.06] border border-white/[0.1] text-ink text-sm font-medium flex items-center justify-center gap-2.5 focus-ring hover:bg-white/[0.1] transition disabled:opacity-50"
      >
        <IconGoogle className="w-4 h-4" /> Continue with Google
      </button>

      <p className="text-center text-ink-faint text-sm mt-6">
        Don't have an account?{" "}
        <Link to="/signup" className="text-violet-soft font-medium">
          Sign up
        </Link>
      </p>
    </AuthLayout>
  );
}
