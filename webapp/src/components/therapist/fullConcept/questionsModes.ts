// Глава 5 «Режимы»: Счастливый Ребёнок, Здоровый Взрослый одним списком, затем списки.
import { FC_QUALITIES, type FcQualityId } from '../../../../../shared/src/therapy/fullConcept/ids';
import { FC_MID } from '../../../../../shared/src/therapy/fullConcept/model';
import type { FcHappyChild, FcQuality } from '../../../../../shared/src/therapy/fullConcept/types';
import type { ModeCard } from '../../../../../shared/src/mode/modeCards/types';
import { entry, patchChapter } from './fcDoc';
import { modeListQuestions } from './questionsModeLists';
import type { FcSources } from './fcSources';
import type { Doc, FcQuestion, FcTextField } from './fcTypes';

export const QUALITY_NAMES: Record<FcQualityId, string> = {
  reflect: 'Смотреть на себя со стороны',
  feel: 'Замечать и выдерживать чувства',
  reality: 'Опираться на то, что есть на самом деле',
  identity: 'Понимать, кто я и что мне важно',
  assert: 'Отстаивать своё, уважая других',
  responsibility: 'Отвечать за свои решения',
  care: 'Заботиться не только о себе',
  hope: 'Сохранять надежду',
};
const LEVELS = ['слабо', 'местами', 'опора'].map((label, i) => ({ id: i + 1, label }));

const happy = (id: keyof FcHappyChild, label: string): FcTextField => ({
  id: `happy-${id}`, label, max: FC_MID,
  value: (d) => d.modes?.happy?.[id] ?? '',
  set: (d, v) => patchChapter(d, 'modes', { happy: { ...d.modes?.happy, [id]: v } }),
});

const quality = (id: FcQualityId) =>
  entry<FcQuality>((d) => d.modes?.healthy, (d, healthy) => patchChapter(d, 'modes', { healthy }), id);

export function modesQuestions(s: FcSources, doc: Doc, cards?: Record<string, ModeCard>): FcQuestion[] {
  return [
    {
      id: 'happy', chapter: 'modes', group: 'Счастливый Ребёнок', title: 'Где оживает Счастливый Ребёнок?',
      hint: 'Радость и игра там, где спокойно и безопасно.', about: { kind: 'mode', id: 'happy_child' },
      blocks: [{
        kind: 'texts',
        fields: [happy('spontaneity', 'Спонтанность'), happy('play', 'Игра и удовольствие'), happy('creativity', 'Творчество и интерес')],
      }],
    },
    {
      id: 'healthy', chapter: 'modes', group: 'Здоровый Взрослый', title: 'На что уже можно опереться?',
      hint: 'Отметка на каждую сторону. Пример из жизни — по желанию.', about: { kind: 'mode', id: 'healthy_adult' },
      blocks: [{
        kind: 'levels', options: LEVELS,
        rows: FC_QUALITIES.map((id) => ({
          name: QUALITY_NAMES[id],
          level: quality(id)('level', undefined as number | undefined),
          note: { id: `healthy-${id}`, label: 'Пример из жизни', max: FC_MID, ...quality(id)('note', '') },
        })),
      }],
    },
    ...modeListQuestions(s, doc, cards),
  ];
}
