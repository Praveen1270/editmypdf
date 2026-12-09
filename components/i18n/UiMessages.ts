"use client";

import { createContext } from "react";
import type { Messages } from "@/lib/i18n/messages";

export const UiMessages = createContext<Messages>({});
