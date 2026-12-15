// Isometric hairline logo marks for each project, drawn with the same
// plate / hi / edge / mid / lo tokens as the hairline figures. The lit part
// of each mark lifts when its project card (a `.group`) is hovered.
import type { ReactNode } from "react";

const U = 4.2; // grid unit, px in viewBox
const CX = 32;
const CY = 26;
const C30 = 0.866;

type V3 = [number, number, number];
const P = ([x, y, z]: V3) =>
  `${(CX + (x - y) * C30 * U).toFixed(2)},${(CY + (x + y) * 0.5 * U - z * U).toFixed(2)}`;
const poly = (pts: V3[]) => pts.map(P).join(" ");

const sw = { strokeWidth: "calc(var(--hairline-stroke) * 1px)" } as const;

/** A box at (x,y,z) of size w×d×h, drawn as three filled plates. */
function Box({
  at: [x, y, z],
  size: [w, d, h],
  lit = false,
}: {
  at: V3;
  size: V3;
  lit?: boolean;
}) {
  const top = lit ? "var(--hairline-hi)" : "var(--hairline-edge)";
  const side = lit ? "var(--hairline-edge)" : "var(--hairline-mid)";
  const t = z + h;
  return (
    <g fill="var(--hairline-plate)" strokeLinejoin="round">
      <polygon
        stroke={side}
        points={poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, t], [x + w, y, t]])}
      />
      <polygon
        stroke={side}
        points={poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, t], [x, y + d, t]])}
      />
      <polygon stroke={top} points={poly([[x, y, t], [x + w, y, t], [x + w, y + d, t], [x, y + d, t]])} />
    </g>
  );
}

const Line = ({ a, b, tone = "lo", dash }: { a: V3; b: V3; tone?: string; dash?: boolean }) => (
  <polyline
    points={poly([a, b])}
    fill="none"
    stroke={`var(--hairline-${tone})`}
    strokeDasharray={dash ? "1.5 1.5" : undefined}
  />
);

const Lift = ({ children }: { children: ReactNode }) => (
  <g className="transition-transform duration-500 ease-out group-hover:-translate-y-[3px]">{children}</g>
);

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 64 48" className="h-12 w-16 shrink-0 overflow-visible" role="img" aria-label={label} style={sw}>
      {children}
    </svg>
  );
}

/* --- P.01 Auction engine: a lit hub relaying to four bidder tiles --- */
function AuctionMark() {
  const leaves: V3[] = [[-4.5, -0.5, 0], [3.5, -0.5, 0], [-0.5, -4.5, 0], [-0.5, 3.5, 0]];
  return (
    <Frame label="Logo: a central hub relaying to four tiles">
      <Line a={[-4, 0, 0]} b={[4, 0, 0]} dash />
      <Line a={[0, -4, 0]} b={[0, 4, 0]} dash />
      {[leaves[0], leaves[2]].map((p, i) => (
        <Box key={i} at={p} size={[1, 1, 0.6]} />
      ))}
      <Lift>
        <Box at={[-1.2, -1.2, 0]} size={[2.4, 2.4, 1.8]} lit />
      </Lift>
      {[leaves[1], leaves[3]].map((p, i) => (
        <Box key={i} at={p} size={[1, 1, 0.6]} />
      ))}
    </Frame>
  );
}

/* --- P.02 Coding lab: stacked layers with a prompt on top --- */
function LabMark() {
  return (
    <Frame label="Logo: three stacked layers with a terminal prompt on top">
      <Box at={[-2.6, -2.6, -1.2]} size={[5.2, 5.2, 0.4]} />
      <Box at={[-2.6, -2.6, 0.2]} size={[5.2, 5.2, 0.4]} />
      <Lift>
        <Box at={[-2.6, -2.6, 1.6]} size={[5.2, 5.2, 0.4]} lit />
        <polyline
          points={poly([[-1.4, -1.2, 2], [-0.4, -0.2, 2], [-1.4, 0.8, 2]])}
          fill="none"
          stroke="var(--hairline-hi)"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Line a={[0.4, 1.2, 2]} b={[1.6, 1.2, 2]} tone="hi" />
      </Lift>
    </Frame>
  );
}

/* --- P.03 Degrees: graph nodes, the shortest path lit --- */
function DegreesMark() {
  const n: Record<string, V3> = {
    a: [-4, -1, 0],
    b: [-1, -4, 0],
    c: [-0.5, 0, 0],
    d: [3, -2, 0],
    e: [2, 3, 0],
  };
  const top = (k: string, h: number): V3 => [n[k][0] + 0.4, n[k][1] + 0.4, h];
  const h: Record<string, number> = { a: 1, b: 0.8, c: 1.6, d: 0.8, e: 2.2 };
  // back-to-front by x+y
  const order = Object.keys(n).sort((p, q) => n[p][0] + n[p][1] - (n[q][0] + n[q][1]));
  const lit = new Set(["a", "c", "e"]);
  return (
    <Frame label="Logo: a graph of nodes with the shortest path lit">
      <Line a={top("a", 0)} b={top("b", 0)} dash />
      <Line a={top("b", 0)} b={top("d", 0)} dash />
      <Line a={top("c", 0)} b={top("d", 0)} dash />
      <Line a={top("a", 0)} b={top("c", 0)} tone="edge" />
      <Line a={top("c", 0)} b={top("e", 0)} tone="edge" />
      {order.map((k) =>
        lit.has(k) ? (
          <Lift key={k}>
            <Box at={n[k]} size={[0.8, 0.8, h[k]]} lit />
          </Lift>
        ) : (
          <Box key={k} at={n[k]} size={[0.8, 0.8, h[k]]} />
        ),
      )}
    </Frame>
  );
}

/* --- P.04 CareerCraft: ascending steps, the top one lit --- */
function CareerMark() {
  return (
    <Frame label="Logo: three ascending steps, the highest lit">
      <Box at={[-3.6, -0.9, 0]} size={[1.8, 1.8, 1]} />
      <Box at={[-1.2, -0.9, 0]} size={[1.8, 1.8, 2]} />
      <Lift>
        <Box at={[1.2, -0.9, 0]} size={[1.8, 1.8, 3]} lit />
      </Lift>
    </Frame>
  );
}

export const projectMarks = {
  auction: AuctionMark,
  lab: LabMark,
  degrees: DegreesMark,
  career: CareerMark,
} as const;

export type MarkName = keyof typeof projectMarks;

export function ProjectMark({ name }: { name: MarkName }) {
  const M = projectMarks[name];
  return <M />;
}
