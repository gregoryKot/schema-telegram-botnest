import {
  EMPTY_SELF_MAP_METRICS,
  formatSelfMapMetrics,
} from './self-map-metrics.format';

describe('formatSelfMapMetrics', () => {
  it('пустая БД: честное «пока никто», без нулей и NaN', () => {
    const t = formatSelfMapMetrics(EMPTY_SELF_MAP_METRICS);
    expect(t).toContain('Пока никто не переходил');
    expect(t).not.toMatch(/NaN|undefined/);
  });

  it('действия карты и экрана про Критика — отдельными строками', () => {
    const t = formatSelfMapMetrics({
      ...EMPTY_SELF_MAP_METRICS,
      reply: 7,
      reply_shown: 9,
      reply_ready: 5,
      reply_own: 2,
      reply_skip: 1,
      new_case: 6,
      critic: 5,
      critic_diary: 4,
      critic_say: 8,
      critic_person: 3,
      critic_breathe: 2,
      critic_help: 1,
      child: 6,
      child_say: 3,
      child_help: 2,
    });
    expect(t).toContain('«Ответить этой части» 7 · разобрать момент 6');
    expect(t).toContain(
      'открыли 9 · сказали готовой фразой 5 · своими словами 2 · пропустили 1',
    );
    expect(t).toContain('с карты 5 · после дневника 4');
    expect(t).toContain(
      'сказали фразу себе 8 · позвали человека 3 · подышали 2 · «Мне очень плохо» 1',
    );
    expect(t).toContain('про детскую часть открыли 6 · сказали фразу себе 3');
  });

  it('показывает все пять переходов', () => {
    const t = formatSelfMapMetrics({
      ...EMPTY_SELF_MAP_METRICS,
      mode: 5,
      schema: 4,
      patterns: 3,
      ysq_test: 2,
      map: 1,
    });
    expect(t).toContain(
      'В карточку режима 5 · в схему 4 · в «Мои паттерны» 3 · в тест 2 · из «Моих паттернов» на карту 1',
    );
  });

  it('«Мой путь» и план на трудный день — своими строками', () => {
    const t = formatSelfMapMetrics({
      ...EMPTY_SELF_MAP_METRICS,
      path_screen: 4,
      path_step: 3,
      path_feed: 2,
      plan_open: 8,
      plan_saved: 5,
      plan_deleted: 1,
      plan_reminders_off: 2,
    });
    expect(t).toContain('из шапки 4 · нажали кнопку шага 3 · открыли ленту 2');
    expect(t).toContain(
      'открыли 8 · сохранили 5 · удалили 1 · выключили напоминания 2',
    );
  });
});
