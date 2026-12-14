import Link from "next/link";
import { FileSpreadsheet, FolderOpen, Pencil, Timer, ScanQrCode, Users } from "lucide-react";
import type { AdminDashboardEvent, EventRecord } from "@launchpad/supabase";
import { EventCard } from "@launchpad/ui";

export const eventTasks = [
  { id: "attendance", label: "Scan attendance", icon: ScanQrCode },
  { id: "participants", label: "View participants", icon: Users },
  { id: "export", label: "Export CSV", icon: FileSpreadsheet },
  { id: "materials", label: "Gallery & resources", icon: FolderOpen },
  { id: "edit", label: "Edit event", icon: Pencil },
];

type CardEvent = EventRecord | AdminDashboardEvent;

export function AdminEventCard({ event, task, showDeadline }: { event: CardEvent; showDeadline?: boolean; task?: typeof eventTasks[number] }) {
  const path = "/events/" + event.id;
  const actions = eventTasks.map(task => ({ ...task, href: path + "/" + task.id }));
  return <EventCard event={event} actions={actions} meta={
    showDeadline && "registration_closes_at" in event && <span className="closing-deadline">
      <Timer aria-hidden="true" />Sign-ups close {new Date(event.registration_closes_at).toLocaleString("en-IN", {
        day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata",
      })} IST
    </span>
  }>
      {task && <Link className="selected-task" href={path + "/" + task.id}><task.icon size={17} />{task.label}</Link>}
      {"registration_count" in event && <div className="operation-numbers">
        <Link href={path + "/participants"}>
          <span>Registrations</span>
          <strong>{event.registration_count}{event.capacity && <small> / {event.capacity}</small>}</strong>
          {event.capacity && <progress value={event.registration_count} max={event.capacity} aria-label="Registration capacity" />}
        </Link>
        <Link href={path + "/attendance"}>
          <span>Check-ins</span>
          <strong>{event.attendance_count}<small> present</small></strong>
          <progress value={event.attendance_count} max={Math.max(1, event.registration_count)} aria-label="Registered participants checked in" />
        </Link>
      </div>}
  </EventCard>;
}
