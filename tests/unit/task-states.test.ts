import { describe, expect, it } from "vitest";
import { openBlockers, parseWaitingReason, taskStateOf } from "@/lib/planning";

describe("taskStateOf", () => {
  it("maps status and work state to the five states", () => {
    expect(taskStateOf({ status: "open" })).toBe("todo");
    expect(taskStateOf({ status: "open", work_state: null })).toBe("todo");
    expect(taskStateOf({ status: "open", work_state: "doing" })).toBe("doing");
    expect(taskStateOf({ status: "open", work_state: "waiting" })).toBe("waiting");
    expect(taskStateOf({ status: "done", work_state: "doing" })).toBe("done");
    expect(taskStateOf({ status: "cancelled" })).toBe("cancelled");
  });
});

describe("parseWaitingReason", () => {
  it("accepts only the three reasons", () => {
    expect(parseWaitingReason("answer")).toBe("answer");
    expect(parseWaitingReason("partner")).toBe("partner");
    expect(parseWaitingReason("blocked")).toBe("blocked");
    expect(parseWaitingReason("other")).toBeNull();
    expect(parseWaitingReason(null)).toBeNull();
  });
});

describe("openBlockers", () => {
  const tasks = [
    { id: "a", status: "open" },
    { id: "b", status: "done" },
    { id: "c", status: "cancelled" },
    { id: "d", status: "open" },
  ];
  const links = [
    { task_id: "d", depends_on_id: "a" },
    { task_id: "d", depends_on_id: "b" },
    { task_id: "d", depends_on_id: "c" },
    { task_id: "a", depends_on_id: "b" },
  ];
  it("lists only dependencies that are still open", () => {
    expect(openBlockers("d", links, tasks).map((t) => t.id)).toEqual(["a"]);
  });
  it("is empty when everything it waits for is finished (אפשר עכשיו)", () => {
    expect(openBlockers("a", links, tasks)).toEqual([]);
    expect(openBlockers("b", links, tasks)).toEqual([]);
  });
});
