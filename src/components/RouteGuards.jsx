import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../store/AuthContext";

function FullScreenLoader() {
  return (
    <div className="min-h-screen bg-base bg-aurora flex items-center justify-center">
      <div className="w-9 h-9 rounded-xl bg-brand-gradient animate-pulse-soft flex items-center justify-center shadow-glow">
        <span className="font-display font-bold text-white text-sm">L</span>
      </div>
    </div>
  );
}

// Wraps the main app: only renders children once a user is signed in,
// otherwise sends them to /login (and remembers where they were headed).
export function ProtectedRoute({ children }) {
  const { user, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

// Wraps auth pages: signed-in users skip straight past sign-up/log-in to
// their dashboard instead of seeing the form again.
export function PublicOnlyRoute({ children }) {
  const { user, authLoading } = useAuth();

  if (authLoading) return <FullScreenLoader />;
  if (user) return <Navigate to="/" replace />;
  return children;
}
