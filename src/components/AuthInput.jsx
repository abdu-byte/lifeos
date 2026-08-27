import React, { useState } from "react";
import { IconEye, IconEyeOff } from "./Icons";

export default function AuthInput({ label, type = "text", icon: Icon, value, onChange, placeholder, autoComplete, required = true }) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div className="mb-4">
      {label && <label className="block text-xs text-ink-faint mb-1.5">{label}</label>}
      <div className="relative">
        {Icon && <Icon className="w-4 h-4 text-ink-faint absolute left-3.5 top-1/2 -translate-y-1/2" />}
        <input
          type={isPassword && show ? "text" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          className={`w-full py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-ink text-sm focus-ring outline-none placeholder:text-ink-faint ${
            Icon ? "pl-10" : "pl-3.5"
          } ${isPassword ? "pr-10" : "pr-3.5"}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink focus-ring rounded"
            tabIndex={-1}
          >
            {show ? <IconEyeOff className="w-4 h-4" /> : <IconEye className="w-4 h-4" />}
          </button>
        )}
      </div>
    </div>
  );
}
