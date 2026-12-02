import type { Metadata } from "next";
import { RecruiterCV } from "@/components/recruiter/RecruiterCV";
import { profile } from "@/data/profile";

export const metadata: Metadata = {
  title: "Recruiter Mode — CV",
  description: `${profile.name}, ${profile.title}. ${profile.summary}`,
  alternates: { canonical: "/recruiter" },
};

export default function RecruiterPage() {
  return <RecruiterCV />;
}
