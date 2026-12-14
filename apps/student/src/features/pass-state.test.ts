import { expect, test } from "vitest";
import { passState } from "./pass-state";

test("passes follow the published event and inclusive end time", () => {
  const ends_at = "2026-12-14T12:00:00Z";
  const now = Date.parse(ends_at);
  expect(passState({ status: "published", ends_at }, now)).toBe("Available");
  expect(passState({ status: "published", ends_at }, now + 1)).toBe("Event ended");
  expect(passState({ status: "completed", ends_at }, now - 1)).toBe("Event ended");
  expect(passState({ status: "cancelled", ends_at }, now - 1)).toBe("Cancelled");
  expect(passState({ status: "closed", ends_at }, now - 1)).toBe("Pass unavailable");
});
