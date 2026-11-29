import React from "react";
import { ShieldCheck, HardDrive, Lock, EyeOff, Zap } from "lucide-react";

const HIGHLIGHTS = [
  {
    title: "Local PDF editing",
    desc: "Editing, merging, splitting, and converting PDFs run directly in your browser. AI tools only call Gemini when you provide a key.",
    icon: HardDrive,
  },
  {
    title: "Client-side cryptography",
    desc: "AES-256 encryption, password removal, and SHA-256 hashing execute locally via Web Crypto.",
    icon: Lock,
  },
  {
    title: "Zero file retention",
    desc: "Recent file metadata stays in local browser storage and can be cleared anytime with one click.",
    icon: EyeOff,
  },
  {
    title: "No upload wait",
    desc: "Operations run at the speed of your device CPU without queueing or server file-size gates.",
    icon: Zap,
  },
];

export function PrivacySecuritySection() {
  return (
    <section className="mt-16 sm:mt-20">
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 surface-card-shadow">
        <div className="max-w-2xl mb-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-subtle px-3 py-1 text-[11px] font-semibold text-foreground mb-3">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            <span>Privacy By Architecture</span>
          </div>
          <h2 className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.03em] text-foreground">
            Your files stay on your device
          </h2>
          <p className="mt-2 text-[14px] text-muted-foreground leading-relaxed">
            Core PDF tools run entirely in your browser. Tools that use an optional API key or peer-to-peer connection are clearly labeled.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {HIGHLIGHTS.map((h) => {
            const Icon = h.icon;
            return (
              <div
                key={h.title}
                className="rounded-xl border border-border bg-surface-subtle/60 p-4"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-border bg-surface text-primary mb-3">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <h3 className="text-[13.5px] font-semibold text-foreground mb-1">
                  {h.title}
                </h3>
                <p className="text-[12px] text-muted-foreground leading-relaxed">
                  {h.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
