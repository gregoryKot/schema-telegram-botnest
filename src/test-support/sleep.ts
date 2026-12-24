/** Пауза в тестах и их обвязке. */
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
