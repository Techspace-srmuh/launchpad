import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { AdminDashboardEvent } from "@launchpad/supabase";
import { AdminEventCard } from "./admin-event-card";

export function DashboardEventsTable({ events }: { events: AdminDashboardEvent[] }) {
  return <>
    <div className="operations-heading">
      <h2>Recent events</h2>
      <Link href="/events">View all <ArrowRight size={16} /></Link>
    </div>
    {events.length ? <div className="operation-grid">
      {events.map(event => <AdminEventCard key={event.id} event={event} />)}
    </div> : <div className="workflow-panel">
      <h3>No events yet</h3>
      <p>Create an event to start tracking registrations and attendance.</p>
      <Link href="/events/new">Create new event</Link>
    </div>}
  </>;
}
