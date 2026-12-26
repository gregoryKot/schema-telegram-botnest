import { formatPathMetrics } from './path-metrics.format';
import type { PathMetrics } from './path-metrics.types';

const EMPTY: PathMetrics = {
  created30: 0,
  quick30: 0,
  phasesStarted30: 0,
  phasesFinished30: 0,
  phasesReopened30: 0,
  sessionsMarked30: 0,
  shifted30: 0,
  drafts30: 0,
  printed30: 0,
  templatesSaved30: 0,
  templatesUsed30: 0,
  templatesDeleted30: 0,
  clientOpened30: 0,
};

describe('formatPathMetrics', () => {
  it('пустая БД — человеческая строка, не 0/NaN/мусор', () => {
    const text = formatPathMetrics(EMPTY);
    expect(text).toContain('🧭 <b>Путь клиента</b> (за месяц)');
    expect(text).toContain('Пока никто не собирал путь.');
    expect(text).not.toMatch(/NaN|undefined|: 0/);
  });

  it('печатает только ненулевые строки', () => {
    const text = formatPathMetrics({
      ...EMPTY,
      created30: 3,
      quick30: 1,
      phasesStarted30: 5,
      phasesReopened30: 2,
      shifted30: 1,
      printed30: 2,
      templatesSaved30: 4,
      templatesUsed30: 1,
      clientOpened30: 2,
    });
    expect(text).toContain('Путей собрано: 3');
    expect(text).toContain('Из них в одно нажатие: 1');
    expect(text).toContain('Этапов начато: 5');
    expect(text).toContain('Раз этап вернули в работу: 2');
    expect(text).toContain('Раз сдвигали сроки: 1');
    expect(text).toContain('Раз печатали путь: 2');
    expect(text).toContain('Клиенты открыли свой путь, раз: 2');
    expect(text).toContain('Своих шаблонов сохранено: 4');
    expect(text).toContain('Путей из своего шаблона: 1');
    expect(text).not.toMatch(
      /Своих шаблонов удалено|Этапов завершено|Черновиков|NaN|: 0/,
    );
  });
});
