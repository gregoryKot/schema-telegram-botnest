// Подсветка найденного через CSS Custom Highlight API: без правки DOM; нет его (старый iOS) — только прокрутка.
type Highlights = { set(name: string, h: unknown): void; delete(name: string): void };
type HighlightCtor = new (...ranges: Range[]) => unknown;

/** Красит все совпадения (`find-hit`) и текущее поверх (`find-current`, его может не быть). Возвращает «стереть». */
export function paintFound(ranges: readonly Range[], current?: Range): () => void {
  const registry = (globalThis.CSS as unknown as { highlights?: Highlights } | undefined)?.highlights;
  const Ctor = (globalThis as unknown as { Highlight?: HighlightCtor }).Highlight;
  if (!registry || !Ctor) return () => {};
  registry.set('find-hit', new Ctor(...ranges));
  if (current) registry.set('find-current', new Ctor(current));
  return () => { registry.delete('find-hit'); registry.delete('find-current'); };
}
