// «+ Взять»: предложение дописывается в поле, а не заменяет набранное.
export function takeSuggestion(current: string, text: string, max: number): string {
  if (current.includes(text)) return current;
  const next = current.trim() ? `${current.trimEnd()}\n${text}` : text;
  return next.slice(0, max);
}

/** Что ещё не взято в поле. Поверх набранного предлагается только то, что влезет целиком. */
export function openSuggestions<T extends { text: string }>(current: string, items: T[] | undefined, max: number): T[] {
  if (current.length >= max) return [];
  const used = current.trim() ? current.trimEnd().length + 1 : 0;
  return (items ?? []).filter((s) => !current.includes(s.text) && (!used || used + s.text.length <= max));
}
