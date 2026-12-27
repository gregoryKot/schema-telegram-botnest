// Цвет потребности в истории — решение 7 «Палитра данных» (docs/design/APP_2026-11.md): одна
// потребность — один цвет и в колесе, и в линиях недели, и в числах строк. Графика (лепесток,
// линия) — needDataColor (needDataColor.ts, единственный источник палитры данных, тот же цвет,
// что у шкалы трекера и полосок дня). Здесь только своё: число текстом — читаемый вариант того же
// оттенка (--need-N-strong, правило frontend-visual): ≥4.5:1 к белой
// строке и ≥3:1 к бумаге своей потребности (крупная цифра карточки недели). Сверка — needInk.test.ts.
import type { NeedId } from '../../../../shared/src/needs/types';
import { needDataColor } from '../needDataColor';

export const NEED_TEXT_INK: Record<NeedId, string> = {
  attachment: 'var(--need-1-strong)',
  autonomy: 'var(--need-2-strong)',
  expression: 'var(--need-3-strong)',
  play: 'var(--need-4-strong)',
  limits: 'var(--need-5-strong)',
};

/** Переменные цвета потребности для строки или карточки: --need-ink (графика), --need-text (число). */
export function inkVars(id: string): Record<'--need-ink' | '--need-text', string> {
  const ink = needDataColor(id);
  return ink
    ? { '--need-ink': ink, '--need-text': NEED_TEXT_INK[id as NeedId] }
    : { '--need-ink': 'var(--text-sub)', '--need-text': 'var(--text)' };
}
