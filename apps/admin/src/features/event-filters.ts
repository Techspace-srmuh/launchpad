import type { useIdentity } from "@launchpad/supabase";
import { CalendarDays, FilePenLine, Radio, Timer } from "lucide-react";

export const filters = [
  { id: "live", label: "Live now", detail: "Scan attendance", icon: Radio },
  { id: "week", label: "Next 7 days", detail: "Upcoming events", icon: CalendarDays },
  { id: "closing", label: "Closing soon", detail: "Sign-ups · next 24h", icon: Timer },
  { id: "drafts", label: "Drafts", detail: "Review & publish", icon: FilePenLine },
] as const;

type Client = NonNullable<ReturnType<typeof useIdentity>["client"]>;

export function eventQuery(client: Client, filter?: string, countOnly = false, now = Date.now()) {
  const query = countOnly
    ? client.from("events").select("*", { count: "exact", head: true })
    : client.from("events").select("*,registrations(count),attendance(count)").eq("attendance.checked_in", true);
  const at = (days: number) => new Date(now + days * 86400000).toISOString();
  switch (filter) {
    case "live": return query.eq("status", "published").lte("starts_at", at(0)).gt("ends_at", at(0));
    case "week": return query.eq("status", "published").gt("starts_at", at(0)).lte("starts_at", at(7));
    case "closing": return query.eq("status", "published").lte("registration_opens_at", at(0))
      .gt("registration_closes_at", at(0)).lte("registration_closes_at", at(1));
    case "drafts": return query.eq("status", "draft");
    case "upcoming": return query.eq("status", "published").gte("starts_at", at(0));
    default: return query;
  }
}
