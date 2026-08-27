import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../store/AuthContext";
import AuthLayout from "../../components/AuthLayout";
import AuthInput from "../../components/AuthInput";
import { IconUser, IconEmail, IconLock, IconGoogle } from "../../components/Icons";

export default function SignUp() {
  const { signUp, logInWithGoogle, authError, setAuthError, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await signUp(email, password, name);
      navigate("/", { replace: true });
    } catch {
      /* error already captured in authError */
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setBusy(true);
    try {
      await logInWithGoogle();
      navigate("/", { replace: true });
    } catch {
      /* handled */
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Your routine, prayers, and progress — private, and always yours."
      error={authError}
      notice={!isFirebaseConfigured && "Firebase isn't configured yet. Add your project keys to .env — see the README for the two-minute setup."}
    >
      <form onSubmit={submit}>
        <AuthInput label="Full name" icon={IconUser} value={name} onChange={setName} placeholder="Ayesha Khan" autoComplete="name" />
        <AuthInput label="Email" type="email" icon={IconEmail} value={email} onChange={(v) => { setEmail(v); setAuthError(null); }} placeholder="you@example.com" autoComplete="email" />
        <AuthInput
          label="Password"
          type="password"
          icon={IconLock}
          value={password}
          onChange={(v) => { setPassword(v); setAuthError(null); }}
          placeholder="At least 6 characters"
          autoComplete="new-password"
        />
        <button
          type="submit"
          disabled={busy || !isFirebaseConfigured}
          className="w-full py-3 rounded-xl bg-brand-gradient text-white font-medium focus-ring hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
        >
          {busy ? "Creating account…" : "Create account"}
        </button>
      </form>

      <div className="flex items-center gap-3 my-5">
        <div className="h-px bg-white/20 flex-1" />
        <span className="text-white/70 text-[11px] uppercase tracking-wider font-semibold">or</span>
        <div className="h-px bg-white/20 flex-1" />
      </div>

      <button
        onClick={google}
        disabled={busy || !isFirebaseConfigured}
        className="w-full py-3 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-medium flex items-center justify-center gap-2.5 focus-ring hover:bg-white/20 transition disabled:opacity-50"
      >
        <IconGoogle className="w-4 h-4" /> Continue with Google
      </button>

      <p className="text-center text-white/80 text-sm mt-6">
        Already have an account?{" "}
        <Link to="/login" className="text-violet-400 font-semibold hover:underline">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}