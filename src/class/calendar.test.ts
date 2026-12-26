import { expect, it } from "vitest";
import { calendar } from "./calendar";

it("writes a calendar file that keeps to the rules", () => {
  const text = calendar("Năm phút sơ cứu", "Đặt một cái gối xuống sàn, rồi mở trang này:", `https://example.org/vi/class/${"x".repeat(22)}`, Date.parse("2027-01-31T08:00:00"), "abc");
  const lines = text.split("\r\n");
  expect(text).not.toMatch(/[^\r]\n/);
  expect(lines.every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  expect(text.replace(/\r\n /g, "")).toContain("DESCRIPTION:Đặt một cái gối xuống sàn\\, rồi mở trang này: https://");
  expect(text).toContain("DTSTART:20270207T190000");
  expect(text).toContain("RRULE:FREQ=MONTHLY;COUNT=12");
});
