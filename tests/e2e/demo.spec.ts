import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

for (const role of ["student", "admin"] as const) {
  test(role + " development demo works without backend access", async ({ page }) => {
    const origin = "http://127.0.0.1:" + (role === "student" ? 5173 : 5174);
    const unexpected: string[] = [];
    page.on("pageerror", (error) => unexpected.push(error.message));
    page.on("request", request => {
      const url = new URL(request.url());
      if (url.hostname !== "127.0.0.1" || url.pathname.startsWith("/api/")) unexpected.push(url.hostname + url.pathname);
    });
    page.on("websocket", socket => {
      const { hostname } = new URL(socket.url());
      if (hostname !== "127.0.0.1") unexpected.push(hostname);
    });
    await page.goto(origin + "/account");
    const entry = page.getByRole("button", { name: new RegExp("Try " + role + " demo") });
    await entry.click();
    const exit = page.getByRole("button", { name: "Exit demo" });
    await expect(exit).toBeVisible();
    await expect(page).toHaveURL(origin + "/");
    if (role === "student") {
      await page.getByRole("link", { name: /Build a web app/ }).click();
      await page.getByRole("button", { name: "Register for event" }).click();
      await expect(page.getByText("Registration confirmed.")).toBeVisible();
      await page.getByRole("button", { name: "Add to calendar" }).click();
      const dialog = page.getByRole("dialog", { name: "Add to calendar" });
      const url = new URL((await dialog.getByRole("link", { name: /Google Calendar/ }).getAttribute("href"))!);
      expect(url.searchParams.get("text")).toBe("Build a web app");
      expect(url.searchParams.get("location")).toBe("Lab 3");
      const downloading = page.waitForEvent("download");
      await dialog.getByRole("link", { name: /Apple Calendar/ }).click();
      const file = await readFile(await (await downloading).path(), "utf8");
      expect(file).toContain("SUMMARY:Build a web app");
      expect(file).not.toContain("student@example.test");
      await page.keyboard.press("Escape");
      await page.getByRole("link", { name: "Open QR pass" }).click();
      await expect(page.getByAltText("Your event check-in QR code")).toBeVisible();
      await page.getByRole("link", { name: "Back to my events" }).click();
      await expect(page.getByText("Build a web app")).toBeVisible();
      await page.getByRole("searchbox").fill("missing");
      await page.getByRole("button", { name: "Clear filters" }).click();
      await expect(page.getByText("Designing for iOS")).toBeVisible();
    } else {
      const card = page.getByRole("article", { name: "Build a web app" });
      await card.getByRole("button", { name: "Actions for Build a web app" }).click();
      await card.getByRole("button", { name: "Add to calendar" }).click();
      await expect(page.getByRole("dialog")).toContainText("Lab 3");
      await page.getByRole("button", { name: "Close calendar options" }).click();
      const toggle = card.getByRole("button", { name: "Actions for Build a web app" });
      if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
      await card.getByRole("link", { name: "View participants", exact: true }).click();
      await page.getByRole("link", { name: "Back to events" }).click();
      await expect(page.getByRole("searchbox")).toBeVisible();
      await page.goto(origin);
      await page.getByRole("link", { name: "Scan Attendance", exact: true }).click();
      await page.getByRole("searchbox").fill("Design");
      await expect(page.getByRole("article")).toHaveCount(1);
      await page.getByLabel("Event task").selectOption("participants");
      await page.getByRole("link", { name: "View participants" }).click();
      await expect(page.getByText("Aarav Shah")).toBeVisible();
      await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: /^(Updates|Announcements)$/ }).click();
      await page.getByLabel("Title", { exact: true }).fill("Demo meeting");
      await page.getByLabel("Message", { exact: true }).fill("Bring your laptop.");
      await page.getByRole("button", { name: "Publish announcement" }).click();
      await expect(page.getByRole("heading", { name: "Demo meeting" })).toBeVisible();
      await expect(page.getByText("No emails queued for announcements on this page.")).toBeVisible();
    }
    await page.reload();
    await expect(exit).toBeVisible();
    await expect(page.getByText(role === "admin" ? "Demo meeting" : "Build a web app")).toHaveCount(0);
    if (role === "student") {
      await page.goto(origin + "/announcements");
      await page.getByRole("button", { name: "Read announcement" }).first().click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).not.toBeVisible();
    } else {
      await page.goto(origin + "/events/00000000-0000-4000-8000-000000000004/attendance");
      await page.getByRole("button", { name: "Mark absent" }).first().click();
      await expect(page.getByRole("dialog")).toContainText("Aarav Shah");
      await page.getByRole("textbox").fill("Demo correction");
      await page.getByRole("button", { name: "Confirm correction" }).click();
      await expect(page.getByRole("button", { name: "Mark present" })).toBeVisible();
      expect(await page.locator(".table-scroll").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await exit.click();
    await expect(entry).toBeVisible();
    expect(unexpected).toEqual([]);
  });
}

test("development demo dashboard filters open the matching events", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("launchpad-demo", "admin"));
  await page.goto("http://127.0.0.1:5174/");
  const filters = page.getByRole("navigation", { name: "Event filters" });
  for (const [label, count] of [["Next 7 days", 3], ["Closing soon", 1], ["Drafts", 0], ["Live now", 0]] as const) {
    const link = filters.getByRole("link", { name: new RegExp(label) });
    await expect(link.locator("strong")).toHaveText(String(count));
    await link.click();
    await expect(page.getByRole("heading", { name: label, exact: true })).toBeVisible();
    if (!count) await expect(page.getByText(/No matching events/)).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(count);
    if (count === 1) {
      await expect(page.getByRole("article")).toContainText("Designing for iOS");
      await expect(page.getByRole("article")).toContainText("Sign-ups close");
    }
    await page.goBack();
  }
  await page.getByRole("button", { name: "Actions for Build a web app" }).click();
  await page.getByRole("link", { name: "Edit event" }).click();
  await page.getByLabel("Status", { exact: true }).selectOption("draft");
  await page.getByRole("button", { name: "Save event" }).click();
  await expect(page.getByText("Event saved.")).toBeVisible();
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: /Overview|Dashboard/ }).click();
  const drafts = filters.getByRole("link", { name: /Drafts/ });
  await expect(drafts.locator("strong")).toHaveText("1");
  await drafts.click();
  await expect(page.getByRole("article", { name: "Build a web app" }).getByRole("link", { name: "Edit event" })).toBeVisible();
  await page.goBack();
  await page.clock.setFixedTime(new Date(Date.now() + 25 * 3600000));
  await page.getByRole("button", { name: "Refresh dashboard data" }).click();
  const live = filters.getByRole("link", { name: /Live now/ });
  await expect(live.locator("strong")).toHaveText("1");
  await live.click();
  await expect(page.getByRole("article", { name: "Designing for iOS" }).getByRole("link", { name: "Scan attendance" })).toBeVisible();
});

test("development demo greeting and dock fit narrow screens", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("launchpad-demo", "student"));
  await page.goto("http://127.0.0.1:5173/");
  await expect(page.getByRole("heading", { name: /Good (morning|afternoon|evening), Aarav!/ })).toBeVisible();
  for (const width of [320, 568]) {
    await page.setViewportSize({ width, height: 690 });
    await expect(page.locator(".student-topbar")).toBeHidden();
    const tabs = page.locator(".student-mobile-nav > *");
    await expect(tabs).toHaveCount(5);
    const tops = await tabs.evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().top));
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(5);
  }
});
