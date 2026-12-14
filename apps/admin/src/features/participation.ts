import type { EventRecord, useIdentity } from "@launchpad/supabase";

type Client = NonNullable<ReturnType<typeof useIdentity>["client"]>;
type HistoryEvent = Pick<EventRecord, "id" | "title" | "status" | "starts_at" | "ends_at">;

export function participation(event: Pick<HistoryEvent, "status" | "ends_at">, present: boolean, now: number) {
  if (event.status === "cancelled") return "Cancelled";
  if (present) return "Attended";
  if (event.status === "completed" || Date.parse(event.ends_at) <= now) return "No check-in";
  return "Pending";
}

export async function readHistory(client: Client, userId: string, signal: AbortSignal) {
  const now = Date.now();
  const result: (HistoryEvent & { outcome: ReturnType<typeof participation> })[] = [];
  for (let start = 0; ; start += 100) {
    const registrations = await client.from("registrations").select("event_id").eq("user_id", userId)
      .order("event_id").range(start, start + 99).abortSignal(signal);
    if (registrations.error) throw registrations.error;
    const ids = (registrations.data ?? []).map(row => row.event_id as string);
    if (!ids.length) break;
    const [events, attendance] = await Promise.all([
      client.from("events").select("id,title,status,starts_at,ends_at").in("id", ids).abortSignal(signal),
      client.from("attendance").select("event_id").eq("user_id", userId).eq("checked_in", true).in("event_id", ids).abortSignal(signal),
    ]);
    if (events.error || attendance.error) throw events.error || attendance.error;
    if (events.data?.length !== ids.length) throw Error("Some event records are unavailable. Try refreshing.");
    const attended = new Set(attendance.data?.map(row => row.event_id));
    for (const event of events.data as HistoryEvent[]) {
      result.push({ ...event, outcome: participation(event, attended.has(event.id), now) });
    }
    if (ids.length < 100) break;
  }
  return result.sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at));
}
