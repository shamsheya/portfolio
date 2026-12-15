"use client";

import {
  Branches,
  Exploded,
  Keyboard,
  Plug,
  Relay,
  Riffle,
  Terminal,
  Terrain,
  type HairlineProps,
} from "@lucasmarkes/hairline/react";
import { useIntensity } from "./controls";

const figures = {
  terrain: Terrain,
  keyboard: Keyboard,
  relay: Relay,
  terminal: Terminal,
  branches: Branches,
  exploded: Exploded,
  riffle: Riffle,
  plug: Plug,
} as const;

export type FigureName = keyof typeof figures;

/**
 * A hairline figure wired to the page-wide intensity slider.
 * Figures already render role="img" (Riffle: a focusable group with arrow-key
 * navigation), honour prefers-reduced-motion, and draw at a 5:4 ratio.
 */
export function Figure({
  name,
  label,
  play = false,
  className,
  ...rest
}: { name: FigureName; label: string } & Omit<HairlineProps, "intensity" | "label">) {
  const intensity = useIntensity();
  const Component = figures[name];
  return (
    <Component
      intensity={intensity}
      play={play}
      label={label}
      className={className}
      {...rest}
    />
  );
}
