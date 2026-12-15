// Server component: brand paths are resolved at build time, so none of
// simple-icons ships to the browser. Every glyph is drawn as a hairline
// outline (no fill) in currentColor at the shared --hairline-stroke width.
import {
  siCplusplus,
  siCss,
  siDjango,
  siExpress,
  siFastapi,
  siGit,
  siGithub,
  siHtml5,
  siJavascript,
  siMysql,
  siNextdotjs,
  siOpenjdk,
  siPostman,
  siPrisma,
  siPython,
  siRailway,
  siReact,
  siRedis,
  siRender,
  siSqlite,
  siTailwindcss,
  siTypescript,
  siUpstash,
  siVercel,
  siVite,
} from "simple-icons";

const brand: Record<string, { path: string }> = {
  Python: siPython,
  TypeScript: siTypescript,
  JavaScript: siJavascript,
  Java: siOpenjdk,
  "C++": siCplusplus,
  React: siReact,
  "Next.js": siNextdotjs,
  "Tailwind CSS": siTailwindcss,
  Vite: siVite,
  FastAPI: siFastapi,
  Django: siDjango,
  "Express.js": siExpress,
  MySQL: siMysql,
  SQLite: siSqlite,
  Redis: siRedis,
  "Upstash Redis": siUpstash,
  Git: siGit,
  GitHub: siGithub,
  Postman: siPostman,
  Vercel: siVercel,
  Railway: siRailway,
  Render: siRender,
  Prisma: siPrisma,
  HTML: siHtml5,
  CSS: siCss,
};

// Hand-drawn hairline glyphs for things without a brand mark.
const custom: Record<string, string> = {
  // database cylinder
  SQL: "M5 6c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5-3.1-2.5-7-2.5S5 4.6 5 6v12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5",
  // two opposed arrows: full-duplex
  WebSockets: "M4 9h15m-3.5-3.5L19 9l-3.5 3.5M20 15H5m3.5-3.5L5 15l3.5 3.5",
  // tree explored level by level
  BFS: "M12 4.5v4M12 8.5 6.5 14m5.5-5.5 5.5 5.5M6.5 14v5m11-5v5M10.6 3.1a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0-2.8 0",
  "Graph Search":
    "M4.4 6a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0M16.4 6a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0M4.4 18a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0M16.4 18a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0M7.6 6h8.8M6 7.6v8.8M7.2 7.2l9.6 9.6M18 7.6v8.8",
  // desktop + phone
  "Responsive UI": "M2.5 5h14v9.5h-14zM7 18.5h5M9.5 14.5v4M16 9h5.5v11H16zM18.2 18h1.1",
};

const strokeStyle = {
  strokeWidth: "calc(var(--hairline-stroke) * 1px)",
} as const;

export function TechIcon({ name, className = "size-4" }: { name: string; className?: string }) {
  const d = brand[name]?.path ?? custom[name];
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
      style={strokeStyle}
    >
      {d ? (
        <path d={d} vectorEffect="non-scaling-stroke" />
      ) : (
        <rect x="6" y="6" width="12" height="12" vectorEffect="non-scaling-stroke" />
      )}
    </svg>
  );
}
