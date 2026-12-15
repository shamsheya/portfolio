"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

/* ---------- Shared intensity (0–1) for every figure on the page ---------- */

const IntensityContext = createContext<{
  intensity: number;
  setIntensity: (v: number) => void;
}>({ intensity: 0.5, setIntensity: () => {} });

export function IntensityProvider({ children }: { children: ReactNode }) {
  const [intensity, setIntensity] = useState(0.5);
  return (
    <IntensityContext.Provider value={{ intensity, setIntensity }}>
      {children}
    </IntensityContext.Provider>
  );
}

export const useIntensity = () => useContext(IntensityContext).intensity;

export function IntensitySlider() {
  const { intensity, setIntensity } = useContext(IntensityContext);
  return (
    <label className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-wider text-edge">
      <span className="hidden sm:inline">intensity</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={intensity}
        onChange={(e) => setIntensity(Number(e.target.value))}
        className="hairline-range w-20 sm:w-28"
        aria-label="Figure intensity"
      />
      <output className="w-7 tabular-nums text-hi">{intensity.toFixed(2)}</output>
    </label>
  );
}

/* ---------- Light / dark toggle ---------- */

export function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    // Sync with whatever the pre-paint script in layout.tsx applied.
    const t = document.documentElement.dataset.theme;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (t === "light" || t === "dark") setTheme(t);
  }, []);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      className="grid size-7 place-items-center border border-mid text-edge transition-colors hover:border-edge hover:text-hi"
    >
      <svg viewBox="0 0 16 16" className="size-3.5" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="0.9" />
        <path d="M8 2.5a5.5 5.5 0 0 1 0 11z" fill="currentColor" />
      </svg>
    </button>
  );
}

/* ---------- Copy email with hairline feedback ---------- */

export function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className={`group flex items-center gap-3 border px-3 py-2 font-mono text-xs transition-colors ${
        copied ? "border-hi text-hi" : "border-mid text-edge hover:border-edge hover:text-hi"
      }`}
    >
      <span>{email}</span>
      <span className="h-3 w-px bg-mid" aria-hidden="true" />
      <span aria-live="polite" className="w-12 text-left uppercase tracking-wider">
        {copied ? "copied" : "copy"}
      </span>
    </button>
  );
}
