import { expect, test } from "@playwright/test";

for (const [name, port] of [["Launchpad", 5193], ["Launchpad Control", 5194]] as const) {
  test(name + " supports installation metadata and offline recovery", async ({ page, context }) => {
    const origin = "http://127.0.0.1:" + port;
    await page.goto(origin);
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
    const response = await page.request.get(origin + "/manifest.webmanifest");
    const manifest = await response.json();
    expect(manifest).toMatchObject({ name: "TechSpace " + name, display: "standalone", start_url: "/" });
    for (const icon of manifest.icons) {
      const size = await page.evaluate(async (src) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return image.naturalWidth + "x" + image.naturalHeight;
      }, icon.src);
      expect(size).toBe(icon.sizes);
    }
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.reload();
    await context.setOffline(true);
    await expect(page.getByText(/You’re offline. Reconnect/)).toBeVisible();
    await page.goto(origin + "/setup");
    await expect(page.getByRole("heading", { name: "You’re offline" })).toBeVisible();
    expect(await page.evaluate(() => caches.keys())).toEqual([]);
    await context.setOffline(false);
    await page.getByRole("link", { name: "Try again" }).click();
    await expect(page.locator(".setup-page")).toBeVisible();
  });
}
