// Названия режимов, схем и техник в тексте записи (.claude/rules/knowledge-base.md, «Название в тексте —
// значит, и связь в поле»): поиск по основам слов, без морфологии, в записях любого вида.
const norm = (s: string) => s.replace(/ё/g, 'е').replace(/Ё/g, 'Е');
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Регэксп названия по основам слов (слово без двух последних букв): «Уязвимый Ребёнок» ловит
 * и «Уязвимого Ребёнка». Название из одного слова — с учётом регистра: «Агрессор» — режим,
 * «агрессивный» — нет.
 */
export function modeNamePattern(name: string): RegExp {
  const words = norm(name)
    .split(/[\s/–—-]+/)
    .filter(Boolean);
  const stems = words.map(
    (w) => `${escape(w.slice(0, Math.max(4, w.length - 2)))}\\S*`,
  );
  const flags = words.length > 1 ? 'giu' : 'gu';
  return new RegExp(`(?<!\\p{L})${stems.join('[\\s-]+')}`, flags);
}

/**
 * id режимов, чьи названия встречаются в тексте. Длинные названия ищутся первыми и
 * вырезаются: «Подозрительный Гиперконтролёр» не засчитывается ещё и «Гиперконтролёру».
 */
export function mentionedModes(
  text: string,
  modes: readonly { id: string; name: string }[],
): string[] {
  let rest = norm(text);
  const words = (n: string) => n.split(/[\s-]+/).length;
  const found: string[] = [];
  for (const m of [...modes].sort((a, b) => words(b.name) - words(a.name))) {
    const re = modeNamePattern(m.name);
    if (!re.test(rest)) continue;
    found.push(m.id);
    rest = rest.replace(re, ' ');
  }
  return [...new Set(found)];
}

// Поля связей (`*Ids`) и служебные поля: их значения — id и метки, не текст для чтения.
const NOT_TEXT = new Set([
  'id',
  'modeId',
  'schemaId',
  'name',
  'group',
  'techniques',
  'moreTechniques',
  'sources',
  'task',
]);

/** Весь читаемый текст записи любого вида: строки полей, кроме id, связей и источников. */
export function recordText(record: object): string {
  const out: string[] = [];
  const walk = (v: unknown): void => {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object')
      for (const [k, x] of Object.entries(v))
        if (!NOT_TEXT.has(k) && !k.endsWith('Ids')) walk(x);
  };
  walk(record);
  return out.join('\n');
}

/** Название схемы для поиска в тексте: первая часть до «/», как пишут в тексте («схема Покинутости»). */
export function schemaSearchName(name: string): string {
  return name.split(' / ')[0];
}

/** Запись для сверки «текст ↔ поле»: ключ пары, текст и id, уже стоящие в поле связи. */
export interface MentionSource {
  key: string;
  text: string;
  linked: readonly string[];
}

/** Пары `ключ→id`: название есть в тексте, а id в поле связи нет. id «a|b» закрывает любой из двух. */
export function unlinkedMentions(
  sources: readonly MentionSource[],
  names: readonly { id: string; name: string }[],
): string[] {
  return sources.flatMap((s) =>
    mentionedModes(s.text, names)
      .filter((id) => !id.split('|').some((x) => s.linked.includes(x)))
      .map((id) => `${s.key}→${id}`),
  );
}
