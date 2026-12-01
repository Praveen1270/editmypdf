export const templates = [
  "Classic",
  "Modern",
  "Sidebar",
  "Academic CV",
] as const;
export type Template = (typeof templates)[number];
export const formats: Record<Template, string> = {
  Classic: "Compact, centered heading and a single column.",
  Modern: "Left-aligned heading with an EditMyPDF accent rule.",
  Sidebar: "Contact details and skills in a shaded left column.",
  "Academic CV":
    "Serif typography and generous spacing for research and teaching.",
};
export const accents = { Indigo: "#4338ca", Violet: "#373080", Ink: "#22232a" };
export const fields = {
  Experience: ["Role", "Company", "Location", "From", "To", "Achievements"],
  Education: ["Institution", "Degree", "Location", "From", "To", "Detail"],
  Projects: ["Name", "Built with", "Link", "From", "To", "Achievements"],
  Skills: ["Group", "Skills"],
  Awards: ["Award", "Issuer", "Year"],
  Additional: ["Heading", "Detail"],
} as const;
export const sections = ["Summary", ...Object.keys(fields)] as Section[];
export type Collection = keyof typeof fields;
export type Section = "Summary" | Collection;
export const personalFields = [
  "Full name",
  "Headline",
  "Email",
  "Phone",
  "Location",
  "Website",
  "LinkedIn",
  "GitHub",
  "Other links",
] as const;
export type Row = Record<string, string>;
export interface Draft {
  version: 3;
  personal: Row;
  summary: string;
  entries: Record<Collection, Row[]>;
  template: Template;
  order: Section[];
  paper: "A4" | "US Letter";
  size: number;
  spacing: number;
  margin: number;
  accent: keyof typeof accents;
}
export function empty(): Draft {
  return {
    version: 3,
    personal: {},
    summary: "",
    entries: {
      Experience: [],
      Education: [],
      Projects: [],
      Skills: [],
      Awards: [],
      Additional: [],
    },
    template: "Classic",
    order: [...sections],
    paper: "A4",
    size: 10.5,
    spacing: 1.15,
    margin: 40,
    accent: "Indigo",
  };
}
export function normalized(value: unknown): Draft {
  if (!value || typeof value !== "object")
    throw Error("Choose an EditMyPDF resume backup.");
  const input = value as Partial<Draft>;
  if (
    input.version !== 3 ||
    !input.entries ||
    !input.personal ||
    typeof input.summary !== "string"
  )
    throw Error("Invalid resume backup.");
  function row(raw: unknown, keys: readonly string[]) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw))
      throw Error("Invalid resume entry.");
    return Object.fromEntries(
      keys.map((key) => {
        const v = (raw as Row)[key] ?? "";
        if (typeof v !== "string") throw Error("Invalid resume field.");
        return [key, v];
      }),
    );
  }
  const d = empty();
  d.personal = row(input.personal, personalFields);
  d.summary = input.summary;
  for (const key of Object.keys(fields) as Collection[]) {
    const entries = input.entries[key];
    if (!Array.isArray(entries)) throw Error("Missing resume section.");
    d.entries[key] = entries.map((item) => row(item, fields[key]));
  }
  if (templates.includes(input.template!)) d.template = input.template!;
  if (Array.isArray(input.order))
    d.order = [
      ...new Set([
        ...input.order.filter((key) => sections.includes(key)),
        ...sections,
      ]),
    ];
  if (input.paper === "US Letter") d.paper = input.paper;
  if (input.accent && Object.hasOwn(accents, input.accent))
    d.accent = input.accent;
  for (const [key, min, max] of [
    ["size", 8, 14],
    ["spacing", 1, 1.8],
    ["margin", 24, 72],
  ] as const) {
    const n = input[key];
    if (typeof n === "number" && Number.isFinite(n))
      d[key] = Math.max(min, Math.min(max, n));
  }
  return d;
}
export function readBackup(text: string) {
  const raw = JSON.parse(text);
  if (!raw?.data) return normalized(raw);
  const old = raw.data;
  const d = empty();
  d.personal = {
    "Full name": old.name,
    Headline: old.title,
    Email: old.email,
    Phone: old.phone,
    Location: old.location,
    "Other links": old.links,
  };
  d.summary = old.summary ?? "";
  d.entries.Experience = old.experience.map(
    (r: {
      title: string;
      company: string;
      start: string;
      end: string;
      bullets: string[];
    }) => ({
      Role: r.title,
      Company: r.company,
      From: r.start,
      To: r.end,
      Achievements: r.bullets.join("\n"),
    }),
  );
  d.entries.Education = old.education.map((r: Row) => ({
    Degree: r.degree,
    Institution: r.school,
    To: r.year,
  }));
  d.entries.Projects = old.projects.map((r: Row) => ({
    Name: r.name,
    "Built with": r.tech,
    Achievements: r.desc,
  }));
  if (old.skills) d.entries.Skills.push({ Skills: old.skills });
  d.template = raw.template;
  d.order = raw.order?.map(
    (key: string) => key[0].toUpperCase() + key.slice(1),
  );
  return normalized(d);
}
export type Line = {
  text: string;
  kind: "heading" | "title" | "detail" | "bullet" | "body";
};
export function sectionLines(d: Draft, key: Section): Line[] {
  if (key === "Summary")
    return d.summary.trim() ? [{ kind: "body", text: d.summary }] : [];
  const result: Line[] = [];
  for (const r of d.entries[key]) {
    const dates = [r.From, r.To].filter(Boolean).join(" – ");
    const parts: [Line["kind"], string | undefined][] = [];
    if (key === "Experience")
      parts.push(
        ["title", r.Role],
        ["detail", [r.Company, r.Location, dates].filter(Boolean).join(" · ")],
      );
    if (key === "Education")
      parts.push(
        ["title", r.Degree],
        [
          "detail",
          [r.Institution, r.Location, dates].filter(Boolean).join(" · "),
        ],
        ["body", r.Detail],
      );
    if (key === "Projects")
      parts.push(
        ["title", r.Name],
        [
          "detail",
          [r["Built with"], r.Link, dates].filter(Boolean).join(" · "),
        ],
      );
    if (key === "Skills")
      parts.push(["body", [r.Group, r.Skills].filter(Boolean).join(": ")]);
    if (key === "Awards")
      parts.push(
        ["title", r.Award],
        ["detail", [r.Issuer, r.Year].filter(Boolean).join(" · ")],
      );
    if (key === "Additional")
      parts.push(["heading", r.Heading], ["body", r.Detail]);
    if (r.Achievements)
      for (const text of r.Achievements.split("\n"))
        parts.push(["bullet", text]);
    for (const [kind, text] of parts)
      if (text?.trim()) result.push({ kind, text });
  }
  return result;
}
export function content(d: Draft, keys = d.order): Line[] {
  return keys.flatMap((key) => {
    const lines = sectionLines(d, key);
    return lines.length && key !== "Additional"
      ? [{ kind: "heading" as const, text: key }, ...lines]
      : lines;
  });
}
export function contact(d: Draft) {
  return personalFields
    .slice(2)
    .map((k) => d.personal[k])
    .filter(Boolean);
}
export function plainText(d: Draft) {
  return [
    d.personal["Full name"],
    d.personal.Headline,
    ...contact(d),
    ...content(d).map(
      (l) =>
        (l.kind === "heading" ? "\n" : l.kind === "bullet" ? "• " : "") +
        l.text,
    ),
  ]
    .filter(Boolean)
    .join("\n");
}
