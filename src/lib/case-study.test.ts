import { describe, expect, it } from "vitest";
import type { CaseStudy } from "@/content";
import { caseStudyProblems } from "@/lib/case-study";

function valid(): CaseStudy {
  return {
    period: { start: "2024-01", end: null },
    role: "Tech Lead",
    metrics: [
      { value: "750M+", label: "records ingested" },
      { value: "100%", label: "data integrity" },
    ],
    problem: "Ingest a very large volume of records reliably.",
    myPart: ["Designed the pipeline"],
    hardParts: [
      { title: "Back-pressure", detail: "Consumers fell behind." },
      { title: "Retries", detail: "Idempotent writes." },
      { title: "Long workflows", detail: "Durable state." },
    ],
    outcome: ["Shipped"],
    diagram: "telecom-ingestion-engine",
  };
}

describe("caseStudyProblems", () => {
  it("valid fixture has no problems", () => {
    expect(caseStudyProblems(valid())).toEqual([]);
  });

  it("rejects fewer than 2 or more than 4 metrics", () => {
    const one = valid();
    one.metrics = one.metrics.slice(0, 1);
    expect(caseStudyProblems(one)).not.toEqual([]);
    const five = valid();
    five.metrics = Array.from({ length: 5 }, (_, i) => ({
      value: `${i}`,
      label: "x",
    }));
    expect(caseStudyProblems(five)).not.toEqual([]);
  });

  it("rejects fewer than 3 or more than 4 hard parts", () => {
    const two = valid();
    two.hardParts = two.hardParts.slice(0, 2);
    expect(caseStudyProblems(two)).not.toEqual([]);
    const five = valid();
    five.hardParts = Array.from({ length: 5 }, () => ({
      title: "t",
      detail: "d",
    }));
    expect(caseStudyProblems(five)).not.toEqual([]);
  });

  it("rejects empty problem, role, myPart or outcome", () => {
    const blankProblem = valid();
    blankProblem.problem = "   ";
    expect(caseStudyProblems(blankProblem)).not.toEqual([]);
    const blankRole = valid();
    blankRole.role = "";
    expect(caseStudyProblems(blankRole)).not.toEqual([]);
    const noPart = valid();
    noPart.myPart = [];
    expect(caseStudyProblems(noPart)).not.toEqual([]);
    const blankPart = valid();
    blankPart.myPart = [" "];
    expect(caseStudyProblems(blankPart)).not.toEqual([]);
    const noOutcome = valid();
    noOutcome.outcome = [];
    expect(caseStudyProblems(noOutcome)).not.toEqual([]);
  });

  it("rejects end before start, or malformed YYYY-MM", () => {
    const backwards = valid();
    backwards.period = { start: "2024-05", end: "2024-01" };
    expect(caseStudyProblems(backwards)).not.toEqual([]);
    const malformed = valid();
    malformed.period = { start: "2024-13", end: null };
    expect(caseStudyProblems(malformed)).not.toEqual([]);
  });

  it("rejects blank text inside metrics and hard parts, and a blank diagram name", () => {
    const cases: [string, (cs: CaseStudy) => void][] = [
      ["metric value", (cs) => (cs.metrics[0].value = " ")],
      ["metric label", (cs) => (cs.metrics[1].label = "")],
      ["hard part title", (cs) => (cs.hardParts[0].title = "")],
      ["hard part detail", (cs) => (cs.hardParts[2].detail = "  ")],
      ["diagram name", (cs) => (cs.diagram = " ")],
    ];
    for (const [name, breakIt] of cases) {
      const cs = valid();
      breakIt(cs);
      expect(caseStudyProblems(cs), name).not.toEqual([]);
    }
  });
});
