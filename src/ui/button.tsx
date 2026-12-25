import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import css from "./button.module.css";

interface Shape {
  tone?: "tomato" | "teal" | "butter";
  small?: boolean;
  wide?: boolean;
  children: ReactNode;
}

const shape = ({ tone = "tomato", small, wide }: Omit<Shape, "children">) =>
  [css.button, tone !== "tomato" && css[tone], small && css.small, wide && css.wide].filter(Boolean).join(" ");

export function Button({ tone, small, wide, children, ...rest }: Shape & ComponentProps<"button">) {
  return (
    <button type="button" className={shape({ tone, small, wide })} {...rest}>
      {children}
    </button>
  );
}

export function ButtonLink({ tone, small, wide, children, href, ...rest }: Shape & { href: string } & Omit<ComponentProps<typeof Link>, "href">) {
  return (
    <Link href={href} className={shape({ tone, small, wide })} {...rest}>
      {children}
    </Link>
  );
}
