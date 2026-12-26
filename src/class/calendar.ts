import { dayOf } from "./insight";

const DAY = 86_400_000;
const plain = (text: string) => text.replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n");
/** A line of a calendar file may be 75 bytes long; what is longer goes on in the next one. */
function fold(line: string): string {
  const out: string[] = [];
  let part = "";
  let size = 0;
  for (const letter of line) {
    const bytes = new TextEncoder().encode(letter).length;
    if (size + bytes > 73) {
      out.push(part);
      part = "";
      size = 0;
    }
    part += letter;
    size += bytes;
  }
  return [...out, part].join("\r\n ");
}

/**
 * Reminders for the own calendar: one after a week, then one each month, twelve times. The times carry no
 * zone, so it is seven in the evening wherever the learner is. Calendars are shared and copied to other
 * services, so the link must be one without a key.
 */
export function calendar(title: string, text: string, link: string, now: number): string {
  const at = (days: number, time: string) => `${dayOf(now + days * DAY).replace(/-/g, "")}T${time}`;
  const stamp = `${new Date(now).toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
  const event = (n: number, days: number, more: string[]) => [
    "BEGIN:VEVENT",
    `UID:${now}-${n}@handfirst`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${at(days, "190000")}`,
    `DTEND:${at(days, "191000")}`,
    ...more,
    `SUMMARY:${plain(title)}`,
    `DESCRIPTION:${plain(`${text} ${link}`)}`,
    `URL:${link}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${plain(title)}`,
    "TRIGGER:PT0S",
    "END:VALARM",
    "END:VEVENT",
  ];
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Handfirst//Practice//EN",
    "CALSCALE:GREGORIAN",
    ...event(1, 7, []),
    ...event(2, 35, ["RRULE:FREQ=MONTHLY;COUNT=12"]),
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
