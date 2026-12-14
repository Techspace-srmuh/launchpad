"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Sparkles } from "lucide-react";
import type { CalendarEvent } from "./calendar";

type EventInfo = CalendarEvent & { description: string };
type LocalModel = { summarize(text: string, options: { context: string; signal: AbortSignal }): Promise<string>; destroy(): void };
type SummarizerAPI = {
  availability(): Promise<string>;
  create(options: { type: "tldr"; format: "plain-text"; length: "short"; signal: AbortSignal;
    monitor: (monitor: EventTarget) => void }): Promise<LocalModel>;
};

function excerpt(text: string) {
  const sentences = typeof Intl.Segmenter === "undefined" ? text.split(/(?<=[.!?])\s+/) : Array.from(new Intl.Segmenter("en", { granularity: "sentence" }).segment(text), part => part.segment.trim());
  const selected = sentences.slice(0, 2).join(" ");
  return selected.length > 420 ? selected.slice(0, 417).replace(/\s+\S*$/, "") + "…" : selected;
}

export function EventSummary({ event, counts }: { event: EventInfo; counts?: { registered: number; present: number } }) {
  const [text, setText] = useState("");
  const [source, setSource] = useState("");
  const [copy, setCopy] = useState("");
  const [busy, setBusy] = useState(false);
  const [downloadable, setDownloadable] = useState(false);
  const [progress, setProgress] = useState(0);
  const request = useRef<AbortController | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function generate(download = false) {
    setBusy(true);
    setCopy("");
    const controller = new AbortController();
    request.current = controller;
    const signal = download ? controller.signal : AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]);
    let summary = "";
    let model: LocalModel | undefined;
    try {
      const api = (window as Window & { Summarizer?: SummarizerAPI }).Summarizer;
      const availability = download ? "available" : await api?.availability();
      setDownloadable(availability === "downloadable" || availability === "downloading");
      if (api && availability === "available") {
        model = await api.create({
          type: "tldr", format: "plain-text", length: "short", signal,
          monitor(monitor) {
            monitor.addEventListener("downloadprogress", e => {
              if (!signal.aborted) setProgress(Math.round((e as ProgressEvent).loaded * 100));
            });
          },
        });
        summary = (await model.summarize(event.description, {
          context: "Briefly explain the purpose and activities of this university club event. Use only stated facts. Do not infer outcomes or attendance.", signal,
        })).trim();
      }
    } catch {
      if (download && !controller.signal.aborted) setDownloadable(true);
    } finally {
      model?.destroy();
    }
    if (controller.signal.aborted) return;
    if (download && !summary) {
      setSource("AI could not prepare a summary. Your previous draft is unchanged.");
      setBusy(false);
      return;
    }
    const when = new Date(event.starts_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
    const lines = [event.title + " (" + event.status + ")", when + " IST · " + event.venue, "", summary || excerpt(event.description)];
    if (counts) lines.push("", "Registrations: " + counts.registered + " · Recorded check-ins: " + counts.present);
    setSource(summary ? "On-device AI draft. Verify details before sharing." : "AI unavailable here. This draft uses an excerpt from the event description.");
    setText(lines.join("\n"));
    setBusy(false);
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setCopy("Copied");
    } catch {
      field.current?.select();
      setCopy("Select Copy on your device to copy the highlighted text.");
    }
  }

  return <section className="event-summary">
    {!source && <button type="button" disabled={busy} onClick={() => void generate()}><Sparkles size={17} />
      {busy ? "Preparing summary…" : counts ? "Create report summary" : "Summarize event"}
    </button>}
    {downloadable && !busy && <div>
      <p>Optional on-device AI requires a large model download. Generating a new draft replaces the current text.</p>
      <button type="button" onClick={() => void generate(true)}>Download model and summarize</button>
    </div>}
    {busy && source && <div>
      <span role="status">{progress === 100 ? "Summarizing…" : "Preparing on-device AI · " + progress + "%"}</span>
      <button type="button" onClick={() => { request.current?.abort(); setBusy(false); setDownloadable(true); }}>Cancel</button>
    </div>}
    {source && <>
      <p role="status">{source}</p>
      <textarea readOnly={busy} ref={field} aria-label="Event summary" rows={7} value={text} onChange={e => { setText(e.target.value); setCopy(""); }} />
      <div><button type="button" disabled={!text.trim()} onClick={copyText}><Copy size={16} />Copy summary</button> <span role="status">{copy}</span></div>
    </>}
  </section>;
}
