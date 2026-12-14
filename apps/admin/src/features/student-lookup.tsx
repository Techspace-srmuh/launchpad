"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { BackLink, Button } from "@launchpad/ui";
import { useIdentity, workflowError, type ProfileRecord } from "@launchpad/supabase";
import { readHistory } from "./participation";

type Student = Pick<ProfileRecord, "full_name" | "roll_number" | "user_id">;
type History = Awaited<ReturnType<typeof readHistory>>;

export function StudentLookup() {
  const { client } = useIdentity();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [matches, setMatches] = useState<Student[]>([]);
  const [student, setStudent] = useState<Student>();
  const [history, setHistory] = useState<History>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const term = query.trim();

  useEffect(() => {
    setError("");
    setMatches([]);
    setHistory([]);
    if (!client || term.length < 2) { setLoading(false); return; }
    if (!/^[\p{L}\p{M}\p{N} .’'-]+$/u.test(term)) {
      setError("Use a name or registration number without special search characters.");
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        if (student) {
          const rows = await readHistory(client, student.user_id, signal);
          if (!signal.aborted) setHistory(rows);
        } else {
          const { data, error } = await client.from("profiles").select("user_id,full_name,roll_number")
            .or("full_name.ilike.%" + term + "%,roll_number.ilike.%" + term + "%")
            .order("full_name").order("user_id").range(page * 10, page * 10 + 10).abortSignal(signal);
          if (error) throw error;
          if (!signal.aborted) setMatches(data as Student[]);
        }
      } catch (err) {
        if (!signal.aborted) setError(workflowError(err));
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }, student ? 0 : 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [client, term, student, page, version]);

  return <section className="workflow-section student-lookup">
    <BackLink href="/events">Back to events</BackLink>
    <div className="workflow-panel">
      <h1>Student participation</h1>
      <label className="lookup-field"><Search size={19} />
        <input type="search" placeholder="Name or registration number" aria-label="Name or registration number"
          maxLength={100} value={query} onChange={e => { setQuery(e.target.value); setPage(0); setStudent(undefined); }} />
      </label>
      {student && <Button variant="outline" onClick={() => setStudent(undefined)}>Back to results</Button>}
      {loading ? <p role="status">Loading…</p> : error ? <p role="alert">{error} <Button onClick={() => setVersion(v => v + 1)}>Retry</Button></p>
        : student ? <>
          <h2>{student.full_name}</h2>
          <p>{student.roll_number} · {history.length} registrations</p>
          <dl className="history-totals">
            {["Attended", "No check-in", "Pending", "Cancelled"].map(label =>
              <div key={label}><dt>{label}</dt><dd>{history.filter(row => row.outcome === label).length}</dd></div>)}
          </dl>
          <p>Only recorded check-ins count as attended. Pending events haven’t ended yet.</p>
          {!history.length && <p>No event registrations.</p>}
          {history.map(event => <Link className="lookup-row" key={event.id} href={"/events/" + event.id}>
            <span>{event.title}<small>{new Date(event.starts_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" })}</small></span>
            <span className="operation-state" data-status={event.outcome === "Attended" ? "published" : event.outcome === "No check-in" ? "closed" : event.outcome.toLowerCase()}>{event.outcome}</span>
            <ChevronRight size={16} />
          </Link>)}
        </> : term.length < 2 ? <p>Enter at least two characters to search student records.</p> : <>
          {!matches.length && <p role="status">No matching students.</p>}
          {matches.slice(0, 10).map(person => <button key={person.user_id} className="lookup-row" onClick={() => setStudent(person)}>
            <span>{person.full_name}<small>{person.roll_number}</small></span><ChevronRight size={18} />
          </button>)}
          {(page > 0 || matches.length > 10) && <div className="workflow-actions">
            <Button disabled={!page} variant="outline" onClick={() => setPage(page - 1)}>Previous</Button>
            <Button disabled={matches.length <= 10} variant="outline" onClick={() => setPage(page + 1)}>Next</Button>
          </div>}
        </>}
    </div>
  </section>;
}
