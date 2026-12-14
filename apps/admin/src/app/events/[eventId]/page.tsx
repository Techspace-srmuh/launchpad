import { AccessGate } from "../../../features/account";
import { AdminEventDetails } from "../../../features/event-details";

export default function Page() {
  return <AccessGate admin><AdminEventDetails /></AccessGate>;
}
