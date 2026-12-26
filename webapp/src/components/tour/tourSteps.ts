// Шаги подсказки первого входа на «Сегодня»: настоящий элемент экрана (target — селектор)
// и подпись «что это и зачем». Порядок — путь клиента: трекер → разбор → дневник → где всё лежит.
type Tr = (ty: string, vy: string) => string;

export interface TourStep {
  id: 'tracker' | 'case' | 'diary' | 'records';
  /** Первый видимый элемент по селектору — вырез; не нашёлся — шаг выпадает. */
  target: string;
  title: string;
  text: string;
}

/** onTask — над плитками карточка задания терапевта: начать — с неё, а трекер — дальше. */
export const buildTourSteps = (tr: Tr, onTask = false): TourStep[] => [
  {
    id: 'tracker',
    target: '[data-tour="tracker"]',
    title: 'Трекер',
    text: onTask ? tr('Минута в день — как ты сейчас по пяти потребностям.', 'Минута в день — как вы сейчас по пяти потребностям.') : tr('Начни отсюда: минута в день — как ты сейчас по пяти потребностям.',
      'Начните отсюда: минута в день — как вы сейчас по пяти потребностям.'),
  },
  {
    id: 'case',
    target: '[data-tour="case"]',
    title: 'Что случилось',
    text: tr('Что-то задело — разбери по шагам: что было, что почувствовалось, какой режим включился.',
      'Что-то задело — разберите по шагам: что было, что почувствовалось, какой режим включился.'),
  },
  {
    id: 'diary',
    target: '[data-tour="diary"]',
    title: 'Дневник',
    text: 'Короткая запись без формы: мысль, благодарность, заметка о дне.',
  },
  {
    id: 'records',
    target: 'nav a[href="/diary"]',
    title: 'Записи',
    text: 'Здесь копится всё сделанное. Через 3–5 дней по записям видно, какие потребности проседают.',
  },
];

/** Первый элемент по селектору, у которого есть размер: меню телефона и компьютера живут в DOM вместе. */
export function findTarget(selector: string, root: ParentNode = document): HTMLElement | null {
  for (const el of Array.from(root.querySelectorAll<HTMLElement>(selector))) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}
