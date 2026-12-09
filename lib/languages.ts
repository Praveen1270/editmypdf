export const APP_LANGUAGES = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "es", name: "Spanish", nativeName: "Español" },
  { code: "fr", name: "French", nativeName: "Français" },
  { code: "de", name: "German", nativeName: "Deutsch" },
  { code: "zh", name: "Chinese (Simplified)", nativeName: "简体中文" },
  { code: "ja", name: "Japanese", nativeName: "日本語" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்" },
  { code: "bho", name: "Bhojpuri", nativeName: "भोजपुरी" },
  { code: "mai", name: "Maithili", nativeName: "मैथिली" },
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ" },
  { code: "vi", name: "Vietnamese", nativeName: "Tiếng Việt" },
  { code: "ar", name: "Arabic", nativeName: "العربية", direction: "rtl" },
  { code: "ko", name: "Korean", nativeName: "한국어" },
  { code: "ur", name: "Urdu", nativeName: "اردو", direction: "rtl" },
  { code: "pl", name: "Polish", nativeName: "Polski" },
  { code: "pt", name: "Portuguese", nativeName: "Português" },
] as const;

export type AppLocale = (typeof APP_LANGUAGES)[number]["code"];

export function getAppLanguage(code: string | null) {
  return APP_LANGUAGES.find(language => language.code === code);
}

export function getPreferredAppLocale(preferences: readonly string[]): AppLocale {
  for (const preference of preferences) {
    const code = preference.toLowerCase().split("-")[0];
    const language = getAppLanguage(code);
    if (language) return language.code;
  }
  return "en";
}

export const DOCUMENT_LANGUAGES = [
  ...APP_LANGUAGES,
  { code: "it", name: "Italian", nativeName: "Italiano" },
  { code: "ru", name: "Russian", nativeName: "Русский" },
  { code: "nl", name: "Dutch", nativeName: "Nederlands" },
] as const;
