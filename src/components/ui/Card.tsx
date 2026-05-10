import type { HTMLAttributes, PropsWithChildren } from "react";

type CardProps = HTMLAttributes<HTMLElement> & {
  className?: string;
};

export function Card({ children, className = "", ...props }: PropsWithChildren<CardProps>) {
  return (
    <section className={`glass rounded-2xl p-4 shadow-sm dark:shadow-black/20 ${className}`} {...props}>
      {children}
    </section>
  );
}
