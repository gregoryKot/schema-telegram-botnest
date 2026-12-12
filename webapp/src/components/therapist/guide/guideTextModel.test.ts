// Разбор текста листа: метки книг в конец абзаца, свёртка длинного пункта до первой фразы.
import { describe, it, expect } from 'vitest';
import { foldFirstSentence, liftCites, splitParagraphs } from './guideTextModel';
import { splitSentences } from './guideSentences';

const LONG = 'Останавливать Критика при первом же появлении и называть по имени: ограниченное родительство само по себе противоядие [Арнтц ПРЛ, гл. 8]. '
  + 'Если клиент резко «переключился», спросить, не услышал ли Критик наказание в словах терапевта, и вернуться к Уязвимому Ребёнку.';

describe('liftCites', () => {
  it('запятая между соседними метками не остаётся перед точкой', () => {
    expect(liftCites('Согласием на терапию [А, гл. 1], [Б, гл. 1].').text).toBe('Согласием на терапию.');
  });
  it('метка уходит из фразы вместе с пробелом, знак после неё остаётся', () => {
    expect(liftCites('Суть [Кембридж, гл. 8]. Дальше [Арнтц ПРЛ, гл. 9; Кембридж, гл. 8] и [Кембридж, гл. 8]')).toEqual({
      text: 'Суть. Дальше и', cites: ['Кембридж, гл. 8', 'Арнтц ПРЛ, гл. 9; Кембридж, гл. 8'],
    });
  });
  it('без меток — текст как есть', () => {
    expect(liftCites('просто\nтекст')).toEqual({ text: 'просто\nтекст', cites: [] });
  });
});

describe('foldFirstSentence', () => {
  it('длинный пункт — первая фраза с меткой книги и остаток', () => {
    const f = foldFirstSentence(LONG)!;
    expect(f.head).toMatch(/противоядие \[Арнтц ПРЛ, гл\. 8\]\.$/);
    expect(f.rest).toMatch(/^Если клиент/);
  });
  it('«гл. 8» внутри скобок и сокращения перед цифрой фразу не рвут', () => {
    const t = `${'Слово '.repeat(30)}по [Арнтц, гл. 9] и см. 3 раздел. ${'Ещё фраза длинная '.repeat(5)}`;
    expect(foldFirstSentence(t)!.head).toMatch(/3 раздел\.$/);
  });
  it('короткий пункт и пункт одной фразой — целиком', () => {
    expect(foldFirstSentence('Коротко. Ещё коротко.')).toBeNull();
    expect(foldFirstSentence('без точки '.repeat(40))).toBeNull();
  });
  it('номер пункта «1.» — не фраза: пункт не сворачивается в «1. ещё»', () => {
    const tail = 'Дальше идёт длинное пояснение шага, которое уходит под «ещё». '.repeat(4);
    const f = foldFirstSentence(`1. Связь и безопасность: первые месяцы. ${tail}`)!;
    expect(f.head).toBe('1. Связь и безопасность: первые месяцы.');
    expect(f.rest).toMatch(/^Дальше идёт/);
  });
  it('инициалы, «т. е.» и сокращения перед заглавной фразу не рвут', () => {
    const tail = 'Вторая фраза пункта достаточно длинная, чтобы остаток прошёл порог. '.repeat(4);
    for (const first of [
      'Модель описал Дж. Янг вместе с коллегами в первой книге.',
      'Клиент говорит из режима, т. е. Здоровый Взрослый пока молчит.',
      'Порядок шагов см. «Как проводить» на соседней вкладке листа.',
      'А. Арнтц советует начинать с безопасного места и не спешить.',
    ]) expect(foldFirstSentence(`${first} ${tail}`)!.head).toBe(first);
  });
  it('обрывок короче фразы головой не становится', () => {
    const tail = 'Потом идёт длинное пояснение, которое уходит под «ещё» целиком. '.repeat(4);
    expect(foldFirstSentence(`Да. Нет. А вот это уже настоящая первая фраза пункта. ${tail}`)!.head).toMatch(/фраза пункта\.$/);
  });
  it('остаток короче порога — целиком', () => {
    expect(foldFirstSentence(`${'а '.repeat(120)}. Хвост.`)).toBeNull();
  });
});

describe('splitParagraphs', () => {
  const part = 'слово '.repeat(30).trim();
  it('короткий текст — один абзац; фразы собираются, пока влезают в потолок', () => {
    expect(splitParagraphs('Раз. Два. Три.')).toEqual(['Раз. Два. Три.']);
    const text = `${'А'.repeat(150)}. ${'Б'.repeat(120)}. ${'В'.repeat(150)}.`;
    expect(splitParagraphs(text).map((p) => p.length <= 300)).toEqual([true, true]);
  });
  it('длинная фраза делится по «;», «:» и «→» вне скобок, скобки целы', () => {
    const parts = splitParagraphs(`Список: ${part}; ${part}; (${part}; ${part}) ${part}.`);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.join(' ')).toContain(`(${part}; ${part})`);
    expect(splitParagraphs(`${part} → ${part} → ${part} → ${part}`).length).toBeGreaterThan(1);
  });
  it('инициалы, «т. е.» и кавычки фразу не рвут', () => {
    expect(splitSentences('Так считал А. Арнтц, т. е. терапевт. Потом сказал «Хватит». Дальше.')).toEqual([
      'Так считал А. Арнтц, т. е. терапевт.', 'Потом сказал «Хватит».', 'Дальше.',
    ]);
  });
  it('вводная с «:» не остаётся одна перед слишком длинным куском', () => {
    const long = `${'слово '.repeat(70).trim()}.`;
    const parts = splitParagraphs(`Вводная фраза: ${long}`);
    expect(parts).toHaveLength(1);
    expect(parts[0].startsWith('Вводная фраза: слово')).toBe(true);
  });
  it('нумерованные шаги «1) … 2) …» — отдельные фразы; неделимая фраза остаётся целой', () => {
    expect(splitParagraphs(`Шаги. 1) ${'а '.repeat(80).trim()}. 2) ${'б '.repeat(80).trim()}.`).length).toBe(2);
    expect(splitParagraphs('а'.repeat(400))).toEqual(['а'.repeat(400)]);
  });
  it('перевод строки — граница автора: абзацы и пункты «— …» не склеиваются, пустые строки отброшены', () => {
    expect(splitParagraphs('Раз. Два.\n\nТри:\n— четыре;\n— пять.')).toEqual(['Раз. Два.', 'Три:', '— четыре;', '— пять.']);
    expect(splitParagraphs(`${'а '.repeat(200).trim()}.\n\nКоротко.`).at(-1)).toBe('Коротко.');
  });
});
