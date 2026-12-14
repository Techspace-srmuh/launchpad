"use client";

import { BackLink, CalendarAction, EventSummary } from "@launchpad/ui";

import { StudentEventCard } from "./student-event-card";
import { passState } from "./pass-state";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";
import { Button } from "@launchpad/ui";
import { isProfileComplete, readEvents, useIdentity, workflowError, type EventRecord, type RegistrationRecord } from "@launchpad/supabase";

import { StudentEventQr } from "./attendance";
import { AstronautDoodle } from "../components/space-doodles";

const cacheEnabled = process.env.NEXT_PUBLIC_MAIN_EVENTS_CACHE_ENABLED === "true";
const date = (value: string) => new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

function registrationState(event: EventRecord, now: number) {
  if (event.status !== "published") return event.status === "cancelled" ? "Cancelled" : "Registration closed";
  if (now < Date.parse(event.registration_opens_at)) return "Opens soon";
  if (now >= Date.parse(event.registration_closes_at)) return "Registration closed";
  return "Registration open";
}

export function StudentEvents({ mine = false }: { mine?: boolean }) {
  const { client, session } = useIdentity();
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState("");
  const [timeFilter, setTimeFilter] = useState<"all" | "upcoming" | "past">("all");
  const [activityFilter, setActivityFilter] = useState<"all" | "open" | "checked_in">("all");
  const [attendanceByEvent, setAttendanceByEvent] = useState<Record<string, boolean>>({});
  useEffect(() => {
    let active = true;
    if (!client || !session) return;
    setLoading(true); setError("");
    void (async () => {
      let rows: EventRecord[];
      if (mine) {
        const registrations = await client.from("registrations").select("event_id").eq("user_id", session.user.id).order("created_at", { ascending: false }).order("id").range(page * 100, page * 100 + 99);
        if (registrations.error) throw registrations.error;
        const ids = (registrations.data ?? []).map((row: { event_id: string }) => row.event_id);
        if (!ids.length) rows = [];
        else {
          const [result, attendance] = await Promise.all([
            client.from("events").select("*").in("id", ids).order("starts_at"),
            client.from("attendance").select("event_id,checked_in").eq("user_id", session.user.id).in("event_id", ids),
          ]);
          if (result.error) throw result.error;
          if (attendance.error) throw attendance.error;
          rows = result.data as EventRecord[];
          if (active) setAttendanceByEvent(Object.fromEntries((attendance.data ?? []).map((row: { event_id: string; checked_in: boolean }) => [row.event_id, row.checked_in])));
        }
      } else rows = await readEvents(client, cacheEnabled, undefined, page * 100);
      if (active) setEvents(rows);
    })().catch((failure: unknown) => { if (active) setError(workflowError(failure)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [client, session, mine, version, page]);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const now = Date.now();
  const visibleEvents = events.filter((event) => {
    const matchesQuery = !normalizedQuery || `${event.title} ${event.description} ${event.venue}`.toLocaleLowerCase().includes(normalizedQuery);
    const upcoming = Date.parse(event.ends_at) >= now;
    const matchesActivity = activityFilter === "all" || (mine ? event.status !== "cancelled" && attendanceByEvent[event.id] === true : registrationState(event, now) === "Registration open");
    return matchesQuery && matchesActivity && (timeFilter === "all" || (timeFilter === "upcoming" ? upcoming : !upcoming));
  });
  return <section className="workflow-section events-page"><div className="workflow-heading events-heading"><div><span className="eyebrow">{mine ? "YOUR EVENT RECORD" : "FIND YOUR NEXT MOMENT"}</span><h1>{mine ? "My events" : "Explore events"}</h1><p>{mine ? "Everything you joined, ready when you need it." : "Discover what’s happening around TechSpace."}</p></div><Button variant="outline" onClick={() => setVersion((value) => value + 1)}>Refresh</Button></div>
    <div className="event-filters"><label className="event-search"><Search size={19} aria-hidden="true" /><span className="sr-only">Search events on this page</span><input id="event-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search events on this page..." /></label><div className="event-filter-tabs" role="group" aria-label="Filter events by date"><button type="button" aria-pressed={timeFilter === "all"} onClick={() => setTimeFilter("all")}>All dates</button><button type="button" aria-pressed={timeFilter === "upcoming"} onClick={() => setTimeFilter("upcoming")}>Upcoming</button><button type="button" aria-pressed={timeFilter === "past"} onClick={() => setTimeFilter("past")}>Past</button></div><div className="event-filter-tabs" role="group" aria-label={mine ? "Filter by attendance" : "Filter by registration"}><button type="button" aria-pressed={activityFilter === "all"} onClick={() => setActivityFilter("all")}>{mine ? "All my events" : "All availability"}</button><button type="button" aria-pressed={activityFilter === (mine ? "checked_in" : "open")} onClick={() => setActivityFilter(mine ? "checked_in" : "open")}>{mine ? "Checked in" : "Registration open"}</button></div></div>
    {!loading && !error && <p className="results-summary" role="status">Showing {visibleEvents.length} of {events.length} {mine ? "registered" : "published"} events on this page.</p>}
    {loading ? <div className="workflow-panel state-panel" role="status">Loading events…</div> : error ? <div className="workflow-panel state-panel"><p role="alert">{error}</p><Button variant="outline" onClick={() => setVersion((value) => value + 1)}>Retry</Button></div> : !visibleEvents.length ? <div className="workflow-panel event-empty"><AstronautDoodle scene={mine ? "flag" : "telescope"} /><div><h2>{query || timeFilter !== "all" || activityFilter !== "all" ? "No events match your filters." : mine ? "Your story starts here." : "Nothing on the calendar yet."}</h2><p>{query || timeFilter !== "all" || activityFilter !== "all" ? "Try a different search or filter." : mine ? "Join an event and it will appear here with your QR and check-in details." : "Published TechSpace events will show up here. Check back soon."}</p>{(query || timeFilter !== "all" || activityFilter !== "all") && <Button variant="outline" onClick={() => { setQuery(""); setTimeFilter("all"); setActivityFilter("all"); }}>Clear filters</Button>}{mine && !query && timeFilter === "all" && activityFilter === "all" && <Button asChild><Link href="/events">Explore events <ArrowRight size={16} /></Link></Button>}</div></div> : <div className="event-grid student-event-grid">{visibleEvents.map(event => <StudentEventCard key={event.id} event={event} registered={mine} />)}</div>}
    {!loading && !error && (page > 0 || events.length >= 100) && <div className="workflow-actions"><Button variant="outline" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous page</Button><span>Page {page + 1}</span><Button variant="outline" disabled={events.length < 100} onClick={() => setPage((value) => value + 1)}>Next page</Button></div>}
  </section>;
}

export function StudentEventDetail() {
  const { eventId } = useParams<{ eventId?: string }>();
  const { client, session, profile } = useIdentity();
  const [event, setEvent] = useState<EventRecord | null>(null);
  const [registration, setRegistration] = useState<RegistrationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    if (!client || !session || !eventId) return;
    setLoading(true); setError(""); setEvent(null); setRegistration(null); setMessage("");
    void Promise.all([
      readEvents(client, cacheEnabled, eventId),
      client.from("registrations").select("*").eq("event_id", eventId).eq("user_id", session.user.id).maybeSingle(),
    ]).then(([events, result]) => {
      if (result.error) throw result.error;
      if (active) { setEvent(events[0] ?? null); setRegistration(result.data as RegistrationRecord | null); }
    }).catch((failure: unknown) => { if (active) setError(workflowError(failure)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [client, session, eventId, version]);
  async function register() {
    if (!client || !event) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await client.rpc("register_for_event", { p_event_id: event.id });
      if (result.error) throw result.error;
      setRegistration(result.data as RegistrationRecord); setMessage("Registration confirmed.");
    } catch (failure) { setError(workflowError(failure)); }
    finally { setBusy(false); }
  }
  const state = event && passState(event, Date.now());
  const open = event && registrationState(event, Date.now()) === "Registration open";
  if (loading) return <section className="workflow-section"><div className="workflow-panel state-panel" role="status">Loading event…</div></section>;
  return <section className="workflow-section event-detail-page"><BackLink href="/events">Back to events</BackLink>{event ? <article className="workflow-panel event-detail-card"><div className="event-detail-intro"><span className="operation-state" data-status={event.status}>{event.status}</span><h1>{event.title}</h1><p className="event-description">{event.description}</p><EventSummary key={event.id} event={event} /></div><div className="event-detail-layout"><div><h2>Event details</h2><dl className="event-facts"><dt>When</dt><dd>{date(event.starts_at)} – {date(event.ends_at)}</dd><dt>Venue</dt><dd>{event.venue}</dd><dt>Registration</dt><dd>{date(event.registration_opens_at)} – {date(event.registration_closes_at)}</dd><dt>Capacity</dt><dd>{event.capacity ?? "No capacity limit"}</dd></dl><div className="event-utilities"><CalendarAction event={event} />{event.poster_url?.startsWith("https://") && <a className="event-materials-link" href={event.poster_url} target="_blank" rel="noopener noreferrer">View event poster <ArrowRight size={16} /></a>}<Link className="event-materials-link" href={`/events/${event.id}/materials`}>Gallery & resources <ArrowRight size={16} /></Link></div></div><aside className="event-registration-panel"><h2>{registration ? state === "Available" ? "You’re going" : state : "Join this event"}</h2>
    {registration ? (
      <>
        {state === "Available" && <p role="status">You are registered for this event.</p>}
        {state === "Available" ? <><Button asChild><Link href={`/my-events/${event.id}/pass`}>Open QR pass <ArrowRight size={16} /></Link></Button><StudentEventQr eventId={event.id} /></> : <p>{state === "Event ended" ? "This event has ended. Your pass is no longer available." : "Check-in is unavailable for this event."}</p>}
      </>
    ) : <><p>{!isProfileComplete(profile) ? <>Complete your <Link href="/profile">student profile</Link> before registering.</> : open ? "Registration is open. Availability is confirmed when you register." : registrationState(event, Date.now()) === "Opens soon" ? `Registration opens ${date(event.registration_opens_at)}.` : registrationState(event, Date.now()) === "Cancelled" ? "This event has been cancelled." : "Registration is closed for this event."}</p><Button disabled={busy || !open || !isProfileComplete(profile)} onClick={() => void register()}>{busy ? "Registering…" : "Register for event"}</Button></>}
    {message && <p role="status">{message}</p>}</aside></div></article> : !error ? <div className="workflow-panel state-panel"><h1>Event unavailable</h1><p>This event is not available to view.</p></div> : null}
    {error && <p role="alert">{error}</p>}<Button variant="outline" onClick={() => setVersion((value) => value + 1)}>Refresh event</Button>
  </section>;
}
