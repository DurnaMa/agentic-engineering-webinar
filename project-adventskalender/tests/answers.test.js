import { describe, expect, it } from "vitest";
import { isMcAnswerCorrect, isTextAnswerCorrect } from "../js/logic/answers.js";
import { tasks } from "../js/data.js";

const byDay = (day) => tasks.find((task) => task.day === day);

describe("answer validation", () => {
  it("checks mc answers", () => {
    const task = byDay(1);
    expect(isMcAnswerCorrect(task, task.correctIndex)).toBe(true);
    expect(
      isMcAnswerCorrect(task, (task.correctIndex + 1) % task.options.length)
    ).toBe(false);
    expect(isMcAnswerCorrect({ type: "text" }, 0)).toBe(false);
  });

  it("checks text answers with normalization", () => {
    const task = byDay(13);
    expect(isTextAnswerCorrect(task, "Adventskranz")).toBe(true);
    expect(isTextAnswerCorrect(task, " adventskranz! ")).toBe(true);
    expect(isTextAnswerCorrect(task, "Adventkranz")).toBe(true);
    expect(isTextAnswerCorrect(task, "Adventskranz aus Tannengrün")).toBe(false);
    expect(isTextAnswerCorrect(task, "")).toBe(false);
    expect(isTextAnswerCorrect({ type: "mc" }, "Adventskranz")).toBe(false);
  });
});
