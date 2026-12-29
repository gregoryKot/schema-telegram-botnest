import type { Sheet } from '../types';
import type { CaseAnswers } from './request';
import { day } from './day';

/** Концептуализация: главы одной таблицей «что · ответ», супервизия в конце. */
export function caseSheet({ answers }: { answers: CaseAnswers }): Sheet {
  return {
    file: 'kontseptualizatsiya', eyebrow: 'Схема-терапия', title: answers.name ? `Концептуализация · ${answers.name}` : 'Концептуализация',
    lede: answers.facts ? `В терапии: ${answers.facts}` : 'Записи терапевта о случае', date: day(answers),
    blocks: answers.parts.flatMap((p): Sheet['blocks'] => [
      { kind: 'heading', text: p.title },
      { kind: 'rows', plain: true, rows: p.items.map((i) => ({ title: i.head, answer: i.lines.map((l) => (l.label ? `${l.label}: ${l.text}` : l.text)).join('\n') })) },
    ]),
  };
}
