import type { Language } from "@/types/finance";

export function egp(amount: number) {
  return new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function spokenEgp(amount: number, language: Language = "en") {
  const amountText = egp(Math.abs(amount));
  if (amount >= 0) return amountText;
  return `${language === "ar" ? "سالب" : "minus"} ${amountText}`;
}

export function compactEgp(amount: number) {
  return `${new Intl.NumberFormat("en-EG", { notation: "compact", maximumFractionDigits: 1 }).format(amount)} EGP`;
}
