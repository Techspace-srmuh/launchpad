// Only document navigations receive an offline fallback. Never store sessions or passes.
export function offlineWorker(name: "Launchpad" | "Launchpad Control") {
  return new Response(`
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.mode !== "navigate" || request.method !== "GET" ||
      new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(request).catch(() => new Response(
    '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name} offline</title><body style="font:1rem system-ui;color:#171717;margin:12vh auto;padding:24px;max-width:28rem"><strong>TechSpace / ${name}</strong><h1>You’re offline</h1><p>Reconnect to load current event information.</p><br><a href="" style="background:#ffd84d;color:inherit;padding:14px 22px;border-radius:32px">Try again</a></body></html>',
    {status:503,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}}
  )));
});
`, { headers: { "Content-Type": "application/javascript", "Cache-Control": "no-cache" } });
}
