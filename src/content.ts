import type { FigureName } from "./components/figure";
import type { MarkName } from "./components/marks";

export const profile = {
  name: "Syed Shamsheya",
  role: "Full-Stack Developer & AI Systems Builder",
  summary:
    "Building real-time collaborative systems, full-stack web platforms, and agentic workflows.",
  availability: "Open to internships & full-time roles",
  email: "syedshamsheya26@gmail.com",
  links: {
    github: "https://github.com/Shamsheya",
    linkedin: "https://www.linkedin.com/in/syed-shamsheya-725087386/",
  },
};

export const skills: { group: string; items: string[] }[] = [
  { group: "Languages", items: ["Python", "TypeScript", "JavaScript", "Java", "C++", "SQL"] },
  { group: "Frontend", items: ["React", "Next.js", "Tailwind CSS", "Vite"] },
  {
    group: "Backend & Data",
    items: ["FastAPI", "Django", "Express.js", "MySQL", "SQLite", "Redis", "WebSockets"],
  },
  { group: "Tools & Cloud", items: ["Git", "GitHub", "Postman", "Vercel", "Railway", "Render"] },
];

export const projects: {
  title: string;
  description: string;
  stack: string[];
  figure: FigureName;
  mark: MarkName;
  figureLabel: string;
  github?: string;
  live?: string;
}[] = [
  {
    title: "Real-Time Collaborative Auction Engine",
    description:
      "Live bidding rooms where every client sees each bid the moment it lands, fanned out over WebSockets with Redis pub/sub as the single source of truth.",
    stack: ["FastAPI", "Upstash Redis", "WebSockets", "Next.js"],
    figure: "broadcast",
    mark: "auction",
    figureLabel: "A bid travels from one client to a central hub and fans out to every other client; point near a client to make it the bidder.",
    github: "#",
    live: "#",
  },
  {
    title: "Multi-Language Coding Lab & LMS Platform",
    description:
      "An interactive coding lab with in-browser editors across languages, course progress tracking and an LMS backbone for lessons and assessments.",
    stack: ["Next.js", "Prisma", "Tailwind CSS", "Vite"],
    figure: "terminal",
    mark: "lab",
    figureLabel: "An editor window; the line at the pointer's height slides out and brightens while a cursor blinks.",
    github: "#",
    live: "#",
  },
  {
    title: "Degrees — AI Graph & Pathfinding Visualizer",
    description:
      "Finds the shortest chain of connections between two people with breadth-first search, and visualises the frontier as it expands.",
    stack: ["Python", "BFS", "Graph Search"],
    figure: "frontier",
    mark: "degrees",
    figureLabel: "A breadth-first search spreading across a graph to the node under the pointer, then tracing the shortest path.",
    github: "#",
  },
  {
    title: "CareerCraft & Web Platforms",
    description:
      "Responsive career-guidance and marketing sites built from hand-written HTML, CSS and JavaScript, tuned for every viewport.",
    stack: ["HTML", "CSS", "JavaScript", "Responsive UI"],
    figure: "reflow",
    mark: "career",
    figureLabel: "A wireframe page whose viewport resizes with the pointer, reflowing between three, two and one column.",
    github: "#",
    live: "#",
  },
];

export const experience = [
  {
    role: "Student Developer & Tester",
    org: "LumoraSpace",
    detail: "LMS & web platform engineering",
  },
  {
    role: "Data Science & Data Engineering Trainee",
    org: "SkillDzire",
    detail: "Data pipelines, analysis and modelling",
  },
];

export const certifications = [
  { name: "Agentic AI Foundations Associate", issuer: "Oracle" },
  { name: "CS50P — Introduction to Programming with Python", issuer: "Harvard" },
  { name: "CS50x — Introduction to Computer Science", issuer: "Harvard" },
  { name: "Software Engineering Intern Certificate", issuer: "HackerRank" },
];

// Cards for the index-tray figure in the Experience section.
export const trayCards = [
  ...experience.map((e) => ({ tab: "EXP", title: e.org, sub: e.role })),
  ...certifications.map((c) => ({ tab: "CERT", title: c.issuer, sub: c.name.split(" — ")[0] })),
];
