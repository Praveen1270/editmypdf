import { ShieldCheck } from "lucide-react";

interface PrivacyBadgeProps {
  className?: string;
}

export function PrivacyBadge({ className = "" }: PrivacyBadgeProps) {
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs text-muted-foreground ${className}`}
    >
      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-foreground stroke-[2]" />
      <span>
        <strong className="font-bold text-foreground">Local PDF tools.</strong> Merge, split and edit documents on your device.
      </span>
    </div>
  );
}
