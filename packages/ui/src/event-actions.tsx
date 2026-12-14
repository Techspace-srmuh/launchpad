"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, CalendarPlus, ChevronLeft, Download, X } from "lucide-react";
import { calendarFile, canAddToCalendar, googleCalendarUrl, type CalendarEvent } from "./calendar";

export function BackLink({ href, children }: { href: string; children: string }) {
  return <Link className="back-link" href={href}><ChevronLeft aria-hidden="true" size={18} />{children}</Link>;
}

export function CalendarAction({ event }: { event: CalendarEvent }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [links, setLinks] = useState<{ google: string; apple: string } | null>(null);
  useEffect(() => {
    if (!links) return;
    dialog.current?.showModal();
    return () => URL.revokeObjectURL(links.apple);
  }, [links]);

  if (!canAddToCalendar(event)) return null;
  function open() {
    const url = new URL("/events/" + encodeURIComponent(event.id), window.location.origin);
    const file = new Blob([calendarFile(event, url.href)], { type: "text/calendar;charset=utf-8" });
    setLinks({ google: googleCalendarUrl(event, url.href), apple: URL.createObjectURL(file) });
  }

  return <>
    <button type="button" className="calendar-action" aria-haspopup="dialog" onClick={open}>
      <CalendarPlus size={17} aria-hidden="true" />Add to calendar
    </button>
    {links && <dialog ref={dialog} aria-label="Add to calendar" className="calendar-sheet"
      onClose={() => setLinks(null)} onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div>
        <header><h2>Add to calendar</h2>
          <button type="button" aria-label="Close calendar options" onClick={() => dialog.current?.close()}><X size={19} /></button>
        </header>
        <strong>{event.title}</strong>
        <p>{new Date(event.starts_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })} IST · {event.venue}</p>
        <a href={links.google} target="_blank" rel="noopener noreferrer">
          <CalendarDays /><span>Google Calendar<small>Review and save in Google</small></span><ArrowUpRight />
        </a>
        <a href={links.apple} download={"launchpad-" + event.id + ".ics"}>
          <CalendarPlus /><span>Apple Calendar<small>Download the .ics file to import</small></span><Download />
        </a>
        <p>Saving a copy won’t register you or sync later changes.</p>
      </div>
    </dialog>}
  </>;
}
