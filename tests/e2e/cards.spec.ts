import { test, expect } from "@playwright/test";

const admin = "http://127.0.0.1:5174";
const student = "http://127.0.0.1:5173";

test("Control events use the dashboard card and open the full event workspace", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("launchpad-demo", "admin"));
  await page.goto(admin + "/events");
  const card = page.getByRole("article", { name: "Designing for iOS" });
  await expect(card.getByLabel("Registration capacity")).toHaveAttribute("value", "5");
  await expect(card.getByLabel("Registered participants checked in")).toHaveAttribute("value", "0");
  const completed = page.getByRole("article", { name: "Creative Coding Lab" });
  await expect(completed.getByLabel("Registered participants checked in")).toHaveAttribute("value", "5");
  const background = (state: string) => page.locator('[data-status="' + state + '"]').first().evaluate(el => getComputedStyle(el).backgroundColor);
  expect(await background("completed")).not.toEqual(await background("published"));
  const plus = card.getByRole("button", { name: /Actions/ });
  await plus.click();
  await expect(plus).toHaveAttribute("aria-expanded", "true");
  await expect(card.getByRole("button", { name: "Add to calendar" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(plus).toHaveAttribute("aria-expanded", "false");
  await card.click({ position: { x: 30, y: 40 } });
  await expect(page.getByRole("heading", { name: "Manage event" })).toBeVisible();
  await page.getByRole("button", { name: "Create report summary" }).click();
  const summary = page.getByLabel("Event summary");
  await expect(summary).toHaveValue(/Registrations: 5 · Recorded check-ins: 0/);
  await summary.fill("Reviewed draft");
  await expect(page.getByRole("button", { name: "Copy summary" })).toBeVisible();
  await page.getByRole("link", { name: "View participants" }).click();
  await expect(page.getByText("Aarav Shah")).toBeVisible();
});

test("student cards omit totals and offer calendar and event details", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("launchpad-demo", "student");
    Object.defineProperty(window, "Summarizer", { configurable: true, value: {
      availability: async () => "downloadable",
      create: async () => ({ summarize: async () => "Fixture summary", destroy() {} }),
    } });
  });
  await page.goto(student + "/events");
  const card = page.getByRole("article", { name: "Build a web app" });
  await expect(card).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  await card.getByRole("button", { name: /Actions/ }).click();
  await card.getByRole("button", { name: "Add to calendar" }).click();
  await expect(page.getByRole("dialog")).toContainText("Apple Calendar");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await card.getByRole("link", { name: "Build a web app" }).click();
  await page.getByRole("button", { name: "Summarize event" }).click();
  await page.getByRole("button", { name: "Download model and summarize" }).click();
  await expect(page.getByLabel("Event summary")).toHaveValue(/Fixture summary/);
  await expect(page.getByLabel("Event summary")).not.toHaveValue(/check-ins/);
});

test("admin searches student history by name and registration number", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("launchpad-demo", "admin"));
  await page.goto(admin + "/events");
  await page.getByRole("link", { name: "Find student" }).click();
  const input = page.getByRole("searchbox", { name: "Name or registration number" });
  await input.fill("no matches");
  await expect(page.getByRole("status")).toContainText("No matching students");
  await input.fill("aarav");
  await page.getByRole("button", { name: /Aarav Shah/ }).click();
  await expect(page.getByText(/2 registrations/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Creative Coding Lab/ })).toContainText("Attended");
  await expect(page.getByRole("link", { name: /Designing for iOS/ })).toContainText("Pending");
  await input.fill("demo005");
  await page.getByRole("button", { name: /Dev Patel/ }).click();
  await expect(page.getByRole("link", { name: /Creative Coding Lab/ })).toContainText("No check-in");
  await page.getByRole("link", { name: /Creative Coding Lab/ }).click();
  await expect(page.getByRole("heading", { name: "Manage event" })).toBeVisible();
});

test("Control denies unauthenticated event and student history routes", async ({ page }) => {
  for (const path of ["/students", "/events/00000000-0000-4000-8000-000000000001"]) {
    await page.goto(admin + path);
    await expect(page.getByRole("heading", { name: "Sign in to continue" })).toBeVisible();
    await expect(page.getByRole("searchbox")).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Main navigation" })).toHaveCount(0);
  }
});
