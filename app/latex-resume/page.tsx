"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Download,
  FilePlus2,
  Plus,
  Upload,
  X,
} from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { PdfOutputViewer } from "@/components/pdf/PdfOutputViewer";
import { downloadBlob, downloadBytes } from "@/lib/files/download";
import {
  accents,
  empty,
  fields,
  formats,
  personalFields,
  plainText,
  readBackup,
  templates,
  type Section,
  type Draft,
  type Template,
} from "@/lib/resume/model";
import { starters, startFrom } from "@/lib/resume/starters";
import { renderResume } from "@/lib/resume/pdf";
import { importTex, latex } from "@/lib/resume/tex";

const key = "latex-resume-data-v3";
const button =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-subtle disabled:opacity-40";
const primary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50";
const input =
  "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-normal text-foreground focus:border-primary";
type Tab = "All sections" | "Personal" | Section | "Design" | "Review";
function Field({
  name,
  value,
  onChange,
  multiline = false,
}: {
  name: string;
  value?: string;
  onChange: (s: string) => void;
  multiline?: boolean;
}) {
  return (
    <label
      className={
        "grid gap-1 text-xs font-medium text-muted-foreground " +
        (multiline ? "sm:col-span-2" : "")
      }
    >
      {name}
      {multiline ? (
        <textarea
          className={input}
          rows={4}
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          className={input}
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}
function BulletList({
  value,
  onChange,
}: {
  value?: string;
  onChange: (s: string) => void;
}) {
  const points = (value || "").split("\n");
  return (
    <div className="grid gap-2 sm:col-span-2">
      {points.map((point, index) => (
        <div key={index}>
          <div className="flex items-end gap-1">
            <label className="flex-1 text-xs font-medium text-muted-foreground">
              Achievement {index + 1}
              <input
                className={input}
                value={point}
                onChange={(e) =>
                  onChange(
                    points
                      .map((p, i) => (i === index ? e.target.value : p))
                      .join("\n"),
                  )
                }
              />
            </label>
            <button
              className={button}
              aria-label={"Remove achievement " + (index + 1)}
              onClick={() =>
                onChange(points.filter((_, i) => i !== index).join("\n"))
              }
            >
              <X size={14} />
            </button>
          </div>
          {point.trim() && !/\d/.test(point) && (
            <p className="mt-1 text-xs text-muted-foreground">
              Could you quantify the result or its scale?
            </p>
          )}
        </div>
      ))}
      <button
        className={button + " justify-self-start"}
        onClick={() => onChange([...points, ""].join("\n"))}
      >
        <Plus size={14} />
        Add a point
      </button>
    </div>
  );
}
function Specimen({ template }: { template: Template }) {
  return (
    <div
      aria-hidden
      className="flex h-20 items-end justify-center overflow-hidden rounded-md bg-surface-subtle pt-3"
    >
      <div
        className={
          "flex h-20 w-24 gap-2 border border-border bg-white px-2 py-2 shadow-paper " +
          (template === "Sidebar" ? "border-l-[15px] border-l-primary/30" : "")
        }
      >
        <div className="w-full">
          <div
            className={
              "h-1.5 w-1/2 " +
              (template === "Modern"
                ? "bg-primary"
                : template === "Sidebar"
                  ? "bg-neutral-800"
                  : "mx-auto bg-neutral-800")
            }
          />
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={
                "mt-2 border-t pt-1 " +
                (template === "Modern"
                  ? "border-primary"
                  : "border-neutral-300")
              }
            >
              <div className="h-px w-5/6 bg-neutral-300" />
              <div className="mt-1 h-px w-2/3 bg-neutral-300" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
function review(d: Draft) {
  const issues: string[] = [];
  if (!d.personal["Full name"]?.trim()) issues.push("Add your name.");
  if (!d.personal.Email?.trim() && !d.personal.Phone?.trim())
    issues.push("Add an email address or phone number.");
  for (const r of d.entries.Experience) {
    if (!r.From || !r.To)
      issues.push("Add employment dates for " + (r.Role || "your role") + ".");
    if (r.Achievements && !/\d/.test(r.Achievements))
      issues.push(
        "Consider adding a measurable result for " +
          (r.Role || "your role") +
          ".",
      );
  }
  for (const r of d.entries.Education)
    if (!r.To)
      issues.push(
        "Add a graduation year for " + (r.Degree || "your degree") + ".",
      );
  if (d.template === "Sidebar")
    issues.push(
      "Some automated screeners read single-column resumes more reliably.",
    );
  return issues;
}
export default function ResumePage() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [choose, setChoose] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>("Personal");
  const [view, setView] = useState("Split");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saved, setSaved] = useState(false);
  const [output, setOutput] = useState<{
    draft: Draft;
    bytes: Uint8Array;
    pages: number;
    printHtml: string;
  } | null>(null);
  const history = useRef<{ undo: Draft[]; redo: Draft[] }>({
    undo: [],
    redo: [],
  });
  function travel(direction: "undo" | "redo") {
    const next = history.current[direction].pop();
    if (!draft || !next) return;
    history.current[direction === "undo" ? "redo" : "undo"].push(draft);
    setDraft(next);
    setError("");
  }
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw =
        localStorage.getItem(key) ??
        localStorage.getItem("latex-resume-data-v2");
      if (raw) {
        setDraft(readBackup(raw));
        setChoose(false);
      }
    } catch {
      setError(
        "The saved draft could not be opened. You can import a backup or start again.",
      );
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!draft) return;
    try {
      localStorage.setItem(key, JSON.stringify(draft));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [draft]);
  useEffect(() => {
    if (!draft || choose) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const result = await renderResume(draft);
        if (active) setOutput({ ...result, draft });
      } catch {
        if (active)
          setError(
            "The PDF could not be generated. Check the resume text and try again.",
          );
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [draft, choose]);

  function open(d: Draft) {
    if (draft && !window.confirm("Replace the current resume with this one?"))
      return;
    history.current = { undo: [], redo: [] };
    setDraft(d);
    setTab("Personal");
    setChoose(false);
    setError("");
    setNotice("");
  }
  function patch(change: Partial<Draft>) {
    if (!draft) return;
    history.current.undo = [...history.current.undo.slice(-79), draft];
    history.current.redo = [];
    setDraft({ ...draft, ...change });
    setError("");
    setNotice("");
  }
  const ready = output && output.draft === draft ? output : null;
  const filename =
    (draft?.personal["Full name"]?.trim() || "Resume") + "_Resume";
  function saveText(text: string, extension: string, type: string) {
    downloadBlob(new Blob([text], { type }), filename + "." + extension);
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Copied to clipboard.");
    } catch {
      setError(
        "Clipboard access is unavailable. Use the file download instead.",
      );
    }
  }
  function print() {
    if (!ready) return;
    const frame = document.createElement("iframe");
    frame.style.cssText =
      "position:fixed;width:1px;height:1px;bottom:0;border:0";
    frame.onload = () => {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
    };
    frame.srcdoc = ready.printHtml;
    document.body.appendChild(frame);
    setTimeout(() => {
      frame.remove();
    }, 120000);
  }
  const issues = draft ? review(draft) : [];
  const picker = (
    <button className={button} onClick={() => fileInput.current?.click()}>
      <Upload size={15} />
      Import .tex or backup
    </button>
  );
  return (
    <ToolPageLayout
      toolId="latex-resume"
      toolName="Resume Builder"
      description="Choose a starting point, edit your experience and download a resume in your preferred format."
    >
      <input
        ref={fileInput}
        type="file"
        className="hidden"
        aria-label="Import resume"
        accept=".json,.tex"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            const text = await file.text();
            open(
              /\.tex$/i.test(file.name) ? importTex(text) : readBackup(text),
            );
          } catch (err) {
            setError(
              err instanceof Error ? err.message : "Could not import resume.",
            );
          }
        }}
      />
      {error && (
        <p
          role="alert"
          className="mb-3 rounded-lg border border-destructive p-3 text-sm"
        >
          {error}
        </p>
      )}
      {!loaded ? (
        <p>Opening resume builder…</p>
      ) : choose || !draft ? (
        <div className="space-y-5">
          <h2 className="text-xl font-semibold">Choose a starting point</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {starters.map((s) => (
              <button
                key={s.name}
                onClick={() => open(startFrom(s))}
                className="group rounded-xl border border-border bg-surface p-4 text-left hover:border-primary focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="mb-3 flex items-center justify-between text-xs font-medium text-primary">
                  <span>{s.template}</span>
                  <ArrowUpRight size={16} />
                </div>
                <div className="text-lg font-semibold">{s.name}</div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {s.description}
                </p>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={button} onClick={() => open(empty())}>
              <FilePlus2 size={16} />
              Start blank
            </button>
            {picker}
            {draft && (
              <button className={button} onClick={() => setChoose(false)}>
                Return to current resume
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="text-lg font-semibold">
                {draft.personal["Full name"] || "Untitled resume"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {saved ? "Saved on this device" : "Local save unavailable"} ·{" "}
                {draft.template} · {draft.paper}
                {ready &&
                  " · " +
                    ready.pages +
                    (ready.pages === 1 ? " page" : " pages")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                className={button}
                disabled={!history.current.undo.length}
                onClick={() => travel("undo")}
              >
                Undo
              </button>
              <button
                className={button}
                disabled={!history.current.redo.length}
                onClick={() => travel("redo")}
              >
                Redo
              </button>
              <button className={button} onClick={() => setChoose(true)}>
                Change starter
              </button>
              <button
                className={primary}
                disabled={!ready}
                onClick={() =>
                  ready && downloadBytes(ready.bytes, filename + ".pdf")
                }
              >
                <Download size={16} />
                Download PDF
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1 rounded-lg bg-surface-subtle p-1">
              {["Split", "Editor", "Preview"].map((v) => (
                <button
                  key={v}
                  aria-pressed={view === v}
                  className={
                    "rounded-md px-3 py-1 text-sm " +
                    (view === v
                      ? "bg-surface font-semibold text-primary shadow-sm"
                      : "")
                  }
                  onClick={() => setView(v)}
                >
                  {v}
                </button>
              ))}
            </div>
            <details className="relative">
              <summary className={button + " cursor-pointer"}>
                Export & import
              </summary>
              <div className="absolute right-0 z-20 mt-1 grid w-52 gap-1 rounded-xl border border-border bg-surface p-2 shadow-lg">
                <button className={button} disabled={!ready} onClick={print}>
                  Print / Save PDF
                </button>
                <button
                  className={button}
                  onClick={() => saveText(latex(draft), "tex", "text/plain")}
                >
                  Download LaTeX
                </button>
                <button className={button} onClick={() => copy(latex(draft))}>
                  Copy LaTeX
                </button>
                <button
                  className={button}
                  onClick={() => copy(plainText(draft))}
                >
                  Copy plain text
                </button>
                <button
                  className={button}
                  onClick={() =>
                    saveText(plainText(draft), "txt", "text/plain")
                  }
                >
                  Download plain text
                </button>
                <button
                  className={button}
                  onClick={() =>
                    saveText(
                      JSON.stringify(draft, null, 2),
                      "json",
                      "application/json",
                    )
                  }
                >
                  Download backup
                </button>
                {picker}
              </div>
            </details>
          </div>
          {notice && (
            <p role="status" className="text-sm">
              {notice}
            </p>
          )}
          <div
            className={
              "grid items-start gap-5 " +
              (view === "Split"
                ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]"
                : "")
            }
          >
            {view !== "Preview" && (
              <div className="min-w-0 space-y-4">
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      "All sections",
                      "Personal",
                      ...draft.order,
                      "Design",
                      "Review",
                    ] as Tab[]
                  ).map((t) => (
                    <button
                      key={t}
                      aria-pressed={t === tab}
                      onClick={() => setTab(t)}
                      className={
                        "rounded-md px-2.5 py-1.5 text-xs font-semibold " +
                        (tab === t
                          ? "bg-primary text-primary-foreground"
                          : "bg-surface-subtle hover:bg-surface-raised")
                      }
                    >
                      {t}
                    </button>
                  ))}
                </div>
                {(tab === "All sections"
                  ? ["Personal" as const, ...draft.order]
                  : tab === "Design" || tab === "Review"
                    ? []
                    : [tab]
                ).map((section) => (
                  <section key={section} className="space-y-3">
                    <h3 className="text-lg font-semibold">{section}</h3>
                    {section === "Personal" && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {personalFields.map((k) => (
                          <Field
                            key={k}
                            name={k}
                            value={draft.personal[k]}
                            onChange={(s) =>
                              patch({ personal: { ...draft.personal, [k]: s } })
                            }
                          />
                        ))}
                      </div>
                    )}
                    {section === "Summary" && (
                      <Field
                        name="Professional summary"
                        value={draft.summary}
                        multiline
                        onChange={(summary) => patch({ summary })}
                      />
                    )}
                    {section !== "Personal" && section !== "Summary" && (
                      <div className="space-y-3">
                        {draft.entries[section].map((row, i) => (
                          <fieldset
                            key={i}
                            className="space-y-3 rounded-xl border border-border p-3"
                          >
                            <legend className="px-1 text-xs font-semibold">
                              {row[fields[section][0]] ||
                                section + " " + (i + 1)}
                            </legend>
                            <div className="grid gap-2 sm:grid-cols-2">
                              {fields[section].map((k) => {
                                const update = (value: string) =>
                                  patch({
                                    entries: {
                                      ...draft.entries,
                                      [section]: draft.entries[section].map(
                                        (r, j) =>
                                          j === i ? { ...r, [k]: value } : r,
                                      ),
                                    },
                                  });
                                if (k === "Achievements")
                                  return (
                                    <BulletList
                                      key={k}
                                      value={row[k]}
                                      onChange={update}
                                    />
                                  );
                                return (
                                  <Field
                                    key={k}
                                    name={k}
                                    multiline={k === "Detail"}
                                    value={row[k]}
                                    onChange={update}
                                  />
                                );
                              })}
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {[-1, 1].map((dir) => (
                                <button
                                  key={dir}
                                  className={button}
                                  aria-label={
                                    dir < 0
                                      ? "Move entry up"
                                      : "Move entry down"
                                  }
                                  disabled={!draft.entries[section][i + dir]}
                                  onClick={() => {
                                    const rows = [...draft.entries[section]];
                                    [rows[i], rows[i + dir]] = [
                                      rows[i + dir],
                                      rows[i],
                                    ];
                                    patch({
                                      entries: {
                                        ...draft.entries,
                                        [section]: rows,
                                      },
                                    });
                                  }}
                                >
                                  {dir < 0 ? (
                                    <ArrowUp size={14} />
                                  ) : (
                                    <ArrowDown size={14} />
                                  )}
                                </button>
                              ))}
                              <button
                                className={button}
                                onClick={() => {
                                  const rows = [...draft.entries[section]];
                                  rows.splice(i + 1, 0, { ...row });
                                  patch({
                                    entries: {
                                      ...draft.entries,
                                      [section]: rows,
                                    },
                                  });
                                }}
                              >
                                Duplicate
                              </button>
                              <button
                                className={button}
                                onClick={() =>
                                  patch({
                                    entries: {
                                      ...draft.entries,
                                      [section]: draft.entries[section].filter(
                                        (_, j) => i !== j,
                                      ),
                                    },
                                  })
                                }
                              >
                                <X size={13} />
                                Remove entry
                              </button>
                            </div>
                          </fieldset>
                        ))}
                        <button
                          className={button}
                          onClick={() =>
                            patch({
                              entries: {
                                ...draft.entries,
                                [section]: [...draft.entries[section], {}],
                              },
                            })
                          }
                        >
                          <Plus size={15} />
                          Add{" "}
                          {
                            {
                              Experience: "experience",
                              Education: "education",
                              Projects: "project",
                              Skills: "skill group",
                              Awards: "award",
                              Additional: "section",
                            }[section]
                          }
                        </button>
                      </div>
                    )}
                  </section>
                ))}
                {(tab === "Design" || tab === "Review") && (
                  <h3 className="text-lg font-semibold">{tab}</h3>
                )}
                {tab === "Design" && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-2 gap-2">
                      {templates.map((t) => (
                        <button
                          key={t}
                          aria-pressed={draft.template === t}
                          className={
                            "rounded-xl border p-2 text-left " +
                            (draft.template === t
                              ? "border-primary"
                              : "border-border")
                          }
                          onClick={() => patch({ template: t })}
                        >
                          <Specimen template={t} />
                          <strong className="mt-2 block text-sm">{t}</strong>
                          <span className="text-xs text-muted-foreground">
                            {formats[t]}
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1 text-sm">
                        Paper
                        <select
                          className={input}
                          aria-label="Paper"
                          value={draft.paper}
                          onChange={(e) =>
                            patch({ paper: e.target.value as Draft["paper"] })
                          }
                        >
                          <option>A4</option>
                          <option>US Letter</option>
                        </select>
                      </label>
                      {(draft.template === "Modern" ||
                        draft.template === "Sidebar") && (
                        <label className="space-y-1 text-sm">
                          Accent
                          <select
                            className={input}
                            aria-label="Accent"
                            value={draft.accent}
                            onChange={(e) =>
                              patch({
                                accent: e.target.value as Draft["accent"],
                              })
                            }
                          >
                            {Object.keys(accents).map((c) => (
                              <option key={c}>{c}</option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>
                    {(
                      [
                        ["size", "Text size", 8, 14, 0.5, " pt"],
                        ["spacing", "Line spacing", 1, 1.8, 0.05, "×"],
                        ["margin", "Margins", 24, 72, 1, " pt"],
                      ] as const
                    ).map(([k, label, min, max, step, unit]) => (
                      <label key={k} className="block text-sm">
                        {label}{" "}
                        <span className="float-right font-mono">
                          {draft[k]}
                          {unit}
                        </span>
                        <input
                          type="range"
                          className="w-full accent-primary"
                          min={min}
                          max={max}
                          step={step}
                          value={draft[k]}
                          onChange={(e) =>
                            patch({ [k]: Number(e.target.value) })
                          }
                        />
                      </label>
                    ))}
                    <h4 className="font-semibold">Section order</h4>
                    {draft.order.map((key, i) => (
                      <div
                        key={key}
                        className="flex items-center justify-between border-b border-border py-1 text-sm"
                      >
                        {key}
                        <div>
                          {[-1, 1].map((dir) => (
                            <button
                              key={dir}
                              className={button}
                              disabled={!draft.order[i + dir]}
                              aria-label={
                                "Move " + key + (dir < 0 ? " up" : " down")
                              }
                              onClick={() => {
                                const order = [...draft.order];
                                [order[i], order[i + dir]] = [
                                  order[i + dir],
                                  order[i],
                                ];
                                patch({ order });
                              }}
                            >
                              {dir < 0 ? (
                                <ArrowUp size={12} />
                              ) : (
                                <ArrowDown size={12} />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {tab === "Review" && (
                  <div className="rounded-xl border border-border p-4 text-sm">
                    <p className="font-semibold">
                      {ready
                        ? ready.pages +
                          " printed page" +
                          (ready.pages === 1 ? "" : "s")
                        : "Measuring pages…"}
                    </p>
                    {issues.length ? (
                      <ul className="mt-2 list-disc space-y-2 pl-5">
                        {issues.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2">
                        Contact details, dates and achievement checks passed.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
            {view !== "Editor" && (
              <section
                className="min-w-0 space-y-2 lg:sticky lg:top-4"
                aria-label="Resume preview"
              >
                <h3 className="text-sm font-semibold">Document preview</h3>
                {output ? (
                  <PdfOutputViewer pdfBytes={output.bytes} />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Preparing preview…
                  </p>
                )}
              </section>
            )}
          </div>
        </div>
      )}
    </ToolPageLayout>
  );
}
