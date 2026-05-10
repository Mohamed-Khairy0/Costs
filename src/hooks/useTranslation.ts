import { useAppStore } from "@/store/appStore";
import { t, type TranslationKey } from "@/i18n/dictionary";

export function useTranslation() {
  const language = useAppStore((state) => state.settings.language);
  return {
    language,
    dir: language === "ar" ? "rtl" : "ltr",
    t: (key: TranslationKey) => t(language, key),
    label: (key: string) => t(language, key as TranslationKey) ?? key,
  };
}
