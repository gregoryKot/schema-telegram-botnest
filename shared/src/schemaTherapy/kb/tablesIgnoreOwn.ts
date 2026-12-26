// Часть KB_SCAN_IGNORE (kb/tables.ts): свои наборы ключей и образцы, совпадающие с id
// базы знаний, но не таблицы по ним.
import type { KbIgnore } from './check';

export const KB_OWN_SETS_IGNORE: readonly KbIgnore[] = [
  {
    file: 'shared/src/therapy/fullConcept/ids.ts',
    why: 'FC_NEEDS — девять детских потребностей полной концептуализации, свой закрытый набор, а не пять потребностей продукта (NEED_ORDER)',
  },
  {
    file: 'webapp/src/components/art/SignArt.tsx',
    why: 'ключи — знаки SignKey (need_*), полноту держит тип Record<SignKey, Art> (tsc)',
  },
  {
    file: 'webapp/src/pages/landing/AppPreview.tsx',
    why: 'картинка-образец экрана на лендинге: несколько потребностей для вида, не таблица',
  },
  {
    file: 'webapp/src/components/trackerOverlay/DayBars.tsx',
    why: 'подписи столбиков с мягкими переносами для длинных названий, остальные — NEED_NAMES; не таблица знаний',
  },
  {
    file: 'src/analytics/case-steps.constants.ts',
    why: 'допустимые meta.needId у case_need_tracker (= NEED_ORDER сайта): белый список аналитики, не таблица знаний',
  },
];
