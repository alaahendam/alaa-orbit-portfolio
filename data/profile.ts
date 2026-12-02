/**
 * ────────────────────────────────────────────────────────────────────────────
 *  ALL CV CONTENT LIVES HERE.
 *  Edit this file to update the game, the Ship's Log and Recruiter Mode at once.
 *  Nothing else in the codebase hard-codes career facts.
 * ────────────────────────────────────────────────────────────────────────────
 */

/** ✏️  EDIT ME — your GitHub profile URL. */
export const GITHUB_URL = "https://github.com/alaahendam";

/** ✏️  EDIT ME — drop your CV into /public with this name (or change the path). */
export const CV_PATH = "/cv.pdf";

/** Every scannable place in the system. Order = the order of the Ship's Log. */
export type FragmentId =
  | "education"
  | "air-defense"
  | "goplace"
  | "manaseer"
  | "portpro"
  | "asset"
  | "adfinis"
  | "skills"
  | "certifications";

export type FragmentCategory = "education" | "experience" | "skills" | "certifications";

/** Visual archetype — decides which procedural object renders in space. */
export type CelestialKind =
  | "star"
  | "fortress"
  | "lattice"
  | "belt"
  | "harbor"
  | "ring"
  | "crystal"
  | "nebula"
  | "derelict";

export interface Period {
  /** ISO-ish "YYYY-MM" */
  start: string;
  /** "YYYY-MM" or "present" */
  end: string;
  /** Human label shown in UI */
  label: string;
}

export interface Fragment {
  id: FragmentId;
  kind: CelestialKind;
  category: FragmentCategory;
  /** In-world name of the celestial object */
  codename: string;
  /** One-line lore shown while scanning */
  lore: string;
  /** Role / degree / section title */
  role: string;
  organization: string;
  location?: string;
  period?: Period;
  highlights: string[];
  tech: string[];
}

export interface SkillGroup {
  id: "frontend" | "backend" | "architecture" | "databases" | "ai";
  label: string;
  skills: { name: string; learning?: boolean }[];
}

export interface Certification {
  name: string;
  issuer?: string;
}

export interface Profile {
  name: string;
  title: string;
  tagline: string;
  summary: string;
  availability: string;
  email: string;
  links: { linkedin: string; github: string; cv: string };
  /** Production URL, used for canonical/OG metadata. Overridden on Vercel automatically. */
  siteUrl: string;
  fragments: Fragment[];
  skillGroups: SkillGroup[];
  certifications: Certification[];
}

export const skillGroups: SkillGroup[] = [
  {
    id: "frontend",
    label: "Frontend",
    skills: [
      { name: "React" },
      { name: "Next.js" },
      { name: "Angular" },
      { name: "TypeScript" },
      { name: "JavaScript" },
      { name: "Redux" },
      { name: "React Query" },
      { name: "SWR" },
      { name: "Jest" },
      { name: "Tailwind" },
      { name: "Sass" },
      { name: "WebSockets" },
      { name: "Socket.IO" },
      { name: "Pusher" },
    ],
  },
  {
    id: "backend",
    label: "Backend",
    skills: [
      { name: "Node.js" },
      { name: "NestJS" },
      { name: "Express" },
      { name: "REST APIs" },
      { name: "Prisma" },
      { name: "Java Spring Boot", learning: true },
      { name: "Go", learning: true },
    ],
  },
  {
    id: "architecture",
    label: "Architecture",
    skills: [
      { name: "Micro-frontends" },
      { name: "Component Libraries" },
      { name: "Design Patterns" },
      { name: "SOLID" },
      { name: "Performance" },
      { name: "Accessibility (WCAG)" },
    ],
  },
  {
    id: "databases",
    label: "Databases",
    skills: [{ name: "PostgreSQL" }, { name: "MySQL" }, { name: "MongoDB" }],
  },
  {
    id: "ai",
    label: "AI",
    skills: [
      { name: "Python" },
      { name: "TensorFlow" },
      { name: "Keras" },
      { name: "OpenCV" },
      { name: "NLP" },
    ],
  },
];

export const certifications: Certification[] = [
  { name: "Web Development", issuer: "FWD" },
  { name: "MLOps Specialization" },
  { name: "NLP Specialization" },
  { name: "TensorFlow: Advanced" },
];

export const fragments: Fragment[] = [
  {
    id: "education",
    kind: "star",
    category: "education",
    codename: "Mansoura Prime",
    lore: "The core star. Every orbit in this system started here.",
    role: "BSc Computer Science",
    organization: "Mansoura University",
    period: { start: "2017-09", end: "2021-07", label: "2017 – 2021" },
    highlights: [
      "Graduated Very Good with Honors.",
      "Graduation project graded Excellent.",
    ],
    tech: [],
  },
  {
    id: "air-defense",
    kind: "fortress",
    category: "experience",
    codename: "Air Defense Station",
    lore: "An armored moon. Radar dishes still sweep the dark.",
    role: "Air Defense Information Systems Branch",
    organization: "Egyptian Armed Forces",
    location: "Egypt",
    period: { start: "2021-11", end: "2023-09", label: "Nov 2021 – Sep 2023" },
    highlights: [
      "Used Redux and reusable components to make load times 30% faster.",
      "Built a POS system for automotive centers: 40% faster transactions plus service-history tracking.",
      "Shipped printable membership cards with QR codes.",
    ],
    tech: ["Redux"],
  },
  {
    id: "goplace",
    kind: "lattice",
    category: "experience",
    codename: "GoPlace Station",
    lore: "A lattice of tiles that keeps rearranging, like a live seating plan.",
    role: "React / Next.js Lead",
    organization: "GoPlace",
    location: "USA · Remote",
    period: { start: "2023-10", end: "2024-08", label: "Oct 2023 – Aug 2024" },
    highlights: [
      "Led React/Next.js development in a startup environment.",
      "Built real-time floor-plan reservations and seating.",
      "Improved load times by 30%.",
      "Applied clean code and design patterns that reduced bugs.",
      "Built backend report endpoints.",
    ],
    tech: ["React", "Next.js"],
  },
  {
    id: "manaseer",
    kind: "belt",
    category: "experience",
    codename: "Al Manaseer Belt",
    lore: "Twin asteroids bound by light. Nothing here moves alone.",
    role: "Frontend Lead (part-time)",
    organization: "Al Manaseer",
    location: "Dubai · Remote",
    period: { start: "2024-08", end: "2025-02", label: "Aug 2024 – Feb 2025" },
    highlights: [
      "Led the frontend and managed a cross-functional team across backend, UI/UX and QA.",
      "Turned complex requirements into clear, actionable tasks.",
    ],
    tech: [],
  },
  {
    id: "portpro",
    kind: "harbor",
    category: "experience",
    codename: "PortPro Harbor",
    lore: "A cargo world. Container ships hold their docking lanes.",
    role: "Frontend (React / Next.js)",
    organization: "PortPro SA",
    location: "Riyadh · Remote",
    period: { start: "2024-07", end: "2025-12", label: "Jul 2024 – Dec 2025" },
    highlights: [
      "Built the PortPro frontend from scratch in React/Next.js.",
      "Production logistics platform covering shipping and customs clearance.",
      "Built reusable components across the platform.",
    ],
    tech: ["React", "Next.js"],
  },
  {
    id: "asset",
    kind: "ring",
    category: "experience",
    codename: "ASSET Ring",
    lore: "Separate modules that snap into one ring. Micro-frontends, in orbit.",
    role: "Senior Frontend Engineer",
    organization: "ASSET Technology Group",
    period: { start: "2025-02", end: "2025-12", label: "Feb 2025 – Dec 2025" },
    highlights: [
      "Led the frontend on a React, Next.js and Redux micro-frontend architecture.",
      "Ran code reviews and made architecture recommendations.",
      "Focused on performance and scalability.",
    ],
    tech: ["React", "Next.js", "Redux", "Micro-frontends"],
  },
  {
    id: "adfinis",
    kind: "crystal",
    category: "experience",
    codename: "Adfinis Archive",
    lore: "A crystal library. Its shards are shared with every satellite portal.",
    role: "Senior Frontend Engineer",
    organization: "Adfinis",
    location: "Remote",
    period: { start: "2025-11", end: "2026-11", label: "Nov 2025 – Nov 2026" },
    highlights: [
      "Built enterprise Angular applications alongside React/Next.js.",
      "Architected a reusable Angular Shared Library adopted across multiple portals.",
      "Focused on accessibility, performance and maintainability in an Agile team.",
      "Expanding into Java Spring Boot and Go.",
    ],
    tech: ["Angular", "React", "Next.js"],
  },
  {
    id: "skills",
    kind: "nebula",
    category: "skills",
    codename: "Skill Nebula",
    lore: "Fly through. The dust remembers every tool it has touched.",
    role: "Skills",
    organization: "Toolchain",
    highlights: skillGroups.map(
      (g) => `${g.label}: ${g.skills.map((s) => s.name + (s.learning ? " (learning)" : "")).join(", ")}`,
    ),
    tech: [],
  },
  {
    id: "certifications",
    kind: "derelict",
    category: "certifications",
    codename: "Derelict Satellite",
    lore: "Tumbling, half-dead, still broadcasting its credentials.",
    role: "Certifications",
    organization: "Archive",
    highlights: certifications.map((c) => (c.issuer ? `${c.name} (${c.issuer})` : c.name)),
    tech: [],
  },
];

export const profile: Profile = {
  name: "Alaa Hendam",
  title: "Senior Frontend Engineer",
  tagline: "I build fast, accessible, scalable frontends: React, Next.js, Angular.",
  summary:
    "Senior Frontend Engineer building production React, Next.js and Angular platforms since 2021, from logistics and reservations to enterprise portals. I lead frontend teams, architect micro-frontends and shared component libraries, and care about performance and accessibility.",
  availability: "Available to join immediately",
  email: "alaa.hendam122@gmail.com",
  links: {
    linkedin: "https://www.linkedin.com/in/alaa-hendam-651b0b17a/",
    github: GITHUB_URL,
    cv: CV_PATH,
  },
  siteUrl: "https://alaa-orbit-portfolio.vercel.app",
  fragments,
  skillGroups,
  certifications,
};

export const experience = fragments.filter((f) => f.category === "experience");
export const education = fragments.filter((f) => f.category === "education");

/** Fragments needed to open the Signal Gate (black hole). */
export const GATE_THRESHOLD = 5;
