import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { timeAgo } from "../timeAgo";

describe("timeAgo", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("says just now for less than a minute", () => {
    expect(timeAgo("2026-12-16T11:59:30Z")).toBe("Just now");
  });

  it("uses the singular for exactly one minute", () => {
    expect(timeAgo("2026-12-16T11:59:00Z")).toBe("1 minute ago");
  });

  it("counts hours", () => {
    expect(timeAgo("2026-12-16T09:00:00Z")).toBe("3 hours ago");
  });

  it("counts days", () => {
    expect(timeAgo("2026-12-13T12:00:00Z")).toBe("3 days ago");
  });
});
