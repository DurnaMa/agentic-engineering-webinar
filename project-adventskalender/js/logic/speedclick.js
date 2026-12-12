import { seededShuffle } from "./grid.js";

/**
 * The sequence is derived deterministically from the day, so it stays the
 * same across attempts and reloads.
 */
export function getSpeedclickSequence(task) {
  return seededShuffle(task.symbols, (task.day * 2654435761) >>> 0);
}

/**
 * The clickable symbols use a different deterministic order. If both orders
 * happen to match, the clickable order is reversed so the task stays a task.
 */
export function getClickableOrder(task) {
  const target = getSpeedclickSequence(task);
  const order = seededShuffle(task.symbols, (task.day * 40503 + 17) >>> 0);

  return order.join("|") === target.join("|") ? [...order].reverse() : order;
}

export function isSequenceCorrect(task, picked) {
  const target = getSpeedclickSequence(task);

  return (
    picked.length === target.length &&
    picked.every((symbol, index) => symbol === target[index])
  );
}
