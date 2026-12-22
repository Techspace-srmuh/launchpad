import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { BrowserConfig } from "./config";

const browserClients = new Map<string, SupabaseClient>();

export function createBrowserClient(config: BrowserConfig): SupabaseClient {
  if (typeof window === "undefined") return createClient(config.url, config.publishableKey);

  // React can run render initializers more than once before committing.
  const key = JSON.stringify([config.url, config.publishableKey]);
  let client = browserClients.get(key);
  if (!client) {
    client = createClient(config.url, config.publishableKey);
    browserClients.set(key, client);
  }
  return client;
}
