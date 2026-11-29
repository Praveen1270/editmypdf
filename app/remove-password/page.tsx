"use client";

import { useState } from "react";
import { AlertCircle, Eye, EyeOff, FileText, KeyRound, Loader2 } from "lucide-react";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { checkPdfEncryption, unlockPDF } from "@/lib/pdf/security";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

export default function RemovePasswordPage() {
  const [file, setFile] = useState<{ name: string; size: number; bytes: Uint8Array; algorithm?: string } | null>(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);

  const handleFile = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setResultBytes(null);
    const f = files[0];
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const info = await checkPdfEncryption(bytes);
      if (!info.encrypted) {
        setErrorMessage(`"${f.name}" is not password-encrypted.`);
        return;
      }
      setFile({ name: f.name, size: f.size, bytes, algorithm: info.algorithm || "AES / RC4" });
    } catch (err: any) {
      setErrorMessage(`Failed to inspect PDF: ${err?.message || "Invalid PDF"}`);
    }
  };

  const handleRemove = async () => {
    if (!file) return;
    setErrorMessage(null);
    if (!password) {
      setErrorMessage("Enter the document open password.");
      return;
    }
    setIsProcessing(true);
    try {
      const decrypted = await unlockPDF(file.bytes, password);
      setResultBytes(decrypted);
    } catch (err: any) {
      setErrorMessage(err?.message || "Incorrect password or unsupported encryption.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setPassword("");
    setResultBytes(null);
    setErrorMessage(null);
  };

  return (
    <ToolPageLayout
      toolId="remove-password"
      toolName="Remove Password"
      description="Decrypt password-protected PDFs (RC4 & AES) locally using your document password."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {resultBytes && file ? (
        <ResultCard
          filename={`unlocked-${file.name.replace(/^protected-/i, "")}`}
          filesize={resultBytes.byteLength}
          pdfBytes={resultBytes}
          notes="Encryption removed locally. The file now opens without a password."
          onDownload={(n) => downloadBytes(resultBytes, n || `unlocked-${file.name}`)}
          onReset={reset}
        />
      ) : !file ? (
        <DropZone selectionError={errorMessage}
          accept=".pdf"
          multiple={false}
          title="Select Protected PDF"
          subtitle="Supports RC4 & AES encryption · Requires correct password · 100% private"
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-semibold text-foreground">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(file.size)} · Encrypted ({file.algorithm})
                </p>
              </div>
            </div>
            <button type="button" onClick={reset} className="text-xs text-muted-foreground hover:text-destructive">
              Change file
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">
              Document Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void handleRemove();
                }}
                placeholder="Enter password to decrypt…"
                className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 pr-10 text-sm text-foreground"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="button" disabled={isProcessing} onClick={handleRemove} className="primary-button w-full">
            {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            <span>Remove Password &amp; Decrypt</span>
          </button>
        </div>
      )}
    </ToolPageLayout>
  );
}
