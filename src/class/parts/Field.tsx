"use client";

import { type InputHTMLAttributes, useId } from "react";
import styles from "./Field.module.css";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** What is missing, said at the place where it is missing. */
  wrong?: string | null;
};

export function Field({ label, value, onChange, wrong, ...rest }: Props) {
  const id = useId();
  return (
    <div className={styles.field} data-wrong={!!wrong || undefined}>
      <label htmlFor={id}>{label}</label>
      <input {...rest} id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!wrong} aria-describedby={wrong ? `${id}-wrong` : undefined} />
      {wrong && (
        <p id={`${id}-wrong`} role="alert">
          {wrong}
        </p>
      )}
    </div>
  );
}
