"use client";

import { useEffect } from "react";
import { recordLanding } from "@/lib/export-analytics";

export function ExportAttribution() {
  useEffect(recordLanding, []);
  return null;
}
