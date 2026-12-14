export interface CalendarEvent {
  id: string;
  title: string;
  venue: string;
  starts_at: string;
  ends_at: string;
  status: string;
}

export function canAddToCalendar(event: CalendarEvent, now = Date.now()) {
  const end = Date.parse(event.ends_at);
  return ["published", "closed"].includes(event.status) && end > now && Date.parse(event.starts_at) < end;
}

function timestamp(value: string) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

// Share only scheduling details. Never pass through a session, profile or pass URL.
export function googleCalendarUrl(event: CalendarEvent, eventUrl: string) {
  const url = new URL("https://calendar.google.com/calendar/r/eventedit");
  url.search = new URLSearchParams({
    action: "TEMPLATE", text: event.title, location: event.venue,
    dates: timestamp(event.starts_at) + "/" + timestamp(event.ends_at),
    stz: "Asia/Kolkata", etz: "Asia/Kolkata", details: eventUrl,
  }).toString();
  return url.href;
}

function escapeText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/[,;]/g, char => "\\" + char);
}

// RFC 5545 folds at 75 octets, including the leading space on continuation lines.
function fold(line: string) {
  const encoder = new TextEncoder();
  let bytes = 0;
  let result = "";
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) { result += "\r\n "; bytes = 1; }
    bytes += size;
    result += char;
  }
  return result;
}

export function calendarFile(event: CalendarEvent, eventUrl: string, generated = new Date()) {
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//TechSpace//Launchpad//EN", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", "UID:" + encodeURIComponent(event.id) + "@launchpad.techspace",
    "DTSTAMP:" + timestamp(generated.toISOString()), "DTSTART:" + timestamp(event.starts_at),
    "DTEND:" + timestamp(event.ends_at), "SUMMARY:" + escapeText(event.title),
    "LOCATION:" + escapeText(event.venue), "DESCRIPTION:" + escapeText(eventUrl),
    "URL:" + new URL(eventUrl).href, "END:VEVENT", "END:VCALENDAR", "",
  ].map(fold).join("\r\n");
}
