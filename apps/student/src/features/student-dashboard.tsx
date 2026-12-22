"use client";

import { StudentEventCard } from "./student-event-card";
import { passState } from "./pass-state";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock3, Compass, MapPin, Megaphone, ScanQrCode, Ticket } from "lucide-react";
import { Button } from "@launchpad/ui";
import { readStudentDashboard, useIdentity, workflowError, type EventRecord, type StudentDashboardData, type StudentRegisteredEvent } from "@launchpad/supabase";
import { AstronautDoodle } from "../components/space-doodles";

const eventDate = (value: string) => new Date(value).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const eventTime = (value: string) => new Date(value).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const shortDate = (value: string) => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function DashboardSection({ title, href, children }: { title: string; href: string; children: ReactNode }) {
  return <section className="student-section" aria-label={title}><div className="student-section-heading"><h2>{title}</h2><Link href={href}>View all <ArrowRight size={16} aria-hidden="true" /></Link></div>{children}</section>;
}

function FeaturedEvent({ event, registration }: { event: EventRecord | null; registration?: StudentRegisteredEvent }) {
  if (!event) return <section className="student-featured" aria-labelledby="featured-title"><div className="student-featured-copy"><span className="student-featured-kicker">WHAT'S NEXT</span><h2 id="featured-title">No upcoming events yet</h2><p>Browse past events for photos and resources.</p><div className="student-featured-actions"><Link href="/events">Explore events <ArrowRight size={16} /></Link></div></div><AstronautDoodle scene="rocket" className="student-featured-art" loading="eager" /></section>;
  return <section className="student-featured" aria-labelledby="featured-title"><div className="student-featured-copy"><span className="student-featured-kicker">{registration ? registration.checked_in ? "YOU'RE CHECKED IN" : "YOU'RE GOING" : "UPCOMING EVENT"}</span><h2 id="featured-title">{event.title}</h2><ul className="student-featured-meta"><li><CalendarDays size={16} aria-hidden="true" />{eventDate(event.starts_at)}</li><li><Clock3 size={16} aria-hidden="true" />{eventTime(event.starts_at)} – {eventTime(event.ends_at)}</li><li><MapPin size={16} aria-hidden="true" />{event.venue}</li></ul><div className="student-featured-actions">{registration ? <>{registration.checked_in ? <Link href={`/events/${event.id}/materials`}>View materials <ArrowRight size={16} /></Link> : <Link href={`/my-events/${event.id}/pass`}>View QR pass <ScanQrCode size={16} /></Link>}<Link href={`/events/${event.id}`}>Event details <ArrowRight size={16} /></Link></> : <Link href={`/events/${event.id}`}>View event <ArrowRight size={16} /></Link>}</div></div><AstronautDoodle scene="rocket" className="student-featured-art" loading="eager" /></section>;
}

export function StudentDashboard() {
  const { client, session, profile } = useIdentity();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    if (!client || !session) return;
    setLoading(true);
    setError("");
    void readStudentDashboard(client, session.user.id)
      .then((result) => { if (active) setData(result); })
      .catch((failure: unknown) => { if (active) setError(workflowError(failure)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [client, session, version]);

  const now = Date.now();
  const hour = new Date(now).getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || "Explorer";
  const nextRegistration = data?.registrations.filter((item) => item.event && passState(item.event, now) === "Available").sort((a, b) => Date.parse(a.event!.starts_at) - Date.parse(b.event!.starts_at))[0];
  const featured = nextRegistration?.event ?? data?.upcomingEvents[0] ?? null;
  const upcoming = data?.upcomingEvents.filter((event) => event.id !== featured?.id).slice(0, 2) ?? [];
  const myEvents = data?.registrations.filter((item) => item.event && item.event.id !== nextRegistration?.event?.id).slice(0, 2) ?? [];

  return <div className="student-dashboard">
    <section className="student-dashboard-intro" aria-labelledby="dashboard-greeting">
      <div>
        <h1 id="dashboard-greeting">{greeting}, <span>{firstName}!
          <svg viewBox="0 0 140 12" preserveAspectRatio="none" aria-hidden="true">
            <path d="M3 9 Q57 -1 137 7" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          </svg>
        </span></h1>
        <p><CalendarDays size={15} aria-hidden="true" />{new Date(now).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
      </div>
      <AstronautDoodle scene="coding" className="student-dashboard-intro-art" priority />
    </section>

    {loading ? <div className="student-dashboard-skeleton" role="status" aria-label="Loading dashboard"><span /><span /><span className="sr-only">Loading your events and announcements.</span></div> : error ? <div className="student-dashboard-error"><p role="alert">Your dashboard could not be loaded. {error}</p><Button variant="outline" onClick={() => setVersion((value) => value + 1)}>Try again</Button></div> : data && <>
      <div className="student-dashboard-main"><FeaturedEvent event={featured} registration={nextRegistration} /><section className="student-next-panel" aria-label="Quick actions">
        <h2>Quick actions</h2>
        <Link href="/my-events"><Ticket />My events <ArrowRight /></Link>
        {nextRegistration?.event
          ? <Link href={`/events/${nextRegistration.event.id}/materials`}><Compass />Gallery &amp; resources <ArrowRight /></Link>
          : <Link href="/events"><Compass />Explore events <ArrowRight /></Link>}
        <Link href="/announcements"><Megaphone />Announcements <ArrowRight /></Link>
      </section></div>

      {upcoming.length > 0 && <DashboardSection title="Upcoming Events" href="/events"> <div className="student-dashboard-grid">{upcoming.map((event) => <StudentEventCard event={event} key={event.id} />)}</div></DashboardSection>}

      {myEvents.length > 0 && <DashboardSection title="My Events" href="/my-events"> <div className="student-dashboard-grid">{myEvents.map((item) => item.event && <StudentEventCard event={item.event} registered key={item.registration_id} />)}</div></DashboardSection>}

      <DashboardSection title="Announcements" href="/announcements">{data.recentAnnouncements.length ? <div className="student-dashboard-grid">{data.recentAnnouncements.slice(0, 2).map((item) => <Link key={item.id} className="student-dashboard-notice" href={`/announcements#announcement-${item.id}`}><span className="student-card-icon"><Megaphone size={18} aria-hidden="true" /></span><span><strong>{item.title}</strong><small>{item.body}</small><time dateTime={item.published_at}>{shortDate(item.published_at)}</time></span><ArrowRight size={17} aria-hidden="true" /></Link>)}</div> : <div className="student-empty"><Megaphone size={20} aria-hidden="true" /><span>Club updates and event announcements will appear here.</span></div>}</DashboardSection>
    </>}
  </div>;
}
