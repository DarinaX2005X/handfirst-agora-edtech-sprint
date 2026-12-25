import type { CSSProperties } from "react";
import styles from "./Switch.module.css";

/** A choice between a few things of which one is always on. */
export function Switch<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (value: T) => void }) {
  const at = options.findIndex(([v]) => v === value);
  return (
    <div className={styles.switch} role="radiogroup" aria-label={label} style={{ "--at": at, "--of": options.length } as CSSProperties}>
      <i aria-hidden="true" />
      {options.map(([v, text], i) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={v === value}
          tabIndex={v === value ? 0 : -1}
          onClick={() => onChange(v)}
          onKeyDown={(e) => {
            const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
            if (!step) return;
            e.preventDefault();
            const next = options[(i + step + options.length) % options.length][0];
            onChange(next);
            const all = e.currentTarget.parentElement?.querySelectorAll("button");
            all?.[(i + step + options.length) % options.length]?.focus();
          }}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
