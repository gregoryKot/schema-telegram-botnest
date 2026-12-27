// Какие запросы ведут к «Мне очень плохо» и где строка стоит.
import { describe, expect, it, vi } from 'vitest';
import { HELP_GROUP, isHelpQuery } from './helpRow';
import { buildPaletteRows, searchPalette, type PaletteInput } from './paletteRows';

const input = (over: object = {}) => ({
  query: '', tr: (ty: string) => ty, therapist: false, therapistMode: false, screenShare: false, clients: [], guide: null,
  own: { tasks: [], plans: [] }, casework: [], articles: [], recent: [], assign: null, run: { crisis: vi.fn() }, ...over,
}) as unknown as PaletteInput;

describe('isHelpQuery', () => {
  it.each(['не хочу жить', 'суицид', 'мне плохо', 'Мне очень плохо', 'паника', 'пани', 'паническая атака', 'помощь', 'помо', 'помогите', 'я больше так не могу', 'нет сил', 'телефон доверия', 'SOS', 'мне плохо.', 'плохо!', 'так плохо(', '«паника»', 'SOS!'])('«%s» — да', (q) => {
    expect(isHelpQuery(q)).toBe(true);
  });
  it.each(['', 'дневник', 'покинутость', 'плоховато нарисовано', 'компания', 'настройки', 'сила', 'помидор'])('«%s» — нет', (q) => {
    expect(isHelpQuery(q)).toBe(false);
  });
});

describe('строка «Мне очень плохо»', () => {
  it('первая, даже когда нашлось другое; действие открывает контакты помощи', () => {
    const run = { crisis: vi.fn() };
    const rows = buildPaletteRows(input({ query: 'паника', articles: [{ slug: 'p', title: 'Паника', description: '' }], run }));
    expect(rows[0]).toMatchObject({ key: 'action:crisis', group: HELP_GROUP, label: 'Мне очень плохо' });
    rows[0].action();
    expect(run.crisis).toHaveBeenCalled();
  });
  it('запрос в латинской раскладке («gfybrf») тоже ведёт к помощи', () => {
    expect(searchPalette(input({ query: 'gfybrf' })).rows[0].key).toBe('action:crisis');
  });
  it('терапевту в режиме клиента — есть, в кабинете — нет: там первым лист о риске', () => {
    const has = (over: object) => buildPaletteRows(input({ query: 'суицид', therapist: true, ...over })).some((r) => r.key === 'action:crisis');
    expect(has({ therapistMode: false })).toBe(true);
    expect(has({ therapistMode: true })).toBe(false);
  });
});
