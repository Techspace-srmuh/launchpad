import { expect, test } from "@playwright/test";

for (const surface of [
  { name: "student", origin: "http://127.0.0.1:5193" },
  { name: "admin", origin: "http://127.0.0.1:5194" },
] as const) {
  test(`${surface.name}: production routing and development-login boundary`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript((role) => sessionStorage.setItem("launchpad-demo", role), surface.name);
    if (surface.name === "admin") {
      await page.goto(surface.origin);
      await expect(page.getByRole("heading", { name: "Welcome to Launchpad Control" })).toBeVisible();
      await page.getByRole("link", { name: "I already have an account" }).click();
      await expect(page).toHaveURL(surface.origin + "/account");
    } else {
      await page.goto(`${surface.origin}/account`);
    }
    await expect(page.getByRole("button", { name: /Try (student|admin) demo|Exit demo/ })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Sign in to continue" })).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Sign in", exact: true })).toHaveCount(0);
    // If this build has public backend settings, the Google entry point must
    // report provider setup failures in-app rather than pretending to sign in.
    const google = page.getByRole("button", { name: "Continue with Google", exact: true });
    if (await google.count() && await google.isEnabled()) {
      await page.route("**/auth/v1/settings", (route) => route.fulfill({ json: { external: { google: false } } }));
      await google.click();
      await expect(page.getByRole("main").getByRole("alert")).toContainText("Google sign-in is not configured yet.");
      await expect(page).toHaveURL(`${surface.origin}/account`);
    }
    // OAuth returns from another document, rather than a same-page hash change.
    await page.goto(surface.origin);
    await page.goto(`${surface.origin}/account#error=access_denied&error_description=private-provider-details`);
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Google sign-in was cancelled.");
    await expect(page).toHaveURL(`${surface.origin}/account`);
    await expect(page.getByRole("main")).not.toContainText("private-provider-details");

    const id = "00000000-0000-4000-8000-000000000001";
    const routes = surface.name === "student"
      ? [`/events/${id}/materials`, "/announcements", `/events/${id}`]
      : [`/events/${id}/materials`, `/events/${id}/export`, "/announcements", "/admins", `/events/${id}/attendance`, `/events/${id}/edit`, `/events/${id}/participants`, "/events/new"];
    const studentRedirect = surface.name === "student" && (await google.count()) > 0 && await google.isEnabled();
    const gate = page.getByRole("heading", {
      name: surface.name === "admin" || studentRedirect ? "Sign in to continue" : /^(Sign in required|Setup needed)$/,
    });
    for (const route of routes) {
      const response = await page.goto(`${surface.origin}${route}`);
      expect(response?.status()).toBe(200);
      await expect(gate).toBeVisible();
      if (surface.name === "admin") await expect(page.getByRole("navigation", { name: "Main navigation" })).toHaveCount(0);
      if (studentRedirect) await expect(page).toHaveURL(surface.origin + "/account");
      await page.reload();
      await expect(gate).toBeVisible();
      if (studentRedirect) await expect(page).toHaveURL(surface.origin + "/account");
    }
    const missing = await page.goto(`${surface.origin}/not-a-launchpad-page`);
    expect(missing?.status()).toBe(404);
    if (surface.name === "student") await page.getByRole("link", { name: "Return home" }).click();
    else await page.goto(surface.origin);
    await expect(page).toHaveURL(`${surface.origin}/`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });

  test(`${surface.name}: extension attribute on html does not warn during hydration`, async ({ page }) => {
    const hydrationWarnings: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error" && /hydration|hydrated but some attributes/i.test(message.text())) hydrationWarnings.push(message.text());
    });
    await page.addInitScript(() => {
      const addAttribute = () => {
        if (!document.documentElement) return false;
        document.documentElement.setAttribute("nighteye", "disabled");
        return true;
      };
      if (addAttribute()) return;
      const observer = new MutationObserver(() => { if (addAttribute()) observer.disconnect(); });
      observer.observe(document, { childList: true });
    });
    await page.goto(`${surface.origin}/account`);
    await expect(page.locator("html")).toHaveAttribute("nighteye", "disabled");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("load");
    await page.waitForTimeout(200);
    expect(hydrationWarnings).toEqual([]);
  });
}
