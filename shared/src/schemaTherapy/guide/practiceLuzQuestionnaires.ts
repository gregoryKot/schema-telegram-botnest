import type { PracticeNotesBuilder } from './types';
import { luzMark } from './luzMerge';
import { buildPracticeDiagnosticsHeath } from './practiceDiagnosticsHeath';

const questionnairesFamilyLuz = [
  'Опросники для родителей [Луз, гл. 16]. YSQ-S3 на 90 пунктов тяжеловат для терапии, ориентированной на ребёнка, но полезен родителям, если предстоит обширная работа с ними; к нему добавляют опросники режимов и копинга.',
  'Для детей 8–14 лет [Луз, гл. 16]. Вместо YSQ берут иллюстрированный опросник схем для детей (DISC, 36 пунктов): картинки легче длинных формулировок.',
];

/** questionnaires с дополнением Луз (гл. 16): practiceDiagnosticsHeath.ts в бейслайне размера и не растёт. */
export const buildDiagnosticsHeathWithLuz: PracticeNotesBuilder = (tr) =>
  buildPracticeDiagnosticsHeath(tr).map((n) =>
    n.id === 'questionnaires'
      ? {
          ...n,
          more: [...(n.more ?? []), ...questionnairesFamilyLuz],
          sources: luzMark(n.sources, questionnairesFamilyLuz),
        }
      : n,
  );
