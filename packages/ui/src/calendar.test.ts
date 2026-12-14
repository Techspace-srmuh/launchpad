import { expect, test } from "vitest";
import { calendarFile, canAddToCalendar, googleCalendarUrl } from "./calendar";

const event = {
  id: "abc", status: "published", title: "Apps & design + Q&A", venue: "Lab 1, Block B",
  starts_at: "2030-04-16T00:30:00+05:30", ends_at: "2030-04-16T02:30:00+05:30",
};
const url = "https://example.test/events/abc";

test("Google Calendar uses the same instants across midnight and preserves special characters", () => {
  const params = new URL(googleCalendarUrl(event, url)).searchParams;
  expect(params.get("dates")).toBe("20300415T190000Z/20300415T210000Z");
  expect(params.get("location")).toBe(event.venue);
  expect(params.get("text")).toBe(event.title);
  expect(params.get("details")).toBe(url);
});

test("iCalendar escapes text and folds long Unicode lines without splitting characters", () => {
  const title = "🚀".repeat(25) + "\r\nATTENDEE:test; x";
  const file = calendarFile({ ...event, title }, url);
  const lines = file.split("\r\n");
  expect(lines.every(line => Buffer.byteLength(line) <= 75)).toBe(true);
  expect(file.replaceAll("\r\n ", "")).toContain("SUMMARY:" + "🚀".repeat(25) + "\\nATTENDEE:test\\; x");
  expect(file).toContain("LOCATION:Lab 1\\, Block B");
  expect(lines).toContain("DTSTART:20300415T190000Z");
  expect(lines).toContain("DTEND:20300415T210000Z");
  expect(lines).toContain("UID:abc@launchpad.techspace");
  expect(file.endsWith("END:VCALENDAR\r\n")).toBe(true);
});

test("calendar actions only appear on upcoming or ongoing published and closed events", () => {
  const now = Date.parse(event.starts_at);
  expect(canAddToCalendar(event, now)).toBe(true);
  expect(canAddToCalendar(event, Date.parse(event.ends_at))).toBe(false);
  for (const status of ["draft", "completed", "cancelled"]) {
    expect(canAddToCalendar({ ...event, status }, now)).toBe(false);
  }
  expect(canAddToCalendar({ ...event, status: "closed" }, now)).toBe(true);
});
