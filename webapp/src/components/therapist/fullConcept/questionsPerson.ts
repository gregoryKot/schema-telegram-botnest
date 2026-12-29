// Глава 1 «Человек и запрос».
import { FC_LONG, FC_MID, FC_SHORT } from '../../../../../shared/src/therapy/fullConcept/model';
import type { FcPerson } from '../../../../../shared/src/therapy/fullConcept/types';
import { chapterList, chapterText } from './fcDoc';
import { FROM_CONCEPT, suggestions, type FcSources } from './fcSources';
import type { FcOption, FcQuestion, FcTextField } from './fcTypes';

const field = (
  id: keyof FcPerson & string, label: string, max: number, extra: Partial<FcTextField> = {},
): FcTextField => ({ id, label, max, ...chapterText('person', id), ...extra });

export const IMPRESSIONS: FcOption[] = [
  ['open', 'открытость'], ['guarded', 'настороженность'], ['tense', 'напряжение'], ['restraint', 'сдержанность'],
  ['anxious', 'тревожность'], ['low', 'подавленность'], ['irritated', 'раздражение'], ['charm', 'обаяние'],
  ['pleasing', 'желание понравиться'], ['distant', 'отстранённость'], ['tearful', 'слёзы близко'], ['talkative', 'много объяснений'],
].map(([id, label]) => ({ id, label }));

export function personQuestions(s: FcSources, concerns: string): FcQuestion[] {
  return [
    {
      id: 'person', chapter: 'person', help: 'person', title: 'Кто этот человек?',
      blocks: [{
        kind: 'texts',
        fields: [
          field('age', 'Возраст', FC_SHORT),
          field('features', 'Пол и особенности', FC_MID),
          field('family', 'Семья и близкие', FC_MID),
          field('work', 'Работа', FC_SHORT),
          field('education', 'Учёба и образование', FC_SHORT),
          field('surroundings', 'Как и с кем живёт', FC_MID),
        ],
      }],
    },
    {
      id: 'reason', chapter: 'person', help: 'reason', title: 'С чем обращение в терапию?',
      blocks: [{
        kind: 'texts',
        fields: [
          field('reasonFirst', 'Тогда, в начале', FC_LONG, {
            suggest: suggestions([s.memo, 'из «О клиенте»'], [s.currentProblems, `${FROM_CONCEPT} · «Запрос»`], [concerns, 'из отмеченных запросов']),
          }),
          field('reasonNow', 'Сейчас', FC_LONG, {
            suggest: suggestions([s.currentProblems, `${FROM_CONCEPT} · «Запрос»`], [concerns, 'из отмеченных запросов']),
          }),
        ],
      }],
    },
    {
      id: 'impression', chapter: 'person', help: 'impression', title: 'Какое впечатление на сессиях?',
      blocks: [
        {
          kind: 'columns', options: IMPRESSIONS,
          columns: [
            { label: 'поначалу', ...chapterList('person', 'impressionFirst') },
            { label: 'сейчас', ...chapterList('person', 'impressionNow') },
          ],
        },
        { kind: 'texts', fields: [field('impressionNote', 'Своими словами', FC_MID)] },
      ],
    },
    {
      id: 'diagnosis', chapter: 'person', help: 'diagnosis', title: 'Есть ли диагноз?',
      blocks: [{
        kind: 'texts',
        fields: [field('diagnosis', 'Диагноз и кем поставлен', FC_MID, {
          suggest: suggestions([concerns, 'из отмеченных запросов']),
        })],
      }],
    },
  ];
}
