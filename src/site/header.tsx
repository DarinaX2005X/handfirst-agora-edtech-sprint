import Link from "next/link";
import css from "./header.module.css";

export function Header({ quiet = false }: { quiet?: boolean }) {
  return (
    <header className={css.header}>
      {!quiet && <Link href="/" className={css.name}>Handfirst</Link>}
      <nav className={css.nav} aria-label="Main">
        <Link href="/learn">Skills</Link>
        <Link href="/simulator">Simulator</Link>
        <Link href="/mine">My progress</Link>
        <Link href="/teams">For teams</Link>
      </nav>
      <button type="button" className={css.lang} lang="vi">Tiếng Việt</button>
    </header>
  );
}
