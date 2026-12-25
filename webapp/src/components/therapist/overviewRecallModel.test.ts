import { describe, it, expect } from 'vitest';
import { firstPhrase, lastPhrase, recallModes, RECALL_MODES, sessionPlanTitle, sinceLast, SPARK } from './overviewRecallModel';

const today = '2026-12-03'; // четверг

describe('одна фраза из текста', () => {
  it('запрос — первая фраза первой строки, без точки на конце', () => {
    expect(firstPhrase('\n Ссоры с мужем. Потом не спит.\nЕщё строка')).toBe('Ссоры с мужем');
    expect(firstPhrase('Почему снова? Не знает.')).toBe('Почему снова?');
    expect(firstPhrase('')).toBe('');
  });
  it('прошлая сессия — последняя фраза последней строки', () => {
    expect(lastPhrase('Говорили про ссору.\nДошли до окна. Остановились на том, что хочется тепла.\n\n')).toBe('Остановились на том, что хочется тепла');
    expect(lastPhrase('Одна фраза без точки')).toBe('Одна фраза без точки');
    expect(lastPhrase('Молчит…')).toBe('Молчит…');
  });
  it('сокращение и номер пункта фразу не режут', () => {
    expect(firstPhrase('Избегает встреч, т. е. сидит дома. Дальше.')).toBe('Избегает встреч, т. е. сидит дома');
    expect(lastPhrase('1. Разобрали ссору')).toBe('1. Разобрали ссору');
  });
});

describe('recallModes', () => {
  const link = (modeId: string, manifest: string, alias = '') => ({ modeId, alias, schemaIds: [], needIds: [], origin: '', manifest, strategy: '' });
  it('пусто — режимов нет', () => expect(recallModes(null, {})).toEqual([]));
  it('здоровые не входят; описанные словами — первыми; имя — своё, иначе обычное', () => {
    const r = recallModes({ modeIds: ['healthy_adult', 'vulnerable_child', 'punitive_critic'], modeLinks: [link('punitive_critic', 'стыдит за ошибки', 'Судья')] }, {});
    expect(r.map((m) => [m.id, m.name])).toEqual([['punitive_critic', 'Судья'], ['vulnerable_child', 'Уязвимый Ребёнок']]);
    expect(r[0].sign).toBe('looming');
  });
  it('не больше трёх; черновик поверх сохранённого', () => {
    const modeIds = ['vulnerable_child', 'angry_child', 'punitive_critic', 'demanding_critic', 'detached_protector'];
    expect(recallModes({ modeIds: ['healthy_adult'] }, { modeIds })).toHaveLength(RECALL_MODES);
  });
});

describe('sessionPlanTitle', () => {
  it('встреча сегодня (датой или днём недели) — «Сегодня», иначе — «Дальше»', () => {
    expect(sessionPlanTitle({ nextSession: today }, today)).toBe('Сегодня');
    expect(sessionPlanTitle({ nextSession: null, meetingDays: [4] }, today)).toBe('Сегодня');
    expect(sessionPlanTitle({ nextSession: '2026-12-05' }, today)).toBe('Дальше');
    expect(sessionPlanTitle({ nextSession: null, meetingDays: [] }, today)).toBe('Дальше');
  });
});

describe('sinceLast: с тех пор', () => {
  const h = (rows: [string, number | null][]) => rows.map(([date, index]) => ({ date, index }));
  const word = (from: number, to: number) => sinceLast(h([['2026-11-21', from], [today, to]]), [], '2026-11-20')!.word;
  it('направление словом; сдвиг меньше половины балла — «Держится ровно»', () => {
    expect(word(3.8, 6.6)).toBe('Стало лучше');
    expect(word(6.6, 3.8)).toBe('Стало хуже');
    expect(word(6, 6.4)).toBe('Держится ровно');
    expect(word(6, 6.5)).toBe('Стало лучше');
  });
  it('дни до прошлой сессии и дни без оценки не считаются; одного дня мало', () => {
    expect(sinceLast(h([['2026-11-01', 2], [today, 7]]), [], '2026-11-20')).toBeNull();
    expect(sinceLast(h([['2026-11-21', null], [today, 7]]), [], '2026-11-20')).toBeNull();
    expect(sinceLast([], [], '2026-11-20')).toBeNull();
  });
  it('линия идёт по дням слева направо и не выходит из холста', () => {
    const { points } = sinceLast(h([[today, 9], ['2026-11-21', 1], ['2026-11-23', 5]]), [], '2026-11-20')!;
    expect(points.map((p) => p[0])).toEqual([...points.map((p) => p[0])].sort((a, b) => a - b));
    expect(points[0][1]).toBeGreaterThan(points[2][1]); // выше оценка — выше точка
    for (const [x, y] of points) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(SPARK.width); expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(SPARK.height); }
  });
  it('последняя запись клиента с дня сессии; старые и пустые не берутся', () => {
    const e = (date: string, excerpt: string) => ({ type: 'gratitude' as const, date, excerpt });
    const diary = [e('2026-11-25', ' '), e('2026-11-22', 'Он задержался'), e('2026-11-21', 'раньше'), e('2026-11-19', 'до сессии')];
    expect(sinceLast([], diary, '2026-11-20')).toEqual({ word: null, points: [], entry: 'Он задержался' });
    expect(sinceLast([], diary, '2026-11-23')).toBeNull();
  });
});
