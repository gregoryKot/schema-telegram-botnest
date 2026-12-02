// Пары [id раздела, id цели] из списка разделов: общая заготовка рёбер KB_LINKS.
export const each = <T>(
  list: T[],
  src: (g: T) => string,
  dst: (g: T) => readonly string[] | undefined,
): [string, string][] =>
  list.flatMap((g) =>
    (dst(g) ?? []).map((d) => [src(g), d] as [string, string]),
  );
