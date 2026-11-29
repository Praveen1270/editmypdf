"use client";

import { useState } from "react";
import { Unlock, Eye, EyeOff, Loader2, FileText, AlertCircle } from "lucide-react";
import { decryptPDF } from "@pdfsmaller/pdf-decrypt";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { DropZone } from "@/components/tools/DropZone";
import { ResultCard } from "@/components/tools/ResultCard";
import { unlockPDF, checkPdfEncryption } from "@/lib/pdf/security";
import { downloadBytes } from "@/lib/files/download";
import { formatFileSize } from "@/lib/utils";

export default function UnlockPdfPage() {
  const [file, setFile] = useState<{
    name: string;
    size: number;
    bytes: Uint8Array;
    algorithm?: string;
  } | null>(null);

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [unlockNote, setUnlockNote] = useState("");

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMessage(null);
    setResultBytes(null);
    const f = files[0];

    try {
      const buffer = await f.arrayBuffer();
      const uint8 = new Uint8Array(buffer);

      const encInfo = await checkPdfEncryption(uint8);
      if (!encInfo.encrypted) {
        setErrorMessage(
          `"${f.name}" has no encryption or permission restrictions. It is already open and unlocked.`
        );
        return;
      }

      // First try stripping owner-only permission locks (empty user password)
      try {
        const stripped = await decryptPDF(uint8, "");
        setFile({
          name: f.name,
          size: f.size,
          bytes: uint8,
          algorithm: encInfo.algorithm || "Owner Restrictions",
        });
        setResultBytes(stripped);
        setUnlockNote("Printing, copying, and editing permission restrictions removed without needing an open password.");
        return;
      } catch {
        // Requires user open password
      }

      setFile({
        name: f.name,
        size: f.size,
        bytes: uint8,
        algorithm: encInfo.algorithm || "AES / RC4",
      });
    } catch (err: any) {
      setErrorMessage(`Failed to verify PDF security: ${err?.message || "File error"}`);
    }
  };

  const handleUnlock = async () => {
    if (!file) return;
    setErrorMessage(null);

    if (!password) {
      setErrorMessage("Please enter the document password.");
      return;
    }

    setIsProcessing(true);

    try {
      const decrypted = await unlockPDF(file.bytes, password);
      setResultBytes(decrypted);
      setUnlockNote("Password protection and restrictions successfully removed.");
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to decrypt PDF. Please check your password.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setPassword("");
    setResultBytes(null);
    setErrorMessage(null);
    setUnlockNote("");
  };

  const handleDownload = (customFilename?: string) => {
    if (resultBytes) {
      const cleanName = file ? file.name.replace(/^protected-/i, "") : "document.pdf";
      downloadBytes(resultBytes, customFilename || `unlocked-${cleanName}`);
    }
  };

  return (
    <ToolPageLayout
      toolId="unlock"
      toolName="Unlock PDF"
      description="Remove printing, copying, and editing restrictions from a PDF you own, or decrypt with your document password. Processed 100% locally."
    >
      {errorMessage && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span role="alert">{errorMessage}</span>
        </div>
      )}

      {resultBytes ? (
        <ResultCard
          filename={file ? `unlocked-${file.name.replace(/^protected-/i, "")}` : "unlocked.pdf"}
          filesize={resultBytes.byteLength}
          pdfBytes={resultBytes}
          notes={unlockNote || "Restrictions and encryption removed locally."}
          onDownload={handleDownload}
          onReset={handleReset}
        />
      ) : !file ? (
        <div className="space-y-4">
          <DropZone
            accept=".pdf"
            multiple={false}
            title="Drop your PDF here or click to choose a file"
            subtitle="Removes owner permission locks automatically or prompts for open password"
            onFilesSelected={handleFileSelected}
          />
          <p className="text-center text-xs text-muted-foreground">
            Use this only on documents you own or have permission to unlock.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/40 p-4">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-primary" />
              <div>
                <p className="font-semibold text-foreground text-sm">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(file.size)} · Encrypted with {file.algorithm}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-medium text-muted-foreground hover:text-destructive"
            >
              Choose different file
            </button>
          </div>

          <div className="max-w-md mx-auto space-y-4 rounded-xl border border-border bg-surface-subtle/40 p-6">
            <div className="text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-foreground">
                <Unlock className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-bold text-foreground">
                Enter Document Open Password
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                This file requires an open password to decrypt. Processing happens strictly on your device.
              </p>
            </div>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleUnlock()}
                placeholder="Enter PDF password"
                autoFocus
                className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 pr-10 text-sm text-foreground"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={handleReset}
                disabled={isProcessing}
                className="rounded-lg border border-border bg-surface px-4 py-2 text-xs font-medium text-foreground"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUnlock}
                disabled={isProcessing || !password}
                className="primary-button text-xs"
              >
                {isProcessing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Unlock className="h-3.5 w-3.5" />}
                <span>Unlock &amp; Decrypt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </ToolPageLayout>
  );
}
