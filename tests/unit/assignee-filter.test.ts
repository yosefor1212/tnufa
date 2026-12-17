import { describe, expect, it } from "vitest";
import { filterByAssignee, parseAssigneeFilter } from "@/features/tasks/assignee-filter";

const ME = "11111111-1111-4111-8111-111111111111";
const DANA = "22222222-2222-4222-8222-222222222222";
const tasks = [
  { id: "a", assignee_id: ME },
  { id: "b", assignee_id: DANA },
  { id: "c", assignee_id: null },
];

describe("filter tasks by who is responsible", () => {
  it("reads only known values from the address", () => {
    expect(parseAssigneeFilter("me")).toBe("me");
    expect(parseAssigneeFilter("none")).toBe("none");
    expect(parseAssigneeFilter(DANA)).toBe(DANA);
    expect(parseAssigneeFilter("x; drop")).toBeNull();
    expect(parseAssigneeFilter(undefined)).toBeNull();
    expect(parseAssigneeFilter([ME, DANA])).toBe(ME);
  });

  it("filters to mine, nobody's, or one participant's", () => {
    const ids = [ME, DANA];
    expect(filterByAssignee(tasks, "me", ME, ids).map((t) => t.id)).toEqual(["a"]);
    expect(filterByAssignee(tasks, "none", ME, ids).map((t) => t.id)).toEqual(["c"]);
    expect(filterByAssignee(tasks, DANA, ME, ids).map((t) => t.id)).toEqual(["b"]);
  });

  it("shows everything with no filter or with someone who is not a participant", () => {
    expect(filterByAssignee(tasks, null, ME, [ME])).toHaveLength(3);
    expect(filterByAssignee(tasks, DANA, ME, [ME])).toHaveLength(3);
  });
});
