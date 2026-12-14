"use client";

import { useEffect, useState } from "react";

export function AppConnectivity() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    function sync() { setOffline(!navigator.onLine); }
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      // Allow the next version to activate after open tabs close. Never reload a form.
      void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" })
        .catch(() => console.warn("Offline navigation is unavailable."));
    }
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  return offline ? <p className="connection-banner" role="alert">You’re offline. Reconnect before submitting changes or checking in.</p> : null;
}
