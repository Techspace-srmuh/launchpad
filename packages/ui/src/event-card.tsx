"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Clock3, MapPin, Plus, type LucideIcon } from "lucide-react";
import { CalendarAction } from "./event-actions";
import type { CalendarEvent } from "./calendar";

type CardProps = {
  event: CalendarEvent;
  actions: { href: string; label: string; icon: LucideIcon }[];
  children?: ReactNode;
  meta?: ReactNode;
};

function ActionMenu({ event, actions }: CardProps) {
  const menuId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function align() {
      const panel = panelRef.current;
      if (!panel || !trigger.current) return;
      const rect = trigger.current.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) panel.hidePopover();
      else position(panel);
    }
    window.addEventListener("scroll", align, { passive: true });
    window.addEventListener("resize", align);
    return () => {
      window.removeEventListener("scroll", align);
      window.removeEventListener("resize", align);
    };
  }, [open]);

  // Use the browser's top layer so adjacent cards and sticky bars cannot clip the menu.
  function position(panel: HTMLElement) {
    const bounds = trigger.current!.getBoundingClientRect();
    const titleBottom = trigger.current!.closest(".operation-title")?.getBoundingClientRect().bottom ?? bounds.bottom;
    const below = innerHeight - titleBottom - 18;
    const above = bounds.top - 18;
    const flip = below < 300 && above > below;
    const width = Math.min(256, innerWidth - 24);
    panel.style.width = width + "px";
    panel.style.left = Math.max(12, bounds.right - width) + "px";
    panel.style.top = flip ? "auto" : titleBottom + 7 + "px";
    panel.style.bottom = flip ? innerHeight - bounds.top + 7 + "px" : "auto";
    panel.style.maxHeight = Math.max(96, flip ? above : below) + "px";
  }

  return <div className="action-anchor">
    <button type="button" className="action-toggle" ref={trigger} popoverTarget={menuId}
      aria-label={"Actions for " + event.title} aria-expanded={open} aria-controls={menuId}>
      <Plus aria-hidden="true" size={22} />
    </button>
    <div ref={panelRef} popover="auto" id={menuId} className="event-menu" role="group" aria-label={"Manage " + event.title}
      onBeforeToggle={e => { if (e.newState === "open") position(e.currentTarget); }}
      onToggle={e => {
        const panel = e.currentTarget;
        const visible = e.newState === "open";
        setOpen(visible);
        if (visible) position(panel);
      }}
      onKeyDown={e => {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const options = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(":scope > a, :scope > button"));
        const next = options.indexOf(document.activeElement as HTMLElement) + (e.key === "ArrowDown" ? 1 : -1);
        options[(next + options.length) % options.length]?.focus();
      }}>
      {actions.map(({ href, label, icon: Icon }) =>
        <Link key={href} href={href}
          onClick={e => e.currentTarget.parentElement?.hidePopover()}><Icon size={18} />{label}</Link>)}
      <CalendarAction event={event} />
    </div>
  </div>;
}

export function EventCard({ event, actions, children, meta }: CardProps) {
  const path = "/events/" + event.id;
  const start = new Date(event.starts_at);
  const date = (options: Intl.DateTimeFormatOptions) =>
    start.toLocaleString("en-IN", { ...options, timeZone: "Asia/Kolkata" });
  const title = useId();
  return (
    <article className="operation-card" aria-labelledby={title}>
      <div className="operation-title">
        <time dateTime={event.starts_at} title={date({ dateStyle: "full" })}>
          <span>{date({ month: "short" })}</span>{date({ day: "2-digit" })}<small>{date({ year: "numeric" })}</small>
        </time>
        <div>
          <span className="operation-state" data-status={event.status}>{event.status}</span>
          <h3 id={title}><Link className="event-open" href={path}>{event.title}</Link></h3>
        </div>
        <ActionMenu event={event} actions={actions} />
      </div>
      <div className="operation-meta">
        <span><Clock3 />{date({ weekday: "short" })} · {date({ hour: "numeric", minute: "2-digit", hour12: true })} IST</span>
        <span><MapPin />{event.venue}</span>
        {meta}
      </div>
      {children}
    </article>
  );
}
