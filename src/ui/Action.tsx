import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Way } from "@/words/way";
import styles from "./Action.module.css";

type Look = { tone?: "shirt" | "paper" | "wall" | "floor"; small?: boolean; wide?: boolean; size?: "large" };

const look = ({ tone = "shirt", small, wide, size }: Look) =>
  [styles.action, tone !== "shirt" && styles[tone], small && styles.small, size === "large" && styles.large, wide && styles.wide].filter(Boolean).join(" ");

export function ActionLink({ href, children, ...rest }: Look & { href: string; children: ReactNode }) {
  return (
    <Way href={href} className={look(rest)}>
      {children}
    </Way>
  );
}

export function Action({ tone, small, wide, size, ...rest }: Look & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...rest} className={look({ tone, small, wide, size })} />;
}
