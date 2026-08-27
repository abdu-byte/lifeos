import React, { useEffect, useState } from "react";
import { HashRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./store/AuthContext";
import { LifeOSProvider, useLifeOS } from "./store/LifeOSContext";
import { ProtectedRoute, PublicOnlyRoute } from "./components/RouteGuards";
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import CelebrationOverlay from "./components/CelebrationOverlay";
import Toast from "./components/Toast";
import Dashboard from "./pages/Dashboard";
import Routine from "./pages/Routine";
import Prayers from "./pages/Prayers";
import Analytics from "./pages/Analytics";
import History from "./pages/History";
import Achievements from "./pages/Achievements";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import SignUp from "./pages/auth/SignUp";
import LogIn from "./pages/auth/LogIn";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import { requestNotifyPermission } from "./lib/notify";

const TITLES = {
  "/": "Dashboard",
  "/routine": "Daily Routine",
  "/prayers": "Prayers",
  "/analytics": "Analytics",
  "/history": "History",
  "/achievements": "Achievements",
  "/settings": "Settings",
  "/profile": "Profile",
};

function ThemeSync() {
  const { settings } = useLifeOS();
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", settings.theme);
  }, [settings.theme]);
  useEffect(() => {
    if (settings.notificationsEnabled) requestNotifyPermission();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

function Shell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const title = TITLES[location.pathname] || "LifeOS";

  useEffect(() => setMenuOpen(false), [location.pathname]);

  return (
    <div className="flex min-h-screen bg-base bg-aurora">
      <ThemeSync />
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex-1 min-w-0">
        <TopBar onMenu={() => setMenuOpen(true)} title={title} />
        <main className="px-5 lg:px-8 py-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/routine" element={<Routine />} />
            <Route path="/prayers" element={<Prayers />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/history" element={<History />} />
            <Route path="/achievements" element={<Achievements />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/profile" element={<Profile />} />
          </Routes>
        </main>
      </div>
      <CelebrationOverlay />
      <Toast />
    </div>
  );
}

function SyncGate({ children }) {
  const { synced } = useLifeOS();
  if (!synced) {
    return (
      <div className="min-h-screen bg-base bg-aurora flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 rounded-xl bg-brand-gradient animate-pulse-soft flex items-center justify-center shadow-glow mx-auto mb-4">
            <span className="font-display font-bold text-white text-sm">L</span>
          </div>
          <p className="text-ink-faint text-sm">Loading your data…</p>
        </div>
      </div>
    );
  }
  return children;
}

function AuthedApp() {
  const { user } = useAuth();
  // key={user.uid} forces a full remount of LifeOSProvider (and its state)
  // whenever the signed-in account changes, so no data can leak between users.
  // SyncGate blocks all interaction until the initial load from Firestore has
  // actually finished — this is what prevents the app from ever creating
  // "today" locally before it has confirmed what already exists remotely.
  return (
    <LifeOSProvider key={user.uid}>
      <SyncGate>
        <Shell />
      </SyncGate>
    </LifeOSProvider>
  );
}

function Root() {
  return (
    <Routes>
      <Route path="/signup" element={<PublicOnlyRoute><SignUp /></PublicOnlyRoute>} />
      <Route path="/login" element={<PublicOnlyRoute><LogIn /></PublicOnlyRoute>} />
      <Route path="/forgot-password" element={<PublicOnlyRoute><ForgotPassword /></PublicOnlyRoute>} />
      {/* Not gated by auth state — this is a link opened from an email, which
          may arrive while the user is still signed in on this device. */}
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AuthedApp />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Root />
      </HashRouter>
    </AuthProvider>
  );
}
