import { describe, expect, it } from "vitest";
import {
  getClickableOrder,
  getSpeedclickSequence,
  isSequenceCorrect
} from "../js/logic/speedclick.js";
import { tasks } from "../js/data.js";

const task = tasks.find((entry) => entry.type === "speedclick");

describe("speedclick", () => {
  it("builds a deterministic five-symbol sequence", () => {
    const sequence = getSpeedclickSequence(task);
    expect(sequence).toHaveLength(5);
    expect([...sequence].sort()).toEqual([...task.symbols].sort());
    expect(getSpeedclickSequence(task)).toEqual(sequence);
  });

  it("uses a clickable order different from the target", () => {
    const target = getSpeedclickSequence(task).join("|");
    const order = getClickableOrder(task);

    expect(order.join("|")).not.toBe(target);
    expect([...order].sort()).toEqual([...task.symbols].sort());
  });

  it("checks the picked sequence", () => {
    const target = getSpeedclickSequence(task);
    expect(isSequenceCorrect(task, target)).toBe(true);
    expect(
      isSequenceCorrect(task, [target[1], target[0], ...target.slice(2)])
    ).toBe(false);
    expect(isSequenceCorrect(task, target.slice(0, 4))).toBe(false);
  });
});
