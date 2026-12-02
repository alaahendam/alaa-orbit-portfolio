import type { Metadata } from "next";
import { RecruiterCV } from "@/components/recruiter/RecruiterCV";
import { profile } from "@/data/profile";

export const metadata: Metadata = {
  title: "Recruiter Mode — CV",
  description: `${profile.name}, ${profile.title}. ${profile.summary}`,
  alternates: { canonical: "/recruiter" },
};

/** schema.org Person, so search engines can attach the CV to the name. */
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  jobTitle: profile.title,
  email: `mailto:${profile.email}`,
  sameAs: [profile.links.linkedin, profile.links.github],
  alumniOf: { "@type": "CollegeOrUniversity", name: "Mansoura University" },
  knowsAbout: profile.skillGroups.flatMap((g) => g.skills.map((s) => s.name)),
};

export default function RecruiterPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // static, trusted data from data/profile.ts; escape "<" defensively
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }}
      />
      <RecruiterCV />
    </>
  );
}
