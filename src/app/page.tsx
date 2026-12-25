import Link from "next/link";
import { chokingAdult as s } from "@/learn/skills/choking-adult";

const box = { maxWidth: 1080, margin: "0 auto", padding: "48px 28px 96px", display: "grid", gap: 28 } as const;
const img = { width: "100%", borderRadius: 18 } as const;

export default function Page() {
  return (
    <main style={box}>
      <h1 style={{ fontSize: 48 }}>Handfirst: что сделано к этому часу</h1>
      <p>Это первая попытка целиком. Она остановлена, дальше всё начинается заново.</p>
      <h2 style={{ fontSize: 34 }}>Первый экран</h2>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/now/hero.jpg" alt="Четыре момента первого экрана" style={img} />
      <p><Link href="/hero">Открыть его живым</Link>, он тяжёлый и может тормозить</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/now/colours.jpg" alt="Шесть цветовых гамм" style={img} />
      <h2 style={{ fontSize: 34 }}>Улица для симулятора</h2>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/now/street-a.jpg" alt="Угол улицы в Сайгоне" style={img} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/now/street-c.jpg" alt="Дома напротив кафе" style={img} />
      <h2 style={{ fontSize: 34 }}>Урок: {s.name.en}, {s.name.vi}</h2>
      <p>{s.can.en}</p>
      <h3>Признаки</h3>
      <ul style={{ display: "grid", gap: 10 }}>{s.signs.map((x) => <li key={x.id}><b>{x.name.en}</b>. {x.tells.en}</li>)}</ul>
      <h3>Шаги</h3>
      <ol style={{ display: "grid", gap: 14 }}>{s.steps.map((x) => <li key={x.id}><b>{x.name.en}</b><br />{x.moves.map((m) => m.en).join(" ")}</li>)}</ol>
    </main>
  );
}
