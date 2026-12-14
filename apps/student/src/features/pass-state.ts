import type { EventRecord } from "@launchpad/supabase";

export function passState(event: Pick<EventRecord, "status" | "ends_at">, now: number) {
  if (event.status === "cancelled") return "Cancelled";
  if (event.status === "completed" || Date.parse(event.ends_at) < now) return "Event ended";
  return event.status === "published" ? "Available" : "Pass unavailable";
}
