import type { ReactNode } from "react";
import {
  CopyEmail,
  IntensityProvider,
  IntensitySlider,
  ThemeToggle,
} from "@/components/controls";
import { Figure } from "@/components/figure";
import { TechIcon } from "@/components/icons";
import { ProjectMark } from "@/components/marks";
import { certifications, experience, profile, projects, skills, trayCards } from "@/content";

// Full-width layout: content runs edge to edge with generous side padding.
const container = "w-full px-5 sm:px-8 lg:px-12 xl:px-16";
// Keeps a 5:4 figure no taller than the viewport (minus header + caption).
const fitScreen = "w-full md:justify-self-end md:max-w-[calc((100svh-8rem)*1.25)]";

function SectionHead({ index, title, note }: { index: string; title: string; note?: string }) {
  return (
    <div className="mb-10 flex items-baseline justify-between gap-6 border-b border-lo pb-3">
      <h2 className="flex items-baseline gap-4 text-sm font-medium tracking-tight">
        <span className="font-mono text-[11px] text-edge">{index}</span>
        {title}
      </h2>
      {note && <span className="font-mono text-[11px] text-edge">{note}</span>}
    </div>
  );
}

function TextLink({ href, children }: { href: string; children: ReactNode }) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="font-mono text-xs text-edge underline decoration-mid underline-offset-4 transition-colors hover:text-hi hover:decoration-hi"
    >
      {children}
    </a>
  );
}

export default function Home() {
  return (
    <IntensityProvider>
      {/* ---------- Header ---------- */}
      <header className="sticky top-0 z-10 border-b border-lo bg-plate/85 backdrop-blur-sm">
        <div className={`${container} flex h-12 items-center justify-between gap-4`}>
          <a href="#top" className="font-mono text-xs tracking-tight">
            syed<span className="text-edge">.shamsheya</span>
          </a>
          <nav className="hidden gap-6 font-mono text-[11px] uppercase tracking-wider text-edge md:flex">
            <a href="#stack" className="hover:text-hi">Stack</a>
            <a href="#work" className="hover:text-hi">Work</a>
            <a href="#log" className="hover:text-hi">Log</a>
            <a href="#contact" className="hover:text-hi">Contact</a>
          </nav>
          <div className="flex items-center gap-4">
            <IntensitySlider />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* ---------- 00 Hero ---------- */}
        <section className={`${container} grid items-center gap-12 py-16 md:min-h-[calc(100svh-3rem)] md:grid-cols-[5fr_6fr] md:py-12`}>
          <div className="flex flex-col gap-7">
            <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-edge">
              <span className="relative inline-block size-1.5 bg-hi" aria-hidden="true" />
              {profile.availability}
            </p>
            <div className="flex flex-col gap-3">
              <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">{profile.name}</h1>
              <p className="text-lg text-edge">{profile.role}</p>
            </div>
            <p className="max-w-md leading-relaxed text-edge">{profile.summary}</p>
            <div className="flex flex-wrap gap-5">
              <TextLink href="#work">Selected work ↓</TextLink>
              <TextLink href={profile.links.github}>GitHub ↗</TextLink>
              <TextLink href={profile.links.linkedin}>LinkedIn ↗</TextLink>
            </div>
          </div>
          <figure className={`${fitScreen} border border-lo`}>
            <Figure
              name="penguin"
              label="A cute chibi character in a penguin hoodie. Her eyes follow the pointer; bring it close and she smiles, blushes and waves."
            />
            <figcaption className="flex justify-between border-t border-lo px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-edge">
              <span>fig. 00 — penguin</span>
              <span>say hi</span>
            </figcaption>
          </figure>
        </section>

        {/* ---------- 01 Stack ---------- */}
        <section id="stack" className={`${container} scroll-mt-16 py-16`}>
          <SectionHead index="01" title="Skills & Stack" note={`${skills.reduce((n, s) => n + s.items.length, 0)} entries`} />
          <div className="grid gap-12 md:grid-cols-2">
            <figure className="order-2 w-full border border-lo md:order-1 md:max-w-[calc((100svh-8rem)*1.25)]">
              <Figure
                name="schematic"
                label="A signal-flow schematic of the stack: languages feed UI, API and storage blocks that ship to the cloud; pointing at a block lights its wires."
              />
              <figcaption className="border-t border-lo px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-edge">
                fig. 01 — signal flow
              </figcaption>
            </figure>
            <dl className="order-1 flex flex-col md:order-2">
              {skills.map((s, i) => (
                <div key={s.group} className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-b border-lo py-4 first:pt-0">
                  <span className="font-mono text-[11px] text-edge">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <dt className="mb-2 text-sm">{s.group}</dt>
                    <dd>
                      <ul className="grid grid-cols-2 gap-px border border-lo bg-lo sm:grid-cols-3">
                        {s.items.map((it) => (
                          <li
                            key={it}
                            className="flex items-center gap-2.5 bg-plate px-3 py-2.5 font-mono text-xs text-edge transition-colors hover:text-hi"
                          >
                            <TechIcon name={it} className="size-[18px]" />
                            {it}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ---------- 02 Work ---------- */}
        <section id="work" className={`${container} scroll-mt-16 py-16`}>
          <SectionHead index="02" title="Selected Work" note={`${projects.length} projects`} />
          <div className="grid gap-px border border-mid bg-mid md:grid-cols-2 2xl:grid-cols-4">
            {projects.map((p, i) => (
              <article key={p.title} className="group flex flex-col bg-plate">
                <div className="border-b border-lo">
                  <Figure name={p.figure} label={p.figureLabel} />
                </div>
                <div className="flex flex-1 flex-col gap-4 p-6">
                  <div className="flex items-center gap-4">
                    <ProjectMark name={p.mark} />
                    <div className="flex flex-col gap-1">
                      <span className="font-mono text-[11px] text-edge">P.{String(i + 1).padStart(2, "0")}</span>
                      <h3 className="font-medium tracking-tight">{p.title}</h3>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-edge">{p.description}</p>
                  <ul className="mt-auto flex flex-wrap gap-2" aria-label="Stack">
                    {p.stack.map((t) => (
                      <li
                        key={t}
                        className="flex items-center gap-1.5 border border-lo px-2 py-1 font-mono text-[10px] text-edge"
                      >
                        <TechIcon name={t} className="size-3.5" />
                        {t}
                      </li>
                    ))}
                  </ul>
                  <div className="flex gap-5 border-t border-lo pt-4">
                    {p.github && <TextLink href={p.github}>GitHub ↗</TextLink>}
                    {p.live && <TextLink href={p.live}>Live ↗</TextLink>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ---------- 03 Log ---------- */}
        <section id="log" className={`${container} scroll-mt-16 py-16`}>
          <SectionHead index="03" title="Experience & Credentials" />
          <div className="grid gap-12 md:grid-cols-[6fr_5fr]">
            <div className="flex flex-col gap-12">
              <div>
                <h3 className="mb-3 font-mono text-[11px] uppercase tracking-wider text-edge">Experience</h3>
                <ol>
                  {experience.map((e) => (
                    <li key={e.role} className="flex flex-col gap-1 border-t border-lo py-4 sm:flex-row sm:justify-between sm:gap-6">
                      <div>
                        <p className="text-sm">{e.role}</p>
                        <p className="text-sm text-edge">{e.detail}</p>
                      </div>
                      <span className="font-mono text-xs text-edge">{e.org}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <h3 className="mb-3 font-mono text-[11px] uppercase tracking-wider text-edge">Certifications</h3>
                <ol>
                  {certifications.map((c, i) => (
                    <li key={c.name} className="grid grid-cols-[2.5rem_1fr_auto] gap-x-4 border-t border-lo py-3 text-sm">
                      <span className="font-mono text-[11px] text-edge">C.{String(i + 1).padStart(2, "0")}</span>
                      <span>{c.name}</span>
                      <span className="font-mono text-xs text-edge">{c.issuer}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            <figure className={`${fitScreen} self-start border border-lo`}>
              <Figure
                name="tray"
                data={trayCards}
                label="Index tray of experience and credentials. Point at a card, or focus here and use the arrow keys, to lift it."
              />
              <figcaption className="border-t border-lo px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-edge">
                fig. 03 — index tray · ← → to browse
              </figcaption>
            </figure>
          </div>
        </section>
      </main>

      {/* ---------- 04 Contact / footer ---------- */}
      <footer id="contact" className="scroll-mt-16 border-t border-mid">
        <div className={`${container} grid items-center gap-12 py-16 md:grid-cols-2`}>
          <div className="flex flex-col gap-6">
            <span className="font-mono text-[11px] text-edge">04 — Contact</span>
            <p className="max-w-sm text-2xl font-medium tracking-tight">
              Currently seeking opportunities.{" "}
              <span className="text-edge">
                I&apos;m looking for internships and entry-level roles where I can build real products and keep
                learning.
              </span>
            </p>
            <CopyEmail email={profile.email} />
            <div className="flex gap-5">
              <TextLink href={profile.links.github}>GitHub ↗</TextLink>
              <TextLink href={profile.links.linkedin}>LinkedIn ↗</TextLink>
              <TextLink href={`mailto:${profile.email}`}>Email ↗</TextLink>
            </div>
          </div>
          <div className="w-full max-w-md md:justify-self-end">
            <Figure
              name="carrier"
              label="An oscilloscope trace; moving across changes its frequency and moving up or down changes its amplitude."
            />
          </div>
        </div>
        <div className={`${container} flex justify-between border-t border-lo py-4 font-mono text-[10px] uppercase tracking-wider text-edge`}>
          <span>© 2026 {profile.name}</span>
          <span>Designed &amp; built from scratch</span>
        </div>
      </footer>
    </IntensityProvider>
  );
}
