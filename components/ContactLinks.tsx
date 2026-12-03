import { profile } from "@/data/profile";

type Variant = "row" | "stack";

interface ContactLinksProps {
  variant?: Variant;
  className?: string;
}

const base =
  "group inline-flex items-center gap-3 border px-4 py-3 font-mono text-sm uppercase tracking-[0.14em] transition-colors";

/** Contact actions shared by Recruiter Mode and the in-game ending screen. */
export function ContactLinks({ variant = "row", className = "" }: ContactLinksProps) {
  const layout = variant === "row" ? "flex flex-wrap gap-3" : "grid gap-3";
  return (
    <ul className={`${layout} ${className}`} aria-label="Contact">
      <li>
        <a
          href={`mailto:${profile.email}`}
          className={`${base} border-signal bg-signal text-ink hover:bg-bone hover:border-bone`}
        >
          <span aria-hidden="true">✉</span>
          <span className="normal-case tracking-normal">{profile.email}</span>
        </a>
      </li>
      <li>
        <a
          href={profile.links.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          className={`${base} border-line text-bone hover:border-holo hover:text-holo`}
        >
          <span aria-hidden="true">in</span> LinkedIn
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </li>
      <li>
        <a
          href={profile.links.github}
          target="_blank"
          rel="noopener noreferrer"
          className={`${base} border-line text-bone hover:border-holo hover:text-holo`}
        >
          <span aria-hidden="true">{"</>"}</span> GitHub
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </li>
      <li>
        <a
          href={profile.links.cv}
          download="Alaa_Hendam_CV.pdf"
          className={`${base} border-line text-bone hover:border-signal hover:text-signal`}
        >
          <span aria-hidden="true">↓</span> Download CV
        </a>
      </li>
    </ul>
  );
}
