"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { X, Bell, ArrowUpRight, Calendar } from "lucide-react";

export interface AnnouncementItem {
  id: string;
  event_id: string | null;
  title: string;
  body: string;
  link_url: string | null;
  audience: "all_students" | "event_registrants";
  published_at: string;
}

interface AnnouncementModalProps {
  announcement: AnnouncementItem | null;
  onClose: () => void;
}

export function AnnouncementModal({ announcement, onClose }: AnnouncementModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !announcement) return;
    dialog.showModal();
    return () => dialog.close();
  }, [announcement]);

  if (!announcement) return null;

  const formattedDate = new Date(announcement.published_at).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

  return (
    <dialog ref={ref} aria-labelledby="announcement-modal-title"
      className="announcement-modal-backdrop"
      onCancel={onClose}
      onClick={onClose}
    >
      <div
        className="announcement-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="announcement-modal-header">
          <div className="announcement-modal-meta">
            <span className="announcement-modal-badge">
              <Bell size={13} aria-hidden="true" />
              {announcement.audience === "all_students" ? "Club Announcement" : "Event Update"}
            </span>
            <time dateTime={announcement.published_at}>{formattedDate}</time>
          </div>
          <button
            type="button"
            className="announcement-modal-close"
            onClick={onClose}
            aria-label="Close announcement dialog"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="announcement-modal-body">
          <h2 id="announcement-modal-title" className="announcement-modal-title">
            {announcement.title}
          </h2>
          <p className="announcement-modal-text">{announcement.body}</p>
        </div>

        <div className="announcement-modal-footer">
          {announcement.event_id && (
            <Link
              href={`/events/${announcement.event_id}`}
              onClick={onClose}
              className="announcement-modal-btn primary"
            >
              <Calendar size={15} aria-hidden="true" />
              <span>View Event</span>
            </Link>
          )}

          {announcement.link_url && (
            <a
              href={announcement.link_url}
              target="_blank"
              rel="noopener noreferrer"
              className="announcement-modal-btn outline"
            >
              <span>Open Resource</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            className="announcement-modal-btn secondary"
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}
