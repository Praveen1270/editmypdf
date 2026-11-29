"use client";

import React from "react";
import { HomeHero } from "./HomeHero";
import { ToolDirectory } from "./ToolDirectory";
import { PrivacySecuritySection } from "./PrivacySecuritySection";
import { FaqSection } from "./FaqSection";

export function HomeClient() {
  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 sm:px-8 py-6 sm:py-10">
      <HomeHero />

      <ToolDirectory />

      <PrivacySecuritySection />

      <FaqSection />
    </div>
  );
}
