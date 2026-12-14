import { AccessGate } from "../../features/account";
import { StudentLookup } from "../../features/student-lookup";

export default function Page() {
  return <AccessGate admin><StudentLookup /></AccessGate>;
}
