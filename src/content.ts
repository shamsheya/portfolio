import type { FigureName } from "./components/figure";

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
  figureLabel: string;
  github?: string;
  live?: string;
}[] = [
  {
    title: "Real-Time Collaborative Auction Engine",
    description:
      "Live bidding rooms where every client sees each bid the moment it lands, fanned out over WebSockets with Redis pub/sub as the single source of truth.",
    stack: ["FastAPI", "Upstash Redis", "WebSockets", "Next.js"],
    figure: "relay",
    figureLabel: "A hub with branching tiles; the path to the hovered tile lights hop by hop, like a bid relayed to clients.",
    github: "#",
    live: "#",
  },
  {
    title: "Multi-Language Coding Lab & LMS Platform",
    description:
      "An interactive coding lab with in-browser editors across languages, course progress tracking and an LMS backbone for lessons and assessments.",
    stack: ["Next.js", "Prisma", "Tailwind CSS", "Vite"],
    figure: "terminal",
    figureLabel: "A terminal window whose rows lift as the pointer scrolls through its history.",
    github: "#",
    live: "#",
  },
  {
    title: "Degrees — AI Graph & Pathfinding Visualizer",
    description:
      "Finds the shortest chain of connections between two people with breadth-first search, and visualises the frontier as it expands.",
    stack: ["Python", "BFS", "Graph Search"],
    figure: "branches",
    figureLabel: "A commit graph; the hovered node rises and its whole ancestor path follows.",
    github: "#",
  },
  {
    title: "CareerCraft & Web Platforms",
    description:
      "Responsive career-guidance and marketing sites built from hand-written HTML, CSS and JavaScript, tuned for every viewport.",
    stack: ["HTML", "CSS", "JavaScript", "Responsive UI"],
    figure: "exploded",
    figureLabel: "An app window in four layers that separate as the pointer moves across.",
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
