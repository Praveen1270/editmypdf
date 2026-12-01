import {
  accents,
  contact,
  content,
  empty,
  readBackup,
  type Draft,
  type Line,
} from "./model";
const replacements: Record<string, string> = {
  "\\": "\\textbackslash{}",
  "~": "\\textasciitilde{}",
  "^": "\\textasciicircum{}",
};
function escape(s: string) {
  return s.replace(/[\\~^&%$#_{}]/g, (c) => replacements[c] ?? "\\" + c);
}
function block(lines: Line[]) {
  return lines
    .map(({ kind, text }) => {
      const value = escape(text).replace(/\n/g, "\\par ");
      if (kind === "heading") return "\\section*{" + value + "}";
      if (kind === "title") return "\\smallskip\\textbf{" + value + "}\\par";
      return (kind === "bullet" ? "\\textbullet{} " : "") + value + "\\par";
    })
    .join("\n");
}
export function latex(d: Draft) {
  const centered = d.template === "Classic" || d.template === "Academic CV";
  const header = [
    "\\textcolor{accent}{\\Large\\bfseries " +
      escape(d.personal["Full name"] || "") +
      "}\\par",
    escape(d.personal.Headline || "") + "\\par",
    contact(d).map(escape).join(" \\textperiodcentered{} ") + "\\par",
  ].join("\n");
  const body =
    d.template === "Sidebar"
      ? [
          "\\columnratio{0.32}",
          "\\begin{paracol}{2}",
          header,
          block(content(d, ["Skills"])),
          "\\switchcolumn",
          block(
            content(
              d,
              d.order.filter((k) => k !== "Skills"),
            ),
          ),
          "\\end{paracol}",
        ]
      : [
          centered ? "\\begin{center}" : "",
          header,
          centered ? "\\end{center}" : "",
          block(content(d)),
        ];
  return [
    "% EditMyPDF backup " +
      JSON.stringify(d).replace(
        /[\u007f-\uffff]/g,
        (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"),
      ),
    "\\documentclass{article}",
    "\\usepackage[T1]{fontenc}",
    "\\usepackage[utf8]{inputenc}",
    "\\usepackage[" +
      (d.paper === "A4" ? "a4paper" : "letterpaper") +
      ",margin=" +
      d.margin +
      "pt]{geometry}",
    "\\usepackage{xcolor,titlesec}",
    d.template === "Sidebar" ? "\\usepackage{paracol}" : "",
    "\\definecolor{accent}{HTML}{" +
      (centered ? "22232A" : accents[d.accent].slice(1)) +
      "}",
    "\\titleformat{\\section}{\\large\\bfseries\\color{accent}}{}{0pt}{}[\\titlerule]",
    "\\pagestyle{empty}",
    "\\setlength{\\parindent}{0pt}",
    d.template === "Academic CV"
      ? ""
      : "\\renewcommand{\\familydefault}{\\sfdefault}",
    "\\begin{document}",
    "\\fontsize{" +
      d.size +
      "}{" +
      (d.size * d.spacing + 2).toFixed(1) +
      "}\\selectfont",
    ...body,
    "\\end{document}",
    "",
  ].join("\n");
}
function readable(s: string) {
  return s
    .replace(/(?<!\\)%[^\n]*/g, "")
    .replace(/\\(?:href)\{[^}]*\}\{([^}]*)\}/g, "$1")
    .replace(/\\(?:begin|end)\{[^}]+\}(?:\[[^\]]*\])?/g, "")
    .replace(/\\(?:textbf|textit|emph|small|resumeItem)\{([^{}]*)\}/g, " $1 ")
    .replace(/\\(?:par\b|\\)/g, "\n")
    .replace(/\\[a-zA-Z]+\*?/g, "")
    .replace(/\\([&%$#_])/g, "$1")
    .replace(/[{}]/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}
export function importTex(source: string) {
  const backup = source.match(/^% EditMyPDF backup (.+)$/m);
  if (backup) {
    const saved = readBackup(backup[1]);
    const documentSource = (s: string) =>
      s
        .replace(/^% EditMyPDF backup .+$/m, "")
        .replace(/\r\n/g, "\n")
        .trim();
    if (documentSource(source) === documentSource(latex(saved))) return saved;
  }
  const body = source
    .split("\\begin{document}")[1]
    ?.split("\\end{document}")[0];
  if (!body)
    throw Error("Choose a LaTeX document containing a document environment.");
  const d = empty();
  const parts = body.split(/\\section\*?\{([^{}]+)\}/g);
  const header = parts[0];
  const name =
    header.match(/\\(?:scshape|bfseries)\s+([^}\\\n]+)/)?.[1] ??
    header.match(/\\textbf\{([^}]+)\}/)?.[1];
  d.personal["Full name"] = readable(name ?? "");
  d.personal.Email = header.match(/[\w.+-]+@[\w.-]+\.[a-z]+/i)?.[0] ?? "";
  const headerText = readable(header);
  if (headerText && headerText !== d.personal["Full name"])
    d.personal["Other links"] = headerText;
  for (let i = 1; i < parts.length; i += 2) {
    const detail = readable(parts[i + 1]);
    if (/^(professional )?summary$/i.test(parts[i])) d.summary = detail;
    else
      d.entries.Additional.push({
        Heading: readable(parts[i]),
        Detail: detail,
      });
  }
  if (!headerText && !d.entries.Additional.length && !d.summary)
    throw Error("No resume text found.");
  return d;
}
