import Link from "next/link";
import { ContactLinks } from "@/components/ContactLinks";
import { certifications, education, experience, profile, skillGroups } from "@/data/profile";
import type { Fragment } from "@/data/profile";

function SectionHeading({ id, index, children }: { id: string; index: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="mb-6 flex items-baseline gap-4 font-display text-2xl font-semibold uppercase tracking-[0.12em] text-bone">
      <span className="font-mono text-xs tracking-[0.2em] text-signal" aria-hidden="true">
        {index}
      </span>
      {children}
    </h2>
  );
}

function Entry({ item, index }: { item: Fragment; index: number }) {
  return (
    <li className="relative pl-8">
      {/* timeline node */}
      <span aria-hidden="true" className="absolute left-0 top-2 h-3 w-3 rotate-45 border border-signal bg-ink" />
      <article className="frame bg-ink-2/70 p-5 sm:p-6">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.22em] text-holo">
          Fragment {String(index).padStart(2, "0")} · {item.codename}
        </p>
        <header className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
          <h3 className="font-display text-xl font-semibold text-bone">
            {item.organization}
            <span className="block text-base font-medium text-signal">{item.role}</span>
          </h3>
          {item.period && (
            <p className="shrink-0 font-mono text-sm text-dust">
              <time dateTime={item.period.start}>{item.period.label}</time>
            </p>
          )}
        </header>
        {item.location && <p className="mt-1 font-mono text-xs uppercase tracking-[0.14em] text-dust">{item.location}</p>}
        <ul className="mt-4 space-y-2 text-[15px] leading-relaxed text-bone/90">
          {item.highlights.map((h) => (
            <li key={h} className="flex gap-3">
              <span aria-hidden="true" className="mt-[0.55em] h-px w-3 shrink-0 bg-signal" />
              <span>{h}</span>
            </li>
          ))}
        </ul>
        {item.tech.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Technologies">
            {item.tech.map((t) => (
              <li key={t} className="border border-line px-2 py-0.5 font-mono text-xs text-holo">
                {t}
              </li>
            ))}
          </ul>
        )}
      </article>
    </li>
  );
}

/** The full CV as a fast, accessible, server-rendered page. */
export function RecruiterCV() {
  const newestFirst = [...experience].reverse();
  return (
    <div className="relative min-h-dvh bg-ink text-bone">
      <div aria-hidden="true" className="scanlines pointer-events-none fixed inset-0" />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-signal focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-line bg-ink/90 backdrop-blur">
        <nav aria-label="Primary" className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-dust">
            <span className="text-signal">Last Signal</span> {"//"} Recruiter mode
          </p>
          <Link
            href="/"
            className="border border-signal px-3 py-1.5 font-mono text-xs uppercase tracking-[0.18em] text-signal transition-colors hover:bg-signal hover:text-ink"
          >
            ▶ Play the game
          </Link>
        </nav>
      </header>

      <main id="main" className="relative mx-auto max-w-6xl px-5 pb-24 pt-14 sm:pt-20">
        {/* Hero */}
        <section aria-labelledby="name" className="mb-20">
          <p className="mb-4 inline-flex items-center gap-2 border border-holo/40 px-3 py-1 font-mono text-xs uppercase tracking-[0.2em] text-holo">
            <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-holo" />
            {profile.availability}
          </p>
          <h1 id="name" className="chroma font-display text-5xl font-bold uppercase leading-[0.95] tracking-[0.04em] sm:text-7xl">
            {profile.name}
          </h1>
          <p className="mt-3 font-display text-2xl font-medium text-signal sm:text-3xl">{profile.title}</p>
          <p className="mt-3 font-mono text-xs uppercase tracking-[0.16em] text-dust">{profile.location}</p>
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-bone/90">{profile.summary}</p>
          <ContactLinks className="mt-8" />
        </section>

        <div className="grid gap-16 lg:grid-cols-[1fr_320px]">
          <div className="space-y-20">
            <section aria-labelledby="experience">
              <SectionHeading id="experience" index="01">
                Experience
              </SectionHeading>
              <ol className="relative space-y-6 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-line">
                {newestFirst.map((item) => (
                  <Entry key={item.id} item={item} index={profile.fragments.indexOf(item) + 1} />
                ))}
              </ol>
            </section>

            <section aria-labelledby="education">
              <SectionHeading id="education" index="02">
                Education
              </SectionHeading>
              <ol className="space-y-6">
                {education.map((item) => (
                  <Entry key={item.id} item={item} index={profile.fragments.indexOf(item) + 1} />
                ))}
              </ol>
            </section>
          </div>

          <aside className="space-y-14 lg:sticky lg:top-20 lg:self-start" aria-label="Skills and certifications">
            <section aria-labelledby="skills">
              <SectionHeading id="skills" index="03">
                Skills
              </SectionHeading>
              <dl className="space-y-5">
                {skillGroups.map((g) => (
                  <div key={g.id}>
                    <dt className="mb-2 font-mono text-xs uppercase tracking-[0.2em] text-signal">{g.label}</dt>
                    <dd>
                      <ul className="flex flex-wrap gap-1.5">
                        {g.skills.map((s) => (
                          <li key={s.name} className="border border-line px-2 py-0.5 font-mono text-xs text-bone/90">
                            {s.name}
                            {s.learning && <span className="text-dust"> · basic</span>}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="certifications">
              <SectionHeading id="certifications" index="04">
                Certifications
              </SectionHeading>
              <ul className="space-y-2">
                {certifications.map((c) => (
                  <li key={c.name} className="flex gap-3 text-[15px]">
                    <span aria-hidden="true" className="text-holo">◆</span>
                    <span>
                      {c.name}
                      {c.issuer && <span className="text-dust"> · {c.issuer}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>

        <section aria-labelledby="contact" className="frame mt-24 bg-ink-2/70 p-6 sm:p-10">
          <p className="mb-2 font-mono text-xs uppercase tracking-[0.24em] text-holo">Signal decoded</p>
          <h2 id="contact" className="font-display text-3xl font-semibold uppercase tracking-[0.08em] sm:text-4xl">
            Let&apos;s talk
          </h2>
          <p className="mt-3 text-bone/90">{profile.availability}. The fastest channel is email.</p>
          <ContactLinks className="mt-6" />
        </section>
      </main>

      <footer className="border-t border-line py-6 text-center font-mono text-xs text-dust">
        © {profile.name} · Built as a playable signal ·{" "}
        <Link href="/" className="text-signal underline-offset-4 hover:underline">
          play it
        </Link>
      </footer>
    </div>
  );
}
