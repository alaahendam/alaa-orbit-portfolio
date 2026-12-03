/**
 * ────────────────────────────────────────────────────────────────────────────
 *  ALL CV CONTENT LIVES HERE.
 *  Edit this file to update the game, the Ship's Log and Recruiter Mode at once.
 *  Nothing else in the codebase hard-codes career facts.
 *  Source of truth: public/Alaa_Hendam_CV.pdf (keep the two in sync).
 * ────────────────────────────────────────────────────────────────────────────
 */

/** ✏️  EDIT ME — your GitHub profile URL. */
export const GITHUB_URL = "https://github.com/alaahendam";

/** ✏️  EDIT ME — the CV file in /public (served for "Download CV"). */
export const CV_PATH = "/Alaa_Hendam_CV.pdf";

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
  /** Base location and work preference, as on the CV header. */
  location: string;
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
      { name: "HTML5" },
      { name: "CSS3" },
      { name: "Redux" },
      { name: "React Query" },
      { name: "SWR" },
      { name: "Jest" },
      { name: "Tailwind CSS" },
      { name: "Sass" },
      { name: "Bootstrap" },
      { name: "Flowbite" },
      { name: "WebSockets" },
      { name: "Socket.IO" },
      { name: "Pusher" },
      { name: "Axios" },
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
    label: "Architecture & Engineering",
    skills: [
      { name: "Micro-Frontends" },
      { name: "Component Libraries" },
      { name: "Design Patterns" },
      { name: "SOLID" },
      { name: "OOP" },
      { name: "Performance Optimization" },
      { name: "Accessibility (WCAG)" },
      { name: "Git" },
      { name: "Agile/Scrum" },
    ],
  },
  {
    id: "databases",
    label: "Databases",
    skills: [{ name: "PostgreSQL" }, { name: "MySQL" }, { name: "MongoDB" }],
  },
  {
    id: "ai",
    label: "AI & Machine Learning",
    skills: [
      { name: "Claude" },
      { name: "Claude Code" },
      { name: "ChatGPT" },
      { name: "GitHub Copilot" },
      { name: "Cursor" },
      { name: "Prompt Engineering" },
      { name: "AI-Assisted Development" },
      { name: "Python" },
      { name: "TensorFlow" },
      { name: "Keras" },
      { name: "OpenCV" },
      { name: "NLP" },
    ],
  },
];

export const certifications: Certification[] = [
  { name: "Web Development Professional", issuer: "Udacity" },
  { name: "MLOps Specialization", issuer: "DeepLearning.AI" },
  { name: "NLP Specialization", issuer: "DeepLearning.AI" },
  { name: "TensorFlow: Advanced", issuer: "DeepLearning.AI" },
];

export const fragments: Fragment[] = [
  {
    id: "education",
    kind: "star",
    category: "education",
    codename: "Mansoura Prime",
    lore: "The core star. Every orbit in this system started here.",
    role: "BSc in Computer Science",
    organization: "Mansoura University",
    location: "Mansoura, Egypt",
    period: { start: "2017-09", end: "2021-08", label: "Sep 2017 – Aug 2021" },
    highlights: [
      "Grade: Very Good with Honors.",
      "Graduation Project: Excellent.",
    ],
    tech: [],
  },
  {
    id: "air-defense",
    kind: "fortress",
    category: "experience",
    codename: "Air Defense Station",
    lore: "An armored moon. Radar dishes still sweep the dark.",
    role: "Software Engineer · Air Defense Information Systems Branch",
    organization: "Egyptian Armed Forces",
    location: "Cairo, Egypt",
    period: { start: "2021-11", end: "2023-09", label: "Nov 2021 – Sep 2023" },
    highlights: [
      "Reduced web app load times by 30% by refactoring state management with Redux and building reusable components.",
      "Developed a tailored POS system for automotive centers, increasing transaction speed by 40% and improving service history tracking accuracy.",
      "Built a membership card system with printable QR-coded cards.",
    ],
    tech: ["Redux"],
  },
  {
    id: "goplace",
    kind: "lattice",
    category: "experience",
    codename: "GoPlace Station",
    lore: "A lattice of tiles that keeps rearranging, like a live seating plan.",
    role: "Frontend Software Engineer",
    organization: "GoPlace",
    location: "USA · Remote",
    period: { start: "2023-10", end: "2024-08", label: "Oct 2023 – Aug 2024" },
    highlights: [
      "Led the React and Next.js implementation of the platform's web interface, improving usability.",
      "Owned the frontend lifecycle at an early-stage startup, from planning to release.",
      "Applied clean code principles and design patterns, reducing recurring bugs.",
      "Built floor plan features for real-time reservations and seating visualization.",
      "Optimized application performance, achieving 30% faster load times.",
      "Built backend reporting endpoints and worked with the backend team to improve API integrations.",
    ],
    tech: ["React", "Next.js"],
  },
  {
    id: "manaseer",
    kind: "belt",
    category: "experience",
    codename: "Al Manaseer Belt",
    lore: "Twin asteroids bound by light. Nothing here moves alone.",
    role: "Software Engineer (Part-time)",
    organization: "Al Manaseer",
    location: "Dubai · Remote",
    period: { start: "2024-08", end: "2025-02", label: "Aug 2024 – Feb 2025" },
    highlights: [
      "Led frontend development and managed a cross-functional team covering backend, UI/UX, and QA.",
      "Turned business requirements into clear technical tasks and sprint plans for the whole team.",
      "Coordinated between departments to align priorities and keep delivery on track.",
    ],
    tech: [],
  },
  {
    id: "portpro",
    kind: "harbor",
    category: "experience",
    codename: "PortPro Harbor",
    lore: "A cargo world. Container ships hold their docking lanes.",
    role: "Frontend Software Engineer",
    organization: "PortPro SA",
    location: "Riyadh · Remote",
    period: { start: "2024-07", end: "2025-12", label: "Jul 2024 – Dec 2025" },
    highlights: [
      "Built the PortPro frontend from scratch with React and Next.js, delivering a production-ready platform for logistics operations.",
      "Developed a library of reusable frontend components used across the platform, improving performance and user experience.",
      "Delivered features for shipping and customs clearance workflows, working closely with domain experts.",
      "Full-time until Feb 2025, then continued as a freelancer through Dec 2025.",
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
      "Built and maintained scalable web applications with React, Next.js, and Redux using a micro-frontend architecture.",
      "Led frontend development, providing technical guidance, code reviews, and architecture decisions for the team.",
      "Improved load performance and scalability through code splitting, lazy loading, and rendering optimizations.",
    ],
    tech: ["React", "Next.js", "Redux", "Micro-Frontends"],
  },
  {
    id: "adfinis",
    kind: "crystal",
    category: "experience",
    codename: "Adfinis Archive",
    lore: "A crystal library. Its shards are shared with every satellite portal.",
    role: "Software Engineer",
    organization: "Adfinis",
    location: "Remote",
    period: { start: "2025-11", end: "2026-11", label: "Nov 2025 – Nov 2026" },
    highlights: [
      "Developed enterprise web applications in Angular and contributed to React and Next.js projects.",
      "Architected a reusable Angular shared library adopted across multiple portals, reducing duplicated UI code and speeding up feature delivery.",
      "Improved accessibility (WCAG), performance, and code maintainability across client applications.",
      "Worked in Agile teams and contributed to backend services in Java Spring Boot and Go.",
    ],
    tech: ["Angular", "React", "Next.js", "Java Spring Boot", "Go"],
  },
  {
    id: "skills",
    kind: "nebula",
    category: "skills",
    codename: "Skill Nebula",
    lore: "Fly through. The dust remembers every tool it has touched.",
    role: "Technical Skills",
    organization: "Toolchain",
    highlights: skillGroups.map(
      (g) => `${g.label}: ${g.skills.map((s) => s.name + (s.learning ? " (basic)" : "")).join(", ")}`,
    ),
    tech: [],
  },
  {
    id: "certifications",
    kind: "derelict",
    category: "certifications",
    codename: "Derelict Satellite",
    lore: "Tumbling, half-dead, still broadcasting its credentials.",
    role: "Certifications & Courses",
    organization: "Archive",
    highlights: certifications.map((c) => (c.issuer ? `${c.name} (${c.issuer})` : c.name)),
    tech: [],
  },
];

export const profile: Profile = {
  name: "Alaa Hendam",
  title: "Senior Frontend Engineer",
  tagline: "I build scalable, high-performance web apps with React, Next.js, Angular and TypeScript.",
  summary:
    "Senior Frontend Engineer with 5+ years of experience building scalable, high-performance web applications with React, Next.js, Angular, and TypeScript. Experienced in frontend architecture, micro-frontends, and reusable component libraries shared across multiple products, delivering enterprise applications from concept to production. Strong focus on performance optimization, accessibility (WCAG), and maintainable code. Comfortable leading frontend teams, reviewing code, and contributing to backend work with Node.js and NestJS.",
  availability: "Available to join immediately",
  location: "Cairo, Egypt · Remote · Open to relocation (visa sponsorship)",
  email: "alaa.hendam122@gmail.com",
  links: {
    linkedin: "https://www.linkedin.com/in/alaa-hendam-651b0b17a/",
    github: GITHUB_URL,
    cv: CV_PATH,
  },
  siteUrl: "https://alaa-portfolio-two.vercel.app",
  fragments,
  skillGroups,
  certifications,
};

export const experience = fragments.filter((f) => f.category === "experience");
export const education = fragments.filter((f) => f.category === "education");

/** Fragments needed to open the Signal Gate (black hole). */
export const GATE_THRESHOLD = 5;
