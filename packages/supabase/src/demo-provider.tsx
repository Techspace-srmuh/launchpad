"use client";

import { createClient, type Session } from "@supabase/supabase-js";
import { useEffect, useState, type ReactNode } from "react";
import { IdentityContext } from "./identity-context";
import type { ProfileRecord } from "./workflows";

type Row = Record<string, string | number | boolean | null>;
const id = (index: number) => "00000000-0000-4000-8000-" + String(index).padStart(12, "0");
const date = (hours = 0) => new Date(Date.now() + hours * 3600000).toISOString();

function seed() {
  const events = ["Designing for iOS", "Build a web app", "Open Source Meetup", "Creative Coding Lab"].map((title, i) => {
    const start = [24, 72, 140, -48][i];
    return {
      id: id(i + 1), title, venue: ["Design Studio", "Lab 3", "Main Auditorium", "Lab 2"][i],
      description: ["Prototype a mobile interface with accessible gestures and smooth transitions.",
        "Bring your laptop and build a small project with React and TypeScript.",
        "Meet maintainers and make your first open source contribution.",
        "Explore generative graphics and motion with JavaScript."][i],
      starts_at: date(start), ends_at: date(start + 2), status: i === 3 ? "completed" : "published",
      registration_opens_at: date(-120), registration_closes_at: date(start - 1), capacity: 40,
    };
  });
  const profiles = ["Aarav Shah", "Mira Rao", "Isha Roy", "Rohan Sen", "Anya Das", "Dev Patel"].map((full_name, i) => ({
    user_id: id(i + 10), full_name, roll_number: "DEMO00" + i, department: "Computer Science",
    course: "B.Tech", branch: "CSE", section: "A", mobile_number: "9000000000", academic_year: 2, verification_status: "unverified",
  }));
  const registrations = events.flatMap((event, i) => profiles.slice(i === 1 || i === 2 ? 1 : 0, [5, 4, 3, 6][i])
    .map((person, j) => ({ id: id(100 + i * 10 + j), user_id: person.user_id, event_id: event.id, created_at: date(-80 + j) })));
  const attendance = registrations.filter(row => row.event_id === id(4)).slice(0, 5).map(row => ({
    ...row, attendance_id: row.id, registration_id: row.id, checked_in: true, checked_at: date(-48),
  }));
  const announcements = [
    { id: id(21), title: "Design workshop checklist", body: "Bring a charged laptop and a sketchbook. We’ll provide the prototyping files.",
      audience: "event_registrants", event_id: id(1), published_at: date(-3) },
    { id: id(22), title: "Meetup registrations are open", body: "Choose a project to work on with the club this week.",
      audience: "all_students", event_id: null, published_at: date(-20) },
  ];
  const event_materials = events.map((event, i) => ({ id: id(30 + i), event_id: event.id, kind: "resource", published: true,
    display_order: 1, label: "Workshop reading · MDN Web Docs", url: "https://developer.mozilla.org/" }));
  return { events, registrations, profiles, announcements, attendance, event_materials };
}

// Reuse the query builder with an in-memory transport. No upstream connection or real session.
function createDemo(admin: boolean) {
  const tables: Record<string, Row[]> = seed();
  const { events, registrations, profiles, announcements, attendance, event_materials } = tables;
  const me = profiles[admin ? 1 : 0];
  const email = admin ? "admin@example.test" : "student@example.test";
  const access = [{ email, active: true, user_id: me.user_id, updated_at: date() }];
  let sequence = 500;
  const session: Session = {
    access_token: "", refresh_token: "", token_type: "bearer", expires_in: 0,
    user: { id: String(me.user_id), email, app_metadata: {}, user_metadata: {}, aud: "demo", created_at: date() },
  };

  function rpc(name: string, args: Row & { p_event?: Row }) {
    const fields = Object.fromEntries(Object.entries(args).map(([key, value]) => [key.slice(2), value]));
    const eventId = args.p_event_id;
    const participants = registrations.filter(r => r.event_id === eventId);
    if (name === "save_profile") {
      Object.assign(me, fields, { roll_number: me.roll_number });
      return me;
    }
    if (name === "register_for_event") {
      if (participants.some(r => r.user_id === me.user_id)) throw Error("ALREADY_REGISTERED");
      const row = { id: id(++sequence), event_id: eventId, user_id: me.user_id, created_at: date() };
      registrations.unshift(row);
      return row;
    }
    if (!admin) throw Error("ADMIN_REQUIRED");
    switch (name) {
      case "admin_get_dashboard_summary":
        return {
          total_events: events.length, total_registrations: registrations.length,
          total_check_ins: attendance.filter(a => a.checked_in).length,
          upcoming_events: events.filter(e => e.status === "published" && String(e.starts_at) >= date()).length,
          recent_announcements: announcements.slice(0, 3),
          events: events.slice(0, 10).map(e => ({ ...e,
            registration_count: registrations.filter(r => r.event_id === e.id).length,
            attendance_count: attendance.filter(a => a.event_id === e.id && a.checked_in).length,
          })),
        };
      case "admin_list_access": return access;
      case "admin_set_access": {
        const entry = access.find(a => a.email === args.p_email);
        if (args.p_email === email && !args.p_active) throw Error("SELF_REVOKE_NOT_ALLOWED");
        if (args.p_email !== "student@example.test" && !entry) throw Error("ACCOUNT_NOT_FOUND");
        if (entry) Object.assign(entry, { active: args.p_active, updated_at: date() });
        else access.push({ email: "student@example.test", user_id: id(10), active: true, updated_at: date() });
        return true;
      }
      case "admin_email_progress": return { campaigns: [], worker: { last_seen_at: null, last_error: null } };
      case "admin_save_event": {
        const event = args.p_event!;
        if (event.starts_at! >= event.ends_at! || event.registration_opens_at! >= event.registration_closes_at!) throw Error("Check the date order.");
        if (event.poster_url && !String(event.poster_url).startsWith("https://")) throw Error("Use an HTTPS poster link.");
        const existing = events.find(e => e.id === event.id);
        if (existing) Object.assign(existing, event);
        else events.unshift({ ...event, id: id(++sequence) });
        return true;
      }
      case "admin_publish_announcement":
        if (fields.link_url && !String(fields.link_url).startsWith("https://")) throw Error("Use an HTTPS link.");
        announcements.unshift({ ...fields, id: id(++sequence), published_at: date() });
        return true;
      case "admin_save_event_material": {
        if (!String(fields.url).startsWith("https://")) throw Error("Use an HTTPS link.");
        const row = event_materials.find(r => r.id === fields.id);
        if (row) Object.assign(row, fields);
        else event_materials.push({ ...fields, id: id(++sequence) });
        return true;
      }
      case "admin_delete_event_material": {
        const index = event_materials.findIndex(r => r.id === fields.id);
        if (index >= 0) event_materials.splice(index, 1);
        return true;
      }
      case "admin_list_attendance": return attendance.filter(a => a.event_id === eventId);
      case "admin_correct_attendance":
        Object.assign(attendance.find(a => a.id === args.p_attendance_id)!, { checked_in: args.p_checked_in, correction_reason: args.p_reason, corrected_at: date() });
        return true;
      case "validate_check_in": {
        if (args.p_token !== "launchpad-demo:" + eventId) throw Error("Use a matching student demo pass.");
        const row = participants.find(r => r.user_id === id(10));
        if (!row) throw Error("NOT_REGISTERED");
        if (attendance.some(a => a.registration_id === row.id)) throw Error("Already checked in.");
        attendance.push({ ...row, attendance_id: row.id, registration_id: row.id, checked_in: true, checked_at: date() });
        return true;
      }
      case "admin_event_participant_export": {
        const rows = participants.map(r => ({ ...profiles.find(person => person.user_id === r.user_id)!, registered_at: r.created_at } as Row))
          .filter(r => (!args.p_department || r.department === args.p_department) && (!args.p_academic_year || r.academic_year === args.p_academic_year)
            && (r.full_name + " " + r.roll_number).toLowerCase().includes(String(args.p_search ?? "").toLowerCase()));
        return { rows, count: rows.length, generated_at: date() };
      }
      default: throw Error("Unavailable in the local demo.");
    }
  }

  const client = createClient("https://demo.invalid", "local-demo", {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: async (input, init) => {
      const url = new URL(String(input));
      const name = url.pathname.split("/").pop()!;
      try {
        if (url.pathname.includes("/rpc/")) return Response.json(rpc(name, JSON.parse(String(init?.body ?? "{}"))));
        const params = url.searchParams;
        let rows = [...(tables[name] ?? [])];
        for (const [key, filter] of params) {
          if (key === "or" && name === "profiles") {
            const term = filter.split("%")[1]?.toLowerCase();
            rows = rows.filter(row => term && [row.full_name, row.roll_number].some(v => String(v).toLowerCase().includes(term)));
            continue;
          }
          if (key === "attendance.checked_in") continue;
          const value = filter.slice(filter.indexOf(".") + 1);
          if (filter.startsWith("eq.")) rows = rows.filter(r => String(r[key]) === value);
          if (filter.startsWith("neq.")) rows = rows.filter(r => String(r[key]) !== value);
          if (filter.startsWith("lt.")) rows = rows.filter(r => String(r[key]) < value);
          if (filter.startsWith("lte.")) rows = rows.filter(r => String(r[key]) <= value);
          if (filter.startsWith("gt.")) rows = rows.filter(r => String(r[key]) > value);
          if (filter.startsWith("gte.")) rows = rows.filter(r => String(r[key]) >= value);
          if (filter.startsWith("in.")) rows = rows.filter(r => value.slice(1, -1).split(",").includes(String(r[key])));
          if (filter.startsWith("ilike.")) rows = rows.filter(r => String(r[key]).toLowerCase().includes(value.slice(1, -1).toLowerCase()));
        }
        const [field, direction] = (params.get("order") ?? "").split(/[.,]/);
        if (field) rows.sort((a,b) => String(a[field]).localeCompare(String(b[field]), "en", { numeric: true }) * (direction === "desc" ? -1 : 1));
        const offset = Number(params.get("offset"));
        const page = rows.slice(offset, offset + Number(params.get("limit") ?? rows.length));
        if (admin && name === "events" && params.get("select")?.includes("registrations(count)")) {
          return Response.json(page.map(event => ({
            ...event, registrations: [{ count: registrations.filter(r => r.event_id === event.id).length }],
            attendance: [{ count: attendance.filter(r => r.event_id === event.id && r.checked_in).length }],
          })));
        }
        const single = new Headers(init?.headers).get("accept")?.includes("vnd.pgrst.object");
        return Response.json(single ? page[0] ?? null : page, { headers: { "Content-Range": "*/" + rows.length } });
      } catch (error) {
        return Response.json({ message: (error as Error).message }, { status: 400 });
      }
    } },
  });
  return { client, session, profile: () => ({ ...me }) as unknown as ProfileRecord };
}

function exitDemo() {
  sessionStorage.removeItem("launchpad-demo");
  window.location.replace("/account");
}

const demos = new Map<"student" | "admin", ReturnType<typeof createDemo>>();

export default function DemoProvider({ role, children }: { role: "student" | "admin"; children: ReactNode }) {
  const [demo] = useState(() => {
    let instance = demos.get(role);
    if (!instance) {
      instance = createDemo(role === "admin");
      demos.set(role, instance);
    }
    return instance;
  });
  const [profile, setProfile] = useState(demo.profile);
  useEffect(() => {
    const { data } = demo.client.auth.onAuthStateChange(event => { if (event === "SIGNED_OUT") exitDemo(); });
    return () => data.subscription.unsubscribe();
  }, [demo]);
  return <IdentityContext.Provider value={{ ...demo, profile, isAdmin: role === "admin", demo: true, loading: false, error: "",
    refresh: async () => setProfile(demo.profile()) }}>
    <div className="demo-bar">Local demo · Reload resets changes<button type="button" onClick={exitDemo}>Exit demo</button></div>
    {children}
  </IdentityContext.Provider>;
}
