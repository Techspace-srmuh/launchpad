import { offlineWorker } from "@launchpad/ui/worker";

export function GET() {
  return offlineWorker("Launchpad Control");
}
