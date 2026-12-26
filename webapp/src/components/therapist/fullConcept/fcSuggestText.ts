// «+ Взять»: предложение дописывается в поле, а не заменяет набранное.
export function takeSuggestion(current: string, text: string, max: number): string {
  if (current.includes(text)) return current;
  const next = current.trim() ? `${current.trimEnd()}\n${text}` : text;
  return next.slice(0, max);
}

/** Что ещё не взято в поле; в заполненное до предела брать некуда. */
export const openSuggestions = <T extends { text: string }>(current: string, items: T[] | undefined, max: number): T[] =>
  current.length >= max ? [] : (items ?? []).filter((s) => !current.includes(s.text));
