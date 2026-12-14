import { expect, test, type Page } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";
import { parseEnv } from "node:util";

// Browser presentation only. All service responses are fixtures, including identity.
const event = {
  id: "00000000-0000-4000-8000-000000000111",
  title: "Design for the web", venue: "Main auditorium", description: "Workshop",
  starts_at: "2030-04-01T10:00:00Z", ends_at: "2030-04-01T14:00:00Z",
  status: "published", registration_count: 7, attendance_count: 0, capacity: 20,
};

async function fixture(page: Page, role: "student" | "admin") {
  const file = "apps/" + role + "/.env.local";
  const url = process.env.NEXT_PUBLIC_MAIN_SUPABASE_URL ??
    (existsSync(file) ? parseEnv(readFileSync(file, "utf8")).NEXT_PUBLIC_MAIN_SUPABASE_URL : undefined);
  test.skip(!url, "Requires public project URL in the production build");
  const key = "sb-" + new URL(url!).hostname.split(".")[0] + "-auth-token";
  await page.addInitScript((storageKey) => {
    localStorage.setItem(storageKey, JSON.stringify({
      user: { id: "fixture", email: "fixture@example.test" }, access_token: "fixture",
      refresh_token: "fixture", expires_at: Math.floor(Date.now() / 1000) + 3600,
    }));
  }, key);
  await page.routeWebSocket(/supabase/, () => {});
  const results: Record<string, unknown> = {
    profiles: [{ full_name: "Student Example", roll_number: "EX123", course: "B.Tech", branch: "CS",
      department: "Computer Science", section: "A", mobile_number: "9876543210", academic_year: 2 }],
    sync_admin_access: role === "admin",
    admin_get_dashboard_summary: { events: [event], total_events: 1, total_registrations: 7,
      total_check_ins: 0, upcoming_events: 1, recent_announcements: [] },
    events: [event], registrations: [{ id: "registration", event_id: event.id }],
    attendance: [], announcements: [],
  };
  await page.route("**/*.supabase.co/**", (route) => {
    const path = new URL(route.request().url()).pathname.split("/").pop()!;
    return route.fulfill({ json: results[path] ?? [] });
  });
  await page.route("**/api/qr/**", (route) => route.fulfill({ status: 503, body: "Unavailable" }));
}

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

test("fixture Control event picker preserves selection and searches titles", async ({ page }) => {
  await fixture(page, "admin");
  await page.goto("http://127.0.0.1:5194/");
  await expect(page.getByText("7 registered")).toBeVisible();
  await fits(page);
  await page.getByRole("link", { name: "Scan Attendance", exact: true }).click();
  await expect(page.getByLabel("Event task")).toHaveValue("attendance");
  const request = page.waitForRequest((r) => new URL(r.url()).searchParams.get("title") === "ilike.%Design%");
  await page.getByRole("searchbox").fill("Design");
  await request;
  await expect(page.getByRole("link", { name: "Scan attendance" })).toHaveAttribute("href", "/events/" + event.id + "/attendance");
  await fits(page);
});

test("fixture student restores a deep link and can retry a failed QR request", async ({ page }) => {
  await fixture(page, "student");
  const url = "http://127.0.0.1:5193/my-events/" + event.id + "/pass";
  await page.goto(url);
  await expect(page.getByRole("heading", { name: event.title })).toBeVisible();
  const retry = page.getByRole("button", { name: "Retry QR" });
  await expect(retry).toBeVisible();
  await expect(page).toHaveURL(url);
  await fits(page);
  const request = page.waitForRequest("**/api/qr/**");
  await retry.click();
  await request;
  await expect(retry).toBeVisible();
});
