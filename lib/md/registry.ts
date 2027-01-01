import { examples } from "@/lib/pdf-examples";
import { alternatives, comparisonTitle } from "@/lib/pdf-alternatives";
import { getGuide, guideEntries } from "@/lib/guides";
import { SITE_FAQ } from "@/lib/site-faq";
import { ANALYTICS_NOTICE, PROCESSING_NOTICE, STORAGE_NOTICE } from "@/lib/privacy-copy";
import { toolCapability } from "@/lib/tool-capabilities";
import { PDF_TOOLS, ToolItem } from "@/lib/tools-data";
import { getRelatedTools } from "@/lib/related-tools";
import { TOOL_CONTENT } from "@/lib/tool-content";
import { SITE_CONFIG } from "@/lib/site-config";
import { buildMarkdownPage, formatList, formatTable, toAbsoluteUrl } from "./format";

const presets = PDF_TOOLS.filter(t => t.href.includes("?preset=")).length;
export const directorySummary = `${PDF_TOOLS.length - presets} tools and ${presets} workflow presets`;

export interface MarkdownRouteMeta {
  path: string; // e.g. "/" or "/compress-pdf"
  url: string; // https://editmypdf.co.in/compress-pdf
  mdUrl: string; // https://editmypdf.co.in/compress-pdf.md
  title: string;
  description: string;
  category: "core" | "informational" | "tool" | "legal";
  inLlmsFull: boolean;
}

export interface RenderedPage {
  markdown: string;
  modified?: string;
  canonical: string;
}

// Helper to normalize route path (e.g. "/compress-pdf.md" -> "/compress-pdf", "index" -> "/")
export function normalizePath(rawPath: string): string {
  let clean = rawPath.trim();
  if (!clean.startsWith("/")) clean = "/" + clean;
  if (clean.endsWith(".md")) clean = clean.slice(0, -3);
  if (clean === "/index" || clean === "") clean = "/";
  // Remove trailing slash if not root
  if (clean.length > 1 && clean.endsWith("/")) clean = clean.slice(0, -1);
  return clean;
}

// ----------------------------------------------------
// Page Renderers
// ----------------------------------------------------

function renderHomePage(): RenderedPage {
  const toolsByCategory: Record<string, ToolItem[]> = {};
  for (const tool of PDF_TOOLS) {
    const cat = tool.categoryName || "Other Tools";
    if (!toolsByCategory[cat]) toolsByCategory[cat] = [];
    toolsByCategory[cat].push(tool);
  }

  let content = `## Overview

${PROCESSING_NOTICE}

## Key Principles
- **100% Client-Side Processing**: Document rendering, merging, splitting, OCR, and compression execute inside your browser thread or Web Worker.
- **Storage**: ${STORAGE_NOTICE}
- **No Account or Subscription Required**: The directory includes ${directorySummary}. Core tools are free without registration. [View free limits](${toAbsoluteUrl("/faq#free-limits")}).
- **Offline Capable**: Works offline after initial loading as a Progressive Web App (PWA).

## PDF Utility Catalog by Category
`;

  for (const [catName, tools] of Object.entries(toolsByCategory)) {
    content += `\n### ${catName}\n\n`;
    for (const tool of tools) {
      content += `- [${tool.name}](${toAbsoluteUrl(tool.href)}) - ${tool.shortDesc || tool.description}\n`;
    }
  }

  content += `\n## Supported Document Workflows
- Merging, splitting, rotating, extracting, and reordering pages.
- Client-side compression and grayscale conversion to reduce file size.
- Document conversions: PDF to Images, Images to PDF, Word/Excel/CSV to PDF, Markdown to PDF, and HTML to PDF.
- Security operations: AES-256 encryption, password removal, redaction, and metadata stripping.
- Editing & annotation: Text insertion, custom watermarks, page numbering, and digital signature drawing.
`;

  const related = [
    { title: "How It Works (Technical Overview)", href: "/how-it-works" },
    { title: "Security & Privacy Model", href: "/security" },
    { title: "Frequently Asked Questions", href: "/faq" },
  ];

  return {
    markdown: buildMarkdownPage({
      title: `${SITE_CONFIG.name} — Free, Privacy-First Online PDF Tools`,
      description: SITE_CONFIG.description,
      canonicalPath: "/",
      content,
      related,
    }),
    canonical: toAbsoluteUrl("/"),
  };
}

function renderAboutPage(): RenderedPage {
  const content = `## Our Mission
EditMyPDF lets you edit, merge and compress documents in your browser without sending them to a processing server.

${PROCESSING_NOTICE}

## Key Facts
- **Founded**: ${SITE_CONFIG.foundingYear}
- **Author/Developer**: ${SITE_CONFIG.author}
- **Contact**: [${SITE_CONFIG.contactEmail}](mailto:${SITE_CONFIG.contactEmail})
- **Pricing**: 100% Free. No subscriptions, credits, or watermarks on output files.
- **Architecture**: Single Page Application powered by Next.js and client-side WebAssembly/PDF engines.

## Why Client-Side Processing Matters
Use the local tools for confidential files. Review the processing notice before choosing an online feature.
`;

  return {
    markdown: buildMarkdownPage({
      title: "About EditMyPDF — Privacy-First PDF Tools",
      description:
        "EditMyPDF is an independent project built in India. Core PDF tools run locally and optional connected features use external services.",
      canonicalPath: "/about",
      content,
      related: [
        { title: "Security Architecture", href: "/security" },
        { title: "How It Works", href: "/how-it-works" },
      ],
    }),
    canonical: toAbsoluteUrl("/about"),
  };
}

function renderHowItWorksPage(): RenderedPage {
  const content = `## Technical Architecture

Traditional online PDF tools operate on a client-server paradigm: you upload your PDF to their server, a remote backend worker parses and modifies the file, and you download the result from their cloud.

${PROCESSING_NOTICE}

The following steps describe the core browser tools.

1. **File Selection**: When you drop a file into EditMyPDF, the browser opens an \`ArrayBuffer\` or \`Blob\` in browser memory. No network transfer occurs.
2. **Local Processing**:
   - PDF manipulation (merging, splitting, rotating, encrypting) is executed using client-side WebAssembly and compiled PDF runtimes (such as \`pdf-lib\` and Web Worker threads).
   - Conversions (such as Excel to PDF, Images to PDF, Markdown to PDF) occur directly within browser memory using client-side parsing libraries.
   - Text extraction and OCR run locally using in-browser WebAssembly engines.
3. **Instant Download**: The modified bytes are packaged into a downloadable \`Blob\` and saved directly to your local file system via browser download APIs.
4. **Local storage**: ${STORAGE_NOTICE}
`;

  return {
    markdown: buildMarkdownPage({
      title: "How EditMyPDF Works — Local In-Browser Processing",
      description:
        "Core PDF tools run on your device. Optional AI, translation and sharing features can send content elsewhere.",
      canonicalPath: "/how-it-works",
      content,
      related: [
        { title: "Security Model", href: "/security" },
        { title: "Browse All Tools", href: "/" },
      ],
    }),
    canonical: toAbsoluteUrl("/how-it-works"),
  };
}

function renderSecurityPage(): RenderedPage {
  const content = `## Processing boundaries
${PROCESSING_NOTICE}

## Document protection
Password protection and authorized unlocking run in your browser. Review redacted output before sharing.`;

  return {
    markdown: buildMarkdownPage({
      title: "Security & Privacy Architecture — EditMyPDF",
      description:
        "Detailed breakdown of EditMyPDF's client-side security architecture and processing boundaries.",
      canonicalPath: "/security",
      content,
      related: [
        { title: "Privacy Policy", href: "/privacy-policy" },
        { title: "How It Works", href: "/how-it-works" },
      ],
    }),
    canonical: toAbsoluteUrl("/security"),
  };
}

function renderFaqPage(): RenderedPage {
  let content = "## Frequently Asked Questions\n\n";
  for (const item of SITE_FAQ) {
    content += `### ${item.q}\n${item.a}\n\n`;
  }

  return {
    markdown: buildMarkdownPage({
      title: "Frequently Asked Questions — EditMyPDF",
      description:
        "Common questions and answers regarding file privacy, browser compatibility, pricing, and offline capabilities on EditMyPDF.",
      canonicalPath: "/faq",
      content,
      related: [
        { title: "About EditMyPDF", href: "/about" },
        { title: "Security & Privacy", href: "/security" },
      ],
    }),
    canonical: toAbsoluteUrl("/faq"),
  };
}

function renderContactPage(): RenderedPage {
  const content = `## Contact Information

We welcome bug reports, feature requests, and feedback directly from users.

- **Developer / Founder**: Praveen
- **Primary Email**: [${SITE_CONFIG.contactEmail}](mailto:${SITE_CONFIG.contactEmail})

If you encounter an issue with a specific PDF format or have suggestions for new client-side utilities, please reach out via email.
`;

  return {
    markdown: buildMarkdownPage({
      title: "Contact & Support — EditMyPDF",
      description: "Get in touch with the creator of EditMyPDF for feedback, bug reports, or feature requests.",
      canonicalPath: "/contact",
      content,
      related: [{ title: "About EditMyPDF", href: "/about" }],
    }),
    canonical: toAbsoluteUrl("/contact"),
  };
}

function renderPrivacyPolicyPage(): RenderedPage {
  const content = `## Document processing
${PROCESSING_NOTICE}

## Saved data
${STORAGE_NOTICE}

## Analytics
${ANALYTICS_NOTICE}`;

  return {
    markdown: buildMarkdownPage({
      title: "Privacy Policy — EditMyPDF",
      description: "How core tools handle files, what connected services receive and how analytics work.",
      canonicalPath: "/privacy-policy",
      content,
      related: [
        { title: "Security Architecture", href: "/security" },
        { title: "Terms of Service", href: "/terms" },
      ],
    }),
    canonical: toAbsoluteUrl("/privacy-policy"),
  };
}

function renderTermsPage(): RenderedPage {
  const content = `## Terms of Service

By accessing and using EditMyPDF ("the Service"), you agree to the following terms:

### 1. License and Permitted Use
The Service is provided free of charge for personal, educational, and commercial document editing. You may use all available tools to process documents that you have lawful rights to view and modify.

### 2. Disclaimer of Warranties
The Service is provided on an "AS IS" and "AS AVAILABLE" basis without warranty of any kind, express or implied. While our client-side algorithms are tested thoroughly, you are responsible for maintaining backups of all original documents prior to processing.

### 3. Limitation of Liability
In no event shall the authors or copyright holders of EditMyPDF be liable for any claim, damages, data loss, or other liability arising from the use of or inability to use the Service.
`;

  return {
    markdown: buildMarkdownPage({
      title: "Terms of Service — EditMyPDF",
      description: "Terms and conditions governing the use of EditMyPDF's free client-side PDF utilities.",
      canonicalPath: "/terms",
      lastUpdated: "2026-10-26",
      content,
      related: [
        { title: "Privacy Policy", href: "/privacy-policy" },
        { title: "Disclaimer", href: "/disclaimer" },
      ],
    }),
    canonical: toAbsoluteUrl("/terms"),
  };
}

function renderDisclaimerPage(): RenderedPage {
  const content = `## Disclaimer

The information and software utilities provided on EditMyPDF are for general document processing purposes only.

- **No Legal or Financial Advice**: Invoice generation, contract merging, or document redaction tools do not constitute legal or financial counsel. Users are responsible for verifying compliance with applicable statutory guidelines.
- **Client Device Performance**: Conversion and processing performance is directly dependent on client device hardware capabilities (RAM, CPU speed).
`;

  return {
    markdown: buildMarkdownPage({
      title: "Disclaimer — EditMyPDF",
      description: "Legal disclaimer regarding utility tools and document processing on EditMyPDF.",
      canonicalPath: "/disclaimer",
      content,
      related: [{ title: "Terms of Service", href: "/terms" }],
    }),
    canonical: toAbsoluteUrl("/disclaimer"),
  };
}

function renderCookiePolicyPage(): RenderedPage {
  const content = `## Cookies and analytics
${ANALYTICS_NOTICE}

## Browser storage
${STORAGE_NOTICE}`;

  return {
    markdown: buildMarkdownPage({
      title: "Cookie Policy — EditMyPDF",
      description: "Information regarding our cookie use and local browser storage usage.",
      canonicalPath: "/cookie-policy",
      content,
      related: [{ title: "Privacy Policy", href: "/privacy-policy" }],
    }),
    canonical: toAbsoluteUrl("/cookie-policy"),
  };
}

function renderAccessibilityPage(): RenderedPage {
  const content = `## Accessibility Commitment

EditMyPDF is committed to digital accessibility and designing web applications that are usable by all individuals, including people with disabilities.

### Standards & Features
- Keyboard navigation support across tool drop zones, buttons, and control panels.
- Semantic HTML markup with accessible ARIA landmarks.
- High-contrast visual modes and dark/light theme options adhering to WCAG 2.1 AA color contrast standards.
- Responsive scaling on mobile devices and screen magnifiers without breaking layout.
`;

  return {
    markdown: buildMarkdownPage({
      title: "Accessibility Statement — EditMyPDF",
      description: "Our commitment to digital accessibility, keyboard navigation, and WCAG standards.",
      canonicalPath: "/accessibility",
      content,
      related: [{ title: "About EditMyPDF", href: "/about" }],
    }),
    canonical: toAbsoluteUrl("/accessibility"),
  };
}

// ----------------------------------------------------
// Tool Page Renderer
// ----------------------------------------------------

function renderToolPage(tool: ToolItem): RenderedPage {
  const enriched = TOOL_CONTENT[tool.id];

  const intro = enriched?.intro || tool.description;
  const steps = enriched?.steps || tool.steps.map((s) => `${s.title}: ${s.desc}`);
  const features = tool.features && tool.features.length > 0 ? tool.features : [];
  const limitations = enriched?.notes || tool.limitations || [];
  const faqs = enriched?.faqs || tool.faq || [];

  let content = `## About ${tool.name}\n\n${intro}\n\n`;

  if (steps.length > 0) {
    content += `## How to Use\n\n`;
    content += formatList(steps, true) + "\n\n";
  }

  if (features.length > 0) {
    content += `## Features\n\n`;
    content += formatList(features) + "\n\n";
  }

  if (limitations.length > 0) {
    content += `## Considerations & Limitations\n\n`;
    content += formatList(limitations) + "\n\n";
  }

  if (faqs.length > 0) {
    content += `## Frequently Asked Questions\n\n`;
    for (const faq of faqs) {
      content += `### ${faq.q}\n${faq.a}\n\n`;
    }
  }

  const example = examples[tool.id as keyof typeof examples];
  if (example) {
    content += `## ${example.title}\n\n${formatList([...example.steps], true)}\n\n`;
    for (const [label, file] of example.files) {
      content += `- [${label}](${toAbsoluteUrl("/examples/" + file + ".pdf")})\n`;
    }
    content += "\n";
  }
  const capability = toolCapability(tool.id);
  content += `## Processing\n${capability?.detail || "This tool processes documents in your browser."}\n`;

  // Related tools in the same category (topically balanced)
  const related = getRelatedTools(tool.id, 5).map((t) => ({
    title: t.name,
    href: t.href,
  }));

  const rendered = buildMarkdownPage({
    title: `${tool.name} - Free & Private Online PDF Tool`,
    description: tool.description,
    canonicalPath: tool.href,
    content,
    related,
  });

  return {
    markdown: rendered,
    canonical: toAbsoluteUrl(tool.href),
  };
}

// ----------------------------------------------------
// Registry Mapping & Route Resolution
// ----------------------------------------------------

export function renderRoute(rawPath: string): RenderedPage | null {
  const path = normalizePath(rawPath);
  if (path.startsWith("/guides/")) {
    const guide = getGuide(path);
    return guide && { markdown: guide.markdown, canonical: toAbsoluteUrl(path), modified: guide.modified };
  }

  switch (path) {
    case "/":
      return renderHomePage();
    case "/ilovepdf-alternatives":
      return {
        canonical: toAbsoluteUrl(path),
        markdown: buildMarkdownPage({
          title: comparisonTitle, canonicalPath: path,
          description: "Compare free access, local processing and limits for six PDF tools.",
          content: formatTable(["Tool", "Best for", "Processing", "Access"], alternatives.map(a =>
            [`[${a.name}](${toAbsoluteUrl(a.url)})`, a.use, a.processing, a.access])),
          related: ["edit-pdf","merge-pdf","compress-pdf"].map(slug => ({
            title: slug.replace("-pdf", " PDF example"), href: "/" + slug + "#worked-example",
          })),
        }),
      };
    case "/about":
      return renderAboutPage();
    case "/how-it-works":
      return renderHowItWorksPage();
    case "/security":
      return renderSecurityPage();
    case "/faq":
      return renderFaqPage();
    case "/contact":
      return renderContactPage();
    case "/privacy-policy":
      return renderPrivacyPolicyPage();
    case "/terms":
      return renderTermsPage();
    case "/disclaimer":
      return renderDisclaimerPage();
    case "/cookie-policy":
      return renderCookiePolicyPage();
    case "/accessibility":
      return renderAccessibilityPage();
    default: {
      // Find matching tool
      const tool = PDF_TOOLS.find((t) => {
        if (t.href.includes("?")) return false;
        return normalizePath(t.href) === path;
      });
      if (tool) {
        return renderToolPage(tool);
      }
      return null;
    }
  }
}

// ----------------------------------------------------
// Route Listing for Catalog & llms.txt
// ----------------------------------------------------

export function listMarkdownRoutes(): MarkdownRouteMeta[] {
  const coreRoutes: MarkdownRouteMeta[] = [
    {
      path: "/ilovepdf-alternatives",
      url: toAbsoluteUrl("/ilovepdf-alternatives"),
      mdUrl: toAbsoluteUrl("/ilovepdf-alternatives.md"),
      title: comparisonTitle,
      description: "Compare free limits, local processing and editing features.",
      category: "informational", inLlmsFull: true,
    },
    {
      path: "/",
      url: toAbsoluteUrl("/"),
      mdUrl: toAbsoluteUrl("/index.md"),
      title: "Home",
      description: `EditMyPDF directory with ${directorySummary}.`,
      category: "core",
      inLlmsFull: true,
    },
    {
      path: "/about",
      url: toAbsoluteUrl("/about"),
      mdUrl: toAbsoluteUrl("/about.md"),
      title: "About EditMyPDF",
      description: "Background, architecture, founder information, and client-side processing philosophy.",
      category: "informational",
      inLlmsFull: true,
    },
    {
      path: "/how-it-works",
      url: toAbsoluteUrl("/how-it-works"),
      mdUrl: toAbsoluteUrl("/how-it-works.md"),
      title: "How It Works",
      description: "Local processing for core tools and exceptions for connected features.",
      category: "informational",
      inLlmsFull: true,
    },
    {
      path: "/security",
      url: toAbsoluteUrl("/security"),
      mdUrl: toAbsoluteUrl("/security.md"),
      title: "Security & Privacy Model",
      description: "Local document protection, browser storage and connected service boundaries.",
      category: "informational",
      inLlmsFull: true,
    },
    {
      path: "/faq",
      url: toAbsoluteUrl("/faq"),
      mdUrl: toAbsoluteUrl("/faq.md"),
      title: "Frequently Asked Questions",
      description: "Answers to common inquiries on file limits, device memory, privacy, and free usage.",
      category: "informational",
      inLlmsFull: true,
    },
    {
      path: "/contact",
      url: toAbsoluteUrl("/contact"),
      mdUrl: toAbsoluteUrl("/contact.md"),
      title: "Contact",
      description: "Developer contact email and support information.",
      category: "informational",
      inLlmsFull: true,
    },
    {
      path: "/privacy-policy",
      url: toAbsoluteUrl("/privacy-policy"),
      mdUrl: toAbsoluteUrl("/privacy-policy.md"),
      title: "Privacy Policy",
      description: "How local processing, optional online features and analytics handle data.",
      category: "legal",
      inLlmsFull: true,
    },
    {
      path: "/terms",
      url: toAbsoluteUrl("/terms"),
      mdUrl: toAbsoluteUrl("/terms.md"),
      title: "Terms of Service",
      description: "Permitted use, warranty disclaimers, and terms governing client-side document processing.",
      category: "legal",
      inLlmsFull: true,
    },
    {
      path: "/disclaimer",
      url: toAbsoluteUrl("/disclaimer"),
      mdUrl: toAbsoluteUrl("/disclaimer.md"),
      title: "Disclaimer",
      description: "Warranty limitations and advice regarding user responsibility for document backups.",
      category: "legal",
      inLlmsFull: true,
    },
    {
      path: "/cookie-policy",
      url: toAbsoluteUrl("/cookie-policy"),
      mdUrl: toAbsoluteUrl("/cookie-policy.md"),
      title: "Cookie Policy",
      description: "Explanation of analytics cookies and local browser storage usage.",
      category: "legal",
      inLlmsFull: true,
    },
    {
      path: "/accessibility",
      url: toAbsoluteUrl("/accessibility"),
      mdUrl: toAbsoluteUrl("/accessibility.md"),
      title: "Accessibility Statement",
      description: "Commitment to WCAG accessibility, keyboard navigation, and inclusive design.",
      category: "informational",
      inLlmsFull: true,
    },
  ];

  // Tool routes
  const toolRoutes: MarkdownRouteMeta[] = PDF_TOOLS.filter((t) => !t.href.includes("?")).map((t) => {
    const cleanPath = normalizePath(t.href);
    return {
      path: cleanPath,
      url: toAbsoluteUrl(cleanPath),
      mdUrl: toAbsoluteUrl(`${cleanPath}.md`),
      title: t.name,
      description: t.shortDesc || t.description,
      category: "tool",
      inLlmsFull: true,
    };
  });

  const guides: MarkdownRouteMeta[] = guideEntries().map(({ path, title }) => ({
    path, title, url: toAbsoluteUrl(path), mdUrl: toAbsoluteUrl(path + ".md"),
    description: title, category: "informational", inLlmsFull: false,
  }));
  return [...coreRoutes, ...toolRoutes, ...guides];
}
