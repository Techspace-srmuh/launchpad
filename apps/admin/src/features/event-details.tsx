"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CalendarDays, ChevronRight, MapPin, Users } from "lucide-react";
import { BackLink, Button, CalendarAction, EventSummary } from "@launchpad/ui";
import { useIdentity, workflowError, type EventRecord } from "@launchpad/supabase";
import { eventTasks } from "./admin-event-card";

const time = (value: string) => new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export function AdminEventDetails() {
  const { eventId } = useParams<{ eventId: string }>();
  const { client } = useIdentity();
  const [data, setData] = useState<{ event: EventRecord; registered: number; present: number }>();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!client) return;
    let active = true;
    setError("");
    setData(undefined);
    void (async () => {
      const [event, registrations, attendance] = await Promise.all([
        client.from("events").select("*").eq("id", eventId).maybeSingle(),
        client.from("registrations").select("id", { head: true, count: "exact" }).eq("event_id", eventId),
        client.from("attendance").select("id", { head: true, count: "exact" }).eq("event_id", eventId).eq("checked_in", true),
      ]);
      const failure = event.error || registrations.error || attendance.error;
      if (failure) throw failure;
      if (!event.data || registrations.count === null || attendance.count === null) throw Error("Event details unavailable.");
      if (active) setData({ event: event.data as EventRecord, registered: registrations.count, present: attendance.count });
    })().catch(err => { if (active) setError(workflowError(err)); });
    return () => { active = false; };
  }, [client, eventId, version]);

  const path = "/events/" + eventId;
  const event = data?.event;
  return <section className="workflow-section">
    <BackLink href="/events">Back to events</BackLink>
    {error ? <div role="alert">{error} <Button onClick={() => setVersion(v => v + 1)}>Retry</Button></div>
      : !event || !data ? <p role="status">Loading event…</p>
      : <div className="manage-event">
        <article className="workflow-panel">
          <span className="operation-state" data-status={event.status}>{event.status}</span>
          <h1>{event.title}</h1>
          <div className="operation-meta">
            <span><CalendarDays />{time(event.starts_at)} – {time(event.ends_at)} IST</span>
            <span><MapPin />{event.venue}</span>
            <span><Users />{data.registered}{event.capacity ? " / " + event.capacity : ""} registered · {data.present} checked in</span>
          </div>
          <p className="event-copy">{event.description}</p>
          <CalendarAction event={event} />
          <EventSummary key={event.id} event={event} counts={data} />
        </article>
        <section className="workflow-panel event-operations">
          <h2>Manage event</h2>
          {eventTasks.map(({ id, label, icon: Icon }) => <Link className="operation-link" key={id} href={path + "/" + id}>
            <Icon size={19} />{label}<ChevronRight size={16} />
          </Link>)}
        </section>
      </div>}
  </section>;
}
