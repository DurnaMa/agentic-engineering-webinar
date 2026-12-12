import { normalizeAnswer } from "./normalize.js";

export function isMcAnswerCorrect(task, index) {
  return task.type === "mc" && index === task.correctIndex;
}

export function isTextAnswerCorrect(task, value) {
  if (task.type !== "text") return false;

  const normalized = normalizeAnswer(value);
  if (!normalized) return false;

  return task.acceptedAnswers.some(
    (answer) => normalizeAnswer(answer) === normalized
  );
}
