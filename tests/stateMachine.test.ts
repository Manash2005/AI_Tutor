import { describe, expect, it } from "vitest";
import { newRunState, type RunState } from "@/lib/state";
import { applyDecision, decide, labelFor } from "@/lib/stateMachine";

const at = (over: Partial<RunState>): RunState => ({ ...newRunState(), ...over });

describe("decide", () => {
  it("correct answer → summary on any turn", () => {
    for (const turn of [0, 1, 2]) expect(decide(at({ turn }), "answer", "correct").action).toBe("summary");
  });

  it("incorrect: hint 1, hint 2, then reveal", () => {
    expect(decide(at({ turn: 0 }), "answer", "incorrect")).toEqual({ action: "hint", hintLevel: 1 });
    expect(decide(at({ turn: 1, hintsGiven: 1 }), "answer", "partial")).toEqual({ action: "hint", hintLevel: 2 });
    expect(decide(at({ turn: 2, hintsGiven: 2 }), "answer", "incorrect")).toEqual({
      action: "reveal",
      revealReason: "final_incorrect",
    });
  });

  it("clarification only on turn 1, once; afterwards only hint 1 is allowed", () => {
    expect(decide(at({ turn: 0 }), "answer", "needs_clarification").action).toBe("clarify");
    const afterClarify = at({ turn: 1, clarificationUsed: true });
    expect(decide(afterClarify, "answer", "needs_clarification")).toEqual({ action: "hint", hintLevel: 1 });
    expect(decide(at({ turn: 1, clarificationUsed: true, hintsGiven: 1 }), "answer", "incorrect").action).toBe("redirect");
  });

  it("off-topic / empty / injection → redirect without hint; on final turn → reveal", () => {
    for (const intent of ["off_topic", "empty", "injection"] as const) {
      expect(decide(at({ turn: 0 }), intent, "not_applicable").action).toBe("redirect");
      expect(decide(at({ turn: 2 }), intent, "not_applicable")).toEqual({ action: "reveal", revealReason: "final_off_topic" });
    }
  });

  it("solution request reveals immediately", () => {
    expect(decide(at({ turn: 0 }), "solution_request", "not_applicable")).toEqual({ action: "reveal", revealReason: "requested" });
  });

  it("help request on turn 1 → hint 1", () => {
    expect(decide(at({ turn: 0 }), "help_request", "not_applicable")).toEqual({ action: "hint", hintLevel: 1 });
  });

  it("rejects turns after the run ends or after 3 turns", () => {
    expect(() => decide(at({ ended: true }), "answer", "correct")).toThrow();
    expect(() => decide(at({ turn: 3 }), "answer", "correct")).toThrow();
  });
});

describe("labelFor", () => {
  const end = (s: RunState, action: "summary" | "reveal", hints = 0) =>
    applyDecision({ ...s, hintsGiven: hints }, { action, revealReason: action === "reveal" ? "requested" : undefined }, "x", "y");

  it("maps outcomes to labels", () => {
    expect(labelFor(end(newRunState(), "summary", 0))).toBe("Demonstrated Understanding");
    expect(labelFor(end(newRunState(), "summary", 1))).toBe("Developing");
    expect(labelFor(end(newRunState(), "reveal", 0))).toBe("Getting Started");
  });

  it("clarification does not lower the label", () => {
    expect(labelFor(end({ ...newRunState(), clarificationUsed: true }, "summary"))).toBe("Demonstrated Understanding");
  });

  it("no label while running", () => expect(labelFor(newRunState())).toBeNull());
});
