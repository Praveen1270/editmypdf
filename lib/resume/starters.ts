import {
  empty,
  sections,
  type Draft,
  type Section,
  type Template,
} from "./model";

type Starter = {
  name: string;
  description: string;
  template: Template;
  person: string;
  role: string;
  summary: string;
  job: [string, string, string, string];
  prior?: [string, string, string];
  award?: [string, string];
  degree: string[];
  project: string[];
  skills: string[];
  first: Section[];
  extra?: string[];
};
export const starters: Starter[] = [
  {
    name: "Experienced engineer",
    description: "Lead with shipped work and measurable results.",
    template: "Classic",
    person: "Mira Shah",
    role: "Platform Engineer",
    summary:
      "I build developer tools that make releases faster and easier to recover.",
    job: [
      "Senior Engineer",
      "Cedar Systems",
      "Reduced deployment time from 24 minutes to 8 across 14 services.",
      "Built rollback checks for 14 services and documented recovery steps for the on-call team.",
    ],
    prior: [
      "Software Engineer",
      "Juniper Works",
      "Replaced 3 manual release checks with a shared build pipeline.",
    ],
    award: ["Engineering Impact Award", "Cedar Systems"],
    degree: ["BEng, Computer Science", "Lakeview Institute"],
    project: [
      "Release Notes",
      "Go, SQL",
      "Built a release dashboard used by 6 teams.",
    ],
    skills: ["Infrastructure", "Go, Kubernetes, PostgreSQL"],
    first: ["Summary", "Experience"],
  },
  {
    name: "New graduate",
    description: "Put coursework, projects and internships up front.",
    template: "Classic",
    person: "Eli Chen",
    role: "Graduate Data Analyst",
    summary:
      "Statistics graduate interested in public transportation and data visualization.",
    job: [
      "Data Intern",
      "Transit Lab",
      "Cleaned 18 months of bus arrival records for the planning team.",
      "Presented a weekly reliability report to 4 route planners.",
    ],
    award: ["Department Capstone Prize", "Harbor University"],
    degree: ["BSc, Statistics", "Harbor University"],
    project: [
      "Route Explorer",
      "Python, Tableau",
      "Mapped transfers across 32 routes for a capstone project.",
    ],
    skills: ["Analysis", "Python, SQL, Tableau"],
    first: ["Education", "Projects"],
  },
  {
    name: "Product manager",
    description: "Connect product decisions with customer outcomes.",
    template: "Modern",
    person: "Amara Lewis",
    role: "Product Manager",
    summary:
      "I work with small product teams to turn customer research into simpler workflows.",
    job: [
      "Product Manager",
      "Fieldwork",
      "Raised activation by 16% after interviewing 30 new customers.",
      "Prioritized 6 onboarding experiments with design and engineering.",
    ],
    prior: [
      "Product Analyst",
      "Map Desk",
      "Built retention reports for 3 subscription products.",
    ],
    degree: ["BA, Economics", "North Coast College"],
    project: [
      "First Week",
      "Research, experimentation",
      "Tested 3 onboarding paths with support and design.",
    ],
    skills: ["Product", "Discovery, experiments, roadmaps"],
    first: ["Summary", "Experience"],
  },
  {
    name: "Designer",
    description: "Feature a portfolio and the work behind it.",
    template: "Sidebar",
    person: "Noor Patel",
    role: "Product Designer",
    summary:
      "Interaction designer working on accessible services for public libraries.",
    job: [
      "Product Designer",
      "Index Studio",
      "Redesigned reservations across 12 library branches.",
      "Created keyboard and screen reader acceptance criteria for 8 core components.",
    ],
    prior: [
      "Interaction Designer",
      "Folio Lab",
      "Tested navigation prototypes with 18 library patrons.",
    ],
    degree: ["BDes, Interaction Design", "City School of Design"],
    project: [
      "Library Pass",
      "Prototyping, usability testing",
      "Ran 8 moderated sessions to simplify mobile checkout.",
    ],
    skills: ["Design", "Figma, prototyping, accessibility"],
    first: ["Projects", "Experience"],
  },
  {
    name: "Academic CV",
    description: "Give appointments, publications and teaching room.",
    template: "Academic CV",
    person: "Robin Ellis",
    role: "Research Fellow in Ecology",
    summary:
      "My research examines how urban planting affects pollinator diversity.",
    job: [
      "Research Fellow",
      "Estuary Institute",
      "Coordinated field sampling at 22 urban gardens.",
      "Supervised 4 graduate researchers and taught a seminar on field methods.",
    ],
    award: ["Urban Ecology Research Grant", "Estuary Institute"],
    degree: ["PhD, Ecology", "River University"],
    project: [
      "Urban Habitat Census",
      "Field research, R",
      "Published a dataset covering 3 growing seasons.",
    ],
    skills: ["Methods", "Mixed models, GIS, field sampling"],
    first: ["Education", "Experience", "Additional"],
    extra: [
      "Selected publications",
      "Ellis, R. (2024). Pollinator diversity across urban gardens. Estuary Research Bulletin.",
    ],
  },
  {
    name: "Changing career",
    description: "Show transferable skills and evidence of new work.",
    template: "Modern",
    person: "Sam Rivera",
    role: "Operations Analyst",
    summary:
      "Former store manager applying forecasting and process improvement to operations analytics.",
    job: [
      "Store Manager",
      "Orchard Market",
      "Reduced stock losses by 19% with weekly inventory reviews.",
      "Built a staffing forecast for 3 departments using existing sales records.",
    ],
    prior: [
      "Shift Supervisor",
      "Parkside Foods",
      "Trained 12 staff members and coordinated weekly inventory counts.",
    ],
    degree: ["Certificate, Business Analytics", "City College"],
    project: [
      "Demand Planner",
      "Excel, SQL",
      "Forecast seasonal demand for 150 products.",
    ],
    skills: ["Operations", "Forecasting, reporting, inventory planning"],
    first: ["Summary", "Skills", "Projects"],
  },
];
export function startFrom(s: Starter): Draft {
  const d = empty();
  d.template = s.template;
  d.personal = {
    "Full name": s.person,
    Headline: s.role,
    Email: s.person.toLowerCase().replace(" ", ".") + "@example.com",
  };
  if (s.name === "Designer") d.personal.Website = "noor.example.com/portfolio";
  d.summary = s.summary;
  d.entries.Experience.push({
    Role: s.job[0],
    Company: s.job[1],
    Achievements: s.job.slice(2).join("\n"),
    From: "2023",
    To: s.name === "New graduate" ? "2024" : "Present",
  });
  if (s.prior)
    d.entries.Experience.push({
      Role: s.prior[0],
      Company: s.prior[1],
      Achievements: s.prior[2],
      From: "2020",
      To: "2023",
    });
  if (s.award)
    d.entries.Awards.push({
      Award: s.award[0],
      Issuer: s.award[1],
      Year: "2024",
    });
  d.entries.Education.push({
    Degree: s.degree[0],
    Institution: s.degree[1],
    To: s.name === "New graduate" ? "2025" : "2022",
  });
  d.entries.Projects.push({
    Name: s.project[0],
    "Built with": s.project[1],
    Achievements: s.project[2],
  });
  d.entries.Skills.push({ Group: s.skills[0], Skills: s.skills[1] });
  if (s.extra)
    d.entries.Additional.push({ Heading: s.extra[0], Detail: s.extra[1] });
  d.order = [...new Set([...s.first, ...sections])];
  return d;
}
