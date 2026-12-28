// Блок «Мост к терапевту» для /stats (правило №8): сколько раз показали строки
// «это самопомощь, не замена терапии», как часто открывают лист, переходят к
// записи и доходят до заявки. Чистый форматтер, покрыт тестом, включая нули.
// Язык простой: «показали строку», «открыли лист», «перешли к записи» —
// без терминов. Безличный: отчёт админский, без обращения.

export interface TherapyNudgeMetrics {
  /** Показы по местам (action=shown), в порядке THERAPY_NUDGE_PLACES. */
  shownByPlace: Array<{ place: string; count: number }>;
  /** Показы карточки по сигналу в разрезе причины, в порядке THERAPY_NUDGE_TRIGGERS. */
  signalByTrigger: Array<{ trigger: string; count: number }>;
  /** Открыли лист «Поговорить с кем-то». */
  open: number;
  /** Перешли к записи. */
  book: number;
  /** Нажали «написать». */
  write: number;
  /** Скрыли карточку: «Не сейчас» у карточки по сигналу и «Скрыть» у постоянной (с 2026-11-08). */
  dismiss: number;
  /** Свой терапевт без канала связи: перешли к ближайшей встрече. */
  session: number;
  /** «Специалист» на карточке: открыли лист с заявкой на кабинет. */
  specialist: number;
  /** Заявок с формы знакомства, пришедших из приложения. */
  introFromApp: number;
  /** Записей на слот, пришедших из приложения. */
  bookingFromApp: number;
}

// Подписи мест словами, без id. Порядок — как в реестре.
// home: до 2026-11-05 строка стояла внизу главной, с 5 ноября до выкладки
// more_bottom шла с той же меткой уже из «Ещё» — подпись честна к обоим.
const PLACE_LABELS: Record<string, string> = {
  home: 'внизу главной или «Ещё» (прежняя метка)',
  tracker_done: 'после трекера',
  case_done: 'после разбора случая',
  diary_done: 'после дневника',
  more: 'в «Ещё»',
  more_bottom: 'внизу «Ещё»',
  home_card: 'карточкой на главной',
  practice: 'в «Практиках»',
  diary: 'в «Записях»',
  exercise_start: 'на входе в упражнение',
  test_start: 'на входе в тест',
  why: 'в листе «Зачем это всё»',
  childhood_result: 'на итоге «Колеса детства»',
  profile: 'в профиле',
  share: 'в листе «Поделиться»',
  schema_info: 'в справочнике «Как это работает»',
  weekly_card: 'на карточке недели',
  need_person: 'в листе «Мне нужен человек»',
};

const TRIGGER_LABELS: Record<string, string> = {
  low_index: 'низкий индекс',
  repeat_mode: 'режим повторяется',
  crisis: 'кризис',
  none: 'без причины',
};

function nonZero(
  rows: Array<{ key: string; count: number }>,
  labels: Record<string, string>,
): string[] {
  const counts = new Map(rows.map((r) => [r.key, r.count]));
  return Object.keys(labels)
    .map((key) => [labels[key], counts.get(key) ?? 0] as const)
    .filter(([, count]) => count > 0)
    .map(([label, count]) => `${label} ${count}`);
}

export function formatTherapyNudge(m: TherapyNudgeMetrics): string {
  const title = '🌉 <b>Мост к терапевту</b> (за 30 дней)';
  const places = nonZero(
    m.shownByPlace.map((r) => ({ key: r.place, count: r.count })),
    PLACE_LABELS,
  );
  const signalShown =
    m.shownByPlace.find((r) => r.place === 'signal_card')?.count ?? 0;
  const triggers = nonZero(
    m.signalByTrigger.map((r) => ({ key: r.trigger, count: r.count })),
    TRIGGER_LABELS,
  );
  const actions = [
    m.open > 0 ? `открыли лист ${m.open}` : null,
    m.book > 0 ? `перешли к записи ${m.book}` : null,
    m.write > 0 ? `нажали «написать» ${m.write}` : null,
    m.dismiss > 0 ? `скрыли карточку ${m.dismiss}` : null,
    m.session > 0 ? `перешли к встрече со своим терапевтом ${m.session}` : null,
    m.specialist > 0
      ? `открыли рассказ о кабинете для специалистов ${m.specialist}`
      : null,
  ].filter((s): s is string => s !== null);

  const lines: string[] = [];
  if (places.length > 0) lines.push(`Показали строку: ${places.join(', ')}.`);
  if (signalShown > 0) {
    const byTrigger = triggers.length > 0 ? ` (${triggers.join(', ')})` : '';
    lines.push(`Показали карточку по сигналу: ${signalShown}${byTrigger}.`);
  }
  if (actions.length > 0) lines.push(`${capitalize(actions.join(', '))}.`);
  if (m.introFromApp > 0) {
    lines.push(`Заявок с формы знакомства из приложения: ${m.introFromApp}.`);
  }
  if (m.bookingFromApp > 0) {
    lines.push(`Записей на слот из приложения: ${m.bookingFromApp}.`);
  }
  if (lines.length === 0) lines.push('Пока ничего.');
  return [title, ...lines].join('\n');
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
