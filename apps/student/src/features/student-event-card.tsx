import { BookOpen, FolderOpen, ScanQrCode } from "lucide-react";
import { EventCard } from "@launchpad/ui";
import type { EventRecord } from "@launchpad/supabase";
import { passState } from "./pass-state";

export function StudentEventCard({ event, registered }: { event: EventRecord; registered?: boolean }) {
  const path = "/events/" + event.id;
  const actions = [
    { href: path, label: "Event details", icon: BookOpen },
    { href: path + "/materials", label: "Gallery & resources", icon: FolderOpen },
  ];
  if (registered && passState(event, Date.now()) === "Available") {
    actions.unshift({ href: "/my-events/" + event.id + "/pass", label: "View QR pass", icon: ScanQrCode });
  }
  return <EventCard event={event} actions={actions} />;
}
