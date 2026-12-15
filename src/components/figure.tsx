"use client";

// A tiny canvas engine shared by every figure on the site.
// - one rAF loop per figure, paused while off screen
// - pointer smoothed by a critically damped spring
// - colours read live from the --hairline-* tokens (re-read on theme change)
// - prefers-reduced-motion: time stands still, figures only answer the pointer

import { useEffect, useRef, useState } from "react";
import { useIntensity } from "./controls";
import { sketches, type Colors, type SketchName } from "./sketches";

export type FigureName = SketchName;

export function Figure({
  name,
  label,
  data,
  className = "",
}: {
  name: FigureName;
  label: string;
  data?: unknown;
  /** kept for API compatibility; every figure idles on its own */
  play?: boolean;
  className?: string;
}) {
  const def = sketches[name];
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const intensity = useIntensity();
  const intensityRef = useRef(intensity);
  const kickRef = useRef<() => void>(() => {});
  const stateRef = useRef<unknown>(null);
  const dataRef = useRef(data);
  const [announce, setAnnounce] = useState("");

  useEffect(() => {
    intensityRef.current = intensity;
    kickRef.current();
  }, [intensity]);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = mq.matches;

    stateRef.current = def.init(dataRef.current);

    let w = 1,
      h = 1,
      dpr = 1;
    let c: Colors;
    const readColors = () => {
      const cs = getComputedStyle(wrap);
      const g = (n: string) => cs.getPropertyValue(n).trim();
      c = {
        plate: g("--hairline-plate") || "#09090b",
        hi: g("--hairline-hi") || "#ccc",
        edge: g("--hairline-edge") || "#777",
        mid: g("--hairline-mid") || "#444",
        lo: g("--hairline-lo") || "#222",
        stroke: parseFloat(g("--hairline-stroke")) || 0.9,
        mono: g("--font-geist-mono") || "ui-monospace, monospace",
      };
    };
    readColors();

    // pointer
    let inside = false;
    let rawX = 0,
      rawY = 0;
    let px = NaN,
      py = NaN,
      vx = 0,
      vy = 0,
      presence = 0;

    let t = 0;
    let last = 0;
    let raf = 0;
    let visible = false;

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      w = Math.max(1, r.width);
      h = Math.max(1, r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      kick();
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
      last = now;
      if (!reduced) t += dt;

      const [ix, iy] = def.idle ? def.idle(t, w, h) : [w / 2, h / 2];
      const tx = inside ? rawX : ix;
      const ty = inside ? rawY : iy;
      if (Number.isNaN(px) || reduced) {
        px = tx;
        py = ty;
        vx = vy = 0;
      } else {
        const k = 110,
          damp = 2 * Math.sqrt(k);
        vx += ((tx - px) * k - vx * damp) * dt;
        vy += ((ty - py) * k - vy * damp) * dt;
        px += vx * dt;
        py += vy * dt;
      }
      presence += ((inside ? 1 : 0) - presence) * Math.min(1, dt * 6);
      if (reduced) presence = inside ? 1 : 0;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = c.stroke;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.setLineDash([]);
      def.draw({
        ctx,
        w,
        h,
        t,
        dt: reduced ? 0 : dt,
        px,
        py,
        hovering: inside,
        presence,
        intensity: intensityRef.current,
        reduced,
        c,
        s: stateRef.current,
        data: dataRef.current,
      });

      const moving = Math.abs(vx) + Math.abs(vy) > 0.5;
      if (visible && (!reduced || moving)) raf = requestAnimationFrame(tick);
    };

    const kick = () => {
      if (!raf && visible) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };
    kickRef.current = kick;

    const onMove = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      rawX = e.clientX - r.left;
      rawY = e.clientY - r.top;
      inside = true;
      kick();
    };
    const onLeave = () => {
      inside = false;
      kick();
    };
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerdown", onMove);
    wrap.addEventListener("pointerleave", onLeave);

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) kick();
    });
    io.observe(wrap);
    const mo = new MutationObserver(() => {
      readColors();
      kick();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const onMq = () => {
      reduced = mq.matches;
      kick();
    };
    mq.addEventListener("change", onMq);

    resize();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      mq.removeEventListener("change", onMq);
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerdown", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      kickRef.current = () => {};
    };
  }, [def]);

  const keyed = Boolean(def.onKey);
  const onKeyDown = keyed
    ? (e: React.KeyboardEvent) => {
        const msg = def.onKey!(e.key, stateRef.current, dataRef.current);
        if (msg !== undefined) {
          e.preventDefault();
          setAnnounce(msg);
          kickRef.current();
        }
      }
    : undefined;

  return (
    <div
      ref={wrapRef}
      role={keyed ? "group" : "img"}
      aria-label={label}
      tabIndex={keyed ? 0 : undefined}
      onKeyDown={onKeyDown}
      className={`relative w-full touch-pan-y select-none ${className}`}
      style={{ aspectRatio: String(def.aspect) }}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
      {keyed && (
        <span aria-live="polite" className="sr-only">
          {announce}
        </span>
      )}
    </div>
  );
}
