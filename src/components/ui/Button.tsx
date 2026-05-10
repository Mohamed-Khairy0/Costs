import type { ButtonHTMLAttributes, PropsWithChildren } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
};

export function Button({ children, className = "", variant = "primary", ...props }: PropsWithChildren<ButtonProps>) {
  const variants = {
    primary: "bg-emerald-500 text-white shadow-glow active:bg-emerald-600",
    secondary: "bg-slate-900 text-white dark:bg-slate-800 dark:text-slate-100",
    ghost: "bg-slate-100 text-slate-700 dark:bg-white/[0.08] dark:text-slate-100",
    danger: "bg-red-500 text-white",
  };
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
