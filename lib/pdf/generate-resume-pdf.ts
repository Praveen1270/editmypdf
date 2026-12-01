import { readBackup } from "../resume/model";
import { renderResume } from "../resume/pdf";

export type Experience = {
  title: string;
  company: string;
  start: string;
  end: string;
  bullets: string[];
};

export type Education = {
  degree: string;
  school: string;
  year: string;
};

export type Project = {
  name: string;
  desc: string;
  tech: string;
};

export type ResumeData = {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  links: string;
  summary: string;
  experience: Experience[];
  education: Education[];
  projects: Project[];
  skills: string;
};

export type ResumeTemplate = "Classic" | "Modern" | "Sidebar" | "Academic CV";

export async function generateResumePdf(
  data: ResumeData,
  template: ResumeTemplate = "Classic",
  order: string[] = [
    "summary",
    "experience",
    "education",
    "projects",
    "skills",
  ],
): Promise<Uint8Array> {
  const draft = readBackup(JSON.stringify({ data, template, order }));
  return (await renderResume(draft)).bytes;
}
