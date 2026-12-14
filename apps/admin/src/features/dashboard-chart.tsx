import Link from "next/link";
import { ChartNoAxesColumn } from "lucide-react";
import type { AdminDashboardEvent } from "@launchpad/supabase";

export function DashboardAnalyticsChart({ events }: { events: AdminDashboardEvent[] }) {
  // MAIN returns ten events ordered by start date. Keep the same order as the table.
  const rows = events.slice(0, 6);
  const maximum = Math.max(1, ...rows.flatMap((row) => [row.registration_count, row.attendance_count]));

  return (
    <section className="bg-white rounded-[22px] border border-[#E9E9ED] p-5 sm:p-6 shadow-sm h-full">
      <h2 className="flex items-center gap-2 text-[19px] font-bold tracking-tight">
        <ChartNoAxesColumn className="shrink-0 bg-[#FFF3BD] text-[#8A6800] rounded-lg p-2" size={32} />
        Registrations &amp; Check-ins
      </h2>
      {!rows.length ? <p className="text-sm mt-4">No events to compare yet.</p> : (
        <ul className="mt-4 grid gap-4">
          {rows.map((row) => (
            <li key={row.id} className="min-w-0">
              <Link href={`/events/${row.id}/participants`}
                className="block rounded-lg hover:bg-[#FAFAFA] text-sm">
                <strong className="block truncate">{row.title}</strong>
                <span className="flex flex-wrap gap-x-4 text-xs text-[#565B68] my-1 tabular-nums">
                  <span>{row.registration_count} registered</span>
                  <span>{row.attendance_count} checked in</span>
                </span>
                <span aria-hidden="true" className="grid gap-1">
                  <span className="rounded-full bg-[#FFD84D] h-1.5" style={{ width: row.registration_count / maximum * 100 + "%" }} />
                  <span className="rounded-full bg-[#BAAFF0] h-1.5" style={{ width: row.attendance_count / maximum * 100 + "%" }} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
