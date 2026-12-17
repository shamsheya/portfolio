"use client";

// The contact panel: a short note form and a steerable signal beacon sharing
// one 5:4 hairline frame.

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { useIntensity } from "./controls";

const TABS = ["message", "signal"] as const;
type Tab = (typeof TABS)[number];

export function ContactFrame({ email, endpoint }: { email: string; endpoint?: string }) {
  const [tab, setTab] = useState<Tab>("message");
  const id = useId();
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ message: null, signal: null });

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = tab === "message" ? "signal" : "message";
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  const panel = (name: Tab) => ({
    role: "tabpanel",
    id: `${id}-${name}`,
    "aria-labelledby": `${id}-${name}-tab`,
  });

  return (
    <div className="contact-frame relative aspect-[5/4] w-full border border-(--frame-line) bg-(--frame-bg) font-mono">
      <div className="absolute inset-0 flex flex-col">
        <div className="flex h-9 shrink-0 items-center justify-between border-b border-(--frame-line) px-3">
          <div role="tablist" aria-label="Contact panel" className="flex h-full gap-4" onKeyDown={onKeyDown}>
            {TABS.map((name) => (
              <button
                key={name}
                ref={(el) => {
                  tabRefs.current[name] = el;
                }}
                type="button"
                role="tab"
                id={`${id}-${name}-tab`}
                aria-selected={tab === name}
                aria-controls={`${id}-${name}`}
                tabIndex={tab === name ? 0 : -1}
                onClick={() => setTab(name)}
                className={`-mb-px h-[calc(100%+1px)] cursor-pointer border-b text-[10px] uppercase tracking-wider transition-colors ${
                  tab === name ? "border-hi text-hi" : "border-transparent text-edge hover:text-hi"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
          <span className="text-[10px] text-edge">{tab === "message" ? "Send a quick note" : "Signal beacon"}</span>
        </div>

        {/* stays mounted so a half-written note survives a look at the beacon */}
        <div {...panel("message")} hidden={tab !== "message"} className="min-h-0 flex-1">
          <NoteForm email={email} endpoint={endpoint} />
        </div>
        <div {...panel("signal")} hidden={tab !== "signal"} className="min-h-0 flex-1">
          {tab === "signal" && <Beacon />}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Message */

type Status = "open" | "sending" | "sent" | "draft" | "failed";

const READOUT: Record<Status, string> = {
  open: "status: open · reply < 24h",
  sending: "status: sending…",
  sent: "status: delivered · reply < 24h",
  draft: "status: draft opened in mail app",
  failed: "status: failed · please use email",
};

function NoteForm({ email, endpoint }: { email: string; endpoint?: string }) {
  const [status, setStatus] = useState<Status>("open");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const from = String(data.get("email"));
    const subject = String(data.get("subject")).trim() || "Note from your portfolio";
    const message = String(data.get("message"));

    if (!endpoint) {
      // No backend yet: hand the note to the visitor's mail app. It isn't sent
      // until they press send there, so this must not claim that it was.
      const body = `${message}\n\nReply to: ${from}`;
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setStatus("draft");
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        // the underscored fields are FormSubmit options; _honey traps bots
        body: JSON.stringify({
          email: from,
          subject,
          message,
          _subject: `Portfolio: ${subject}`,
          _template: "table",
          _honey: String(data.get("_honey")),
        }),
      });
      // FormSubmit can report a failure (such as an inbox that isn't confirmed
      // yet) in the body, so the HTTP status alone doesn't prove delivery.
      const reply = await res.json();
      if (!res.ok || String(reply.success ?? reply.ok) !== "true") throw new Error(reply.message);
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <form
      onSubmit={submit}
      onChange={() => {
        if (status !== "open" && status !== "sending") setStatus("open");
      }}
      className="flex h-full flex-col"
    >
      <input name="_honey" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 px-3 sm:gap-6 sm:px-5">
        <div className="grid grid-cols-2 gap-4 sm:gap-6">
          <Field label="Your email">
            <input name="email" type="email" required autoComplete="email" className={control} />
          </Field>
          <Field label="Role / subject" optional>
            <input name="subject" type="text" maxLength={120} className={control} />
          </Field>
        </div>
        <Field label="Message">
          <textarea name="message" required rows={3} maxLength={1500} className={`${control} resize-none`} />
        </Field>
      </div>
      <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-t border-(--frame-line) px-3">
        <span aria-live="polite" className="text-[10px] text-edge">
          {READOUT[status]}
        </span>
        <button
          type="submit"
          disabled={status === "sending" || status === "sent"}
          className="shrink-0 cursor-pointer border border-edge px-2.5 py-1 text-[10px] uppercase tracking-wider text-hi transition-colors enabled:hover:bg-hi enabled:hover:text-plate disabled:cursor-default"
        >
          {status === "sent" ? "Sent · Thank you" : "Send note ↗"}
        </button>
      </div>
    </form>
  );
}

// 16px on phones: iOS zooms the page when a smaller input takes focus.
const control =
  "block w-full rounded-none border-b border-(--frame-line) bg-transparent py-1 text-base leading-5 text-hi outline-none transition-colors hover:border-edge focus:border-hi sm:text-xs sm:leading-5";

function Field({ label, optional, children }: { label: string; optional?: boolean; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="block truncate text-[10px] uppercase tracking-wider text-edge">
        {label}
        {optional && <span className="normal-case tracking-normal"> (opt.)</span>}
      </span>
      {children}
    </label>
  );
}

/* ----------------------------------------------------------------- Signal */

type V3 = [number, number, number];

const TAU = Math.PI * 2;
const VW = 448;
const VH = 280;
// One perspective camera for the ground, the rings, the dish and its beam.
const CAM = { f: 520, h: 3, horizon: 78 };
const BASE_Z = 12;
const HEAD: V3 = [0, 1.6, BASE_Z];
const REACH = 4;

const project = ([x, y, z]: V3) => [VW / 2 + (CAM.f * x) / z, CAM.horizon + (CAM.f * (CAM.h - y)) / z] as const;
const line = (pts: V3[]) => pts.map((p, i) => `${i ? "L" : "M"}${project(p).map((n) => n.toFixed(1)).join(" ")}`).join("");
const circle = (n: number, at: (a: number) => V3) => `${line(Array.from({ length: n }, (_, i) => at((i / n) * TAU)))}Z`;
const groundRing = (r: number) => circle(64, (a) => [r * Math.sin(a), 0, BASE_Z + r * Math.cos(a)]);

const GRID = [
  ...[7.6, 8.6, 10, 12, 15, 20, 30, 56].map((z) => line([[-z, 0, z], [z, 0, z]])),
  ...Array.from({ length: 25 }, (_, i) => (i - 12) * 2).map((x) => line([[x, 0, 7], [x, 0, 400]])),
].join("");
const RANGE = [REACH / 2, REACH].map(groundRing).join("");
const TICKS = Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * TAU;
  const r = REACH + (i % 6 ? 0.15 : 0.35);
  return line([
    [REACH * Math.sin(a), 0, BASE_Z + REACH * Math.cos(a)],
    [r * Math.sin(a), 0, BASE_Z + r * Math.cos(a)],
  ]);
}).join("");
const MAST = [-0.5, 0, 0.5]
  .map((x) => line([[x, 0, BASE_Z + (x ? 0.25 : -0.45)], [0, 1.5, BASE_Z]]))
  .join("");

function Beacon() {
  const intensity = useIntensity();
  const rate = useRef(intensity);
  const wrap = useRef<HTMLDivElement>(null);
  const [{ az, t }, setView] = useState({ az: 0.7, t: 0.35 });

  useEffect(() => {
    rate.current = intensity;
  }, [intensity]);

  useEffect(() => {
    const el = wrap.current!;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let target: number | null = null;
    let angle = 0.7;
    let vel = 0;
    let time = 0.35;
    let last = 0;
    let raf = 0;
    let visible = false;

    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
      last = now;
      if (mq.matches) {
        // no idle motion: only answer the pointer
        if (target !== null) angle = target;
      } else {
        time += dt * (0.15 + 0.4 * rate.current);
        if (target === null) {
          vel += (0.15 + 0.5 * rate.current - vel) * Math.min(1, dt * 2);
        } else {
          // critically damped, always turning the short way round
          const diff = Math.atan2(Math.sin(target - angle), Math.cos(target - angle));
          vel += (diff * 60 - vel * 2 * Math.sqrt(60)) * dt;
        }
        angle += vel * dt;
      }
      setView({ az: angle, t: time });
      raf = visible && !mq.matches ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => {
      if (raf || !visible) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      // same "cover" fit as the svg's preserveAspectRatio
      const k = Math.max(r.width / VW, r.height / VH);
      const [bx, by] = project([0, 0.8, BASE_Z]);
      const dx = (e.clientX - r.left - r.width / 2) / k - (bx - VW / 2);
      const dy = (e.clientY - r.top - r.height / 2) / k - (by - VH / 2);
      if (Math.hypot(dx, dy) < 6) return;
      target = Math.atan2(dx, -dy / 0.5); // the ground is foreshortened
      kick();
    };
    const onLeave = () => {
      target = null;
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerdown", onMove);
    el.addEventListener("pointerleave", onLeave);
    mq.addEventListener("change", kick);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      kick();
    });
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      mq.removeEventListener("change", kick);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const sin = Math.sin(az);
  const cos = Math.cos(az);
  /** A point `d` along the beam, `u` to its side and `v` above it. */
  const aim = (d: number, u = 0, v = 0): V3 => [
    HEAD[0] + d * sin + u * cos,
    HEAD[1] + v + d * 0.1,
    HEAD[2] + d * cos - u * sin,
  ];
  const disc = (d: number, r: number) => circle(40, (a) => aim(d, r * Math.cos(a), r * Math.sin(a)));
  const spread = (d: number) => 0.1 + d * 0.17;

  const beam = (
    <g key="beam">
      {[0, 1, 2, 3].map((i) => {
        const p = (t + i / 4) % 1;
        const d = 0.7 + p * (REACH - 0.7);
        return <path key={i} d={disc(d, spread(d))} className="stroke-hi" opacity={Math.sin(p * Math.PI) * 0.9} />;
      })}
      <path
        d={[0, 1, 2, 3]
          .map((i) => {
            const a = (i / 4) * TAU + TAU / 8;
            const at = (d: number) => aim(d, spread(d) * Math.cos(a), spread(d) * Math.sin(a));
            return line([at(0.6), at(REACH)]);
          })
          .join("")}
        className="stroke-edge"
        opacity={0.7}
      />
      <path d={line([aim(0.6), aim(REACH)])} className="stroke-hi" strokeDasharray="2 4" />
    </g>
  );

  const ribs = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU;
    return line([aim(-0.12), aim(0.04, 0.42 * Math.cos(a), 0.42 * Math.sin(a)), aim(0.28, 0.75 * Math.cos(a), 0.75 * Math.sin(a))]);
  }).join("");
  const struts = [0.25, 0.583, 0.917]
    .map((k) => line([aim(0.28, 0.75 * Math.cos(k * TAU), 0.75 * Math.sin(k * TAU)), aim(0.68)]))
    .join("");
  const dish = (
    <g key="dish">
      <path d={disc(0.04, 0.42)} className="fill-(--frame-bg) stroke-none" />
      <path d={disc(0.28, 0.75)} className="fill-(--frame-bg) stroke-hi" />
      <path d={disc(0.04, 0.42) + ribs} className="stroke-edge" />
      <path d={struts} className="stroke-hi" />
    </g>
  );

  const deg = Math.round((((az % TAU) + TAU) % TAU) * (360 / TAU)) % 360;

  return (
    <div className="flex h-full flex-col">
      <div
        ref={wrap}
        role="img"
        aria-label="A radar dish on a horizon grid sending out pulse rings; move the pointer to steer its beam."
        className="min-h-0 flex-1 cursor-crosshair touch-pan-y select-none overflow-hidden"
      >
        <svg
          viewBox={`0 0 ${VW} ${VH}`}
          preserveAspectRatio="xMidYMid slice"
          className="block size-full"
          fill="none"
          strokeWidth="0.9"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={GRID} className="stroke-lo" />
          <path d={`M0 ${CAM.horizon}H${VW}`} className="stroke-mid" />
          <path d={RANGE + TICKS} className="stroke-mid" />
          {[0, 1, 2].map((i) => {
            const p = (t * 0.6 + i / 3) % 1;
            return <path key={i} d={groundRing(0.2 + p * (REACH - 0.2))} className="stroke-edge" opacity={1 - p} />;
          })}
          {/* bearing on the ground */}
          <path d={line([[0, 0, BASE_Z], [REACH * sin, 0, BASE_Z + REACH * cos]])} className="stroke-edge" strokeDasharray="2 3" />
          <path d={MAST} className="stroke-edge" />
          {/* facing away, the dish hides its beam; facing us, the beam is in front */}
          {cos > 0 ? [beam, dish] : [dish, beam]}
        </svg>
      </div>
      <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-t border-(--frame-line) px-3 text-[10px]">
        <span className="whitespace-pre text-hi">{`azm ${String(deg).padStart(3, "0")}°  open · remote / hybrid`}</span>
        <span className="shrink-0 text-edge">MOVE TO STEER</span>
      </div>
    </div>
  );
}
