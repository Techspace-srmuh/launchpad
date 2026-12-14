import { describe, expect, it } from "vitest";
import { participation } from "./participation";

describe("student participation", () => {
  const event = { status: "published", ends_at: "2026-03-17T16:00:00Z" } as const;
  const end = Date.parse(event.ends_at);
  it("does not treat registration as attendance or a future absence", () => {
    expect(participation(event, false, end - 1)).toBe("Pending");
    expect(participation(event, false, end)).toBe("No check-in");
    expect(participation(event, true, end)).toBe("Attended");
  });
  it("separates completed events and cancellations", () => {
    expect(participation({ ...event, status: "completed" }, false, end - 1)).toBe("No check-in");
    expect(participation({ ...event, status: "cancelled" }, true, end)).toBe("Cancelled");
  });
});
