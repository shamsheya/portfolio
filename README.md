# Syed Shamsheya — Portfolio

Full-Stack Developer & AI Systems Builder. A minimalist, hairline-style developer portfolio with original, pointer-reactive canvas figures.

**Live:** https://portfolio-psi-five-pllfdy0f3w.vercel.app

**Stack:** Next.js (App Router) · TypeScript · Tailwind CSS · HTML5 Canvas

## Features

- Dark / light theme driven by six `--hairline-*` CSS tokens, saved per visitor
- Six original interactive figures, written from scratch in `src/components/sketches.ts`: penguin-hoodie character, signal-flow schematic, index-card tray, pub/sub broadcast, editor and responsive reflow
- Contact panel with a quick-note form and a steerable SVG signal beacon (notes are delivered by FormSubmit; change `formEndpoint` in `src/content.ts`)
- Outline tech logos and isometric project marks
- Page-wide `intensity` slider that tunes every figure in real time
- Keyboard navigation, `prefers-reduced-motion` support, single-column mobile layout

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Content lives in `src/content.ts`.

## Contact

- GitHub: [Shamsheya](https://github.com/Shamsheya)
- LinkedIn: [syed-shamsheya](https://www.linkedin.com/in/syed-shamsheya-725087386/)
- Email: syedshamsheya26@gmail.com
