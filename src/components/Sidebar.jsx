import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../store/AuthContext";
import {
  IconDashboard,
  IconRoutine,
  IconPrayer,
  IconAnalytics,
  IconHistory,
  IconAchievements,
  IconSettings,
  IconLogout,
} from "./Icons";

const NAV = [
  { to: "/", label: "Dashboard", icon: IconDashboard, end: true },
  { to: "/routine", label: "Daily Routine", icon: IconRoutine },
  { to: "/prayers", label: "Prayers", icon: IconPrayer },
  { to: "/analytics", label: "Analytics", icon: IconAnalytics },
  { to: "/history", label: "History", icon: IconHistory },
  { to: "/achievements", label: "Achievements", icon: IconAchievements },
  { to: "/settings", label: "Settings", icon: IconSettings },
];

export default function Sidebar({ open, onClose }) {
  const { user, profile, logOut } = useAuth();
  const navigate = useNavigate();

  const doLogout = async () => {
    await logOut();
    navigate("/login", { replace: true });
  };

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/60 z-30 lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed lg:sticky top-0 h-screen w-64 shrink-0 z-40 transition-transform duration-300 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-full flex flex-col glass rounded-none lg:rounded-r-3xl border-l-0 px-4 py-6">
          <div className="flex items-center gap-2.5 px-2 mb-8">
            <div className="w-9 h-9 rounded-xl bg-brand-gradient flex items-center justify-center shadow-glow shrink-0">
              <span className="font-display font-bold text-white text-sm">L</span>
            </div>
            <div>
              <p className="font-display font-semibold text-ink leading-none tracking-wide">LifeOS</p>
              <p className="text-[10px] text-ink-faint mt-1 tracking-widest uppercase">Daily Command Center</p>
            </div>
          </div>

          <nav className="flex-1 flex flex-col gap-1">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all focus-ring ${
                    isActive
                      ? "bg-white/[0.07] text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
                      : "text-ink-muted hover:text-ink hover:bg-white/[0.03]"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? "text-violet-soft" : ""}`} />
                    <span className="font-medium">{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <NavLink
            to="/profile"
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl mt-2 transition-all focus-ring ${
                isActive ? "bg-white/[0.07]" : "hover:bg-white/[0.03]"
              }`
            }
          >
            <div className="w-8 h-8 rounded-lg overflow-hidden bg-brand-gradient flex items-center justify-center shrink-0">
              {profile?.photoURL ? (
                <img src={profile.photoURL} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="font-display text-xs font-bold text-white">{(user.displayName || user.email || "?")[0].toUpperCase()}</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-ink font-medium truncate">{user.displayName || "Your account"}</p>
              <p className="text-[11px] text-ink-faint truncate">{user.email}</p>
            </div>
          </NavLink>

          <button
            onClick={doLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl mt-1 text-ink-faint hover:text-rose hover:bg-rose/[0.06] transition-all focus-ring text-sm"
          >
            <IconLogout className="w-[18px] h-[18px]" />
            <span className="font-medium">Log out</span>
          </button>

          <div className="mt-4 rounded-xl px-3 py-3 bg-white/[0.03] border border-white/[0.06]">
            <p className="text-[11px] text-ink-faint leading-relaxed">Your data is private and synced securely to your account.</p>
          </div>
        </div>
      </aside>
    </>
  );
}
