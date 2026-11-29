import type { PracticeNotesBuilder } from './types';
import { buildPracticeModelRoediger } from './practiceModelRoediger';

const PDA_ORDER =
  'При PDA порядок полюсов другой [Кахья, гл. 12]. Авторы главы расширяют метафору двух ног: первой шагает автономия, привязанность идёт за ней. Пока клиент не уверен, что его автономию сохранят, близость звучит как требование. У Рёдигера полюса равны; подробнее — в заметке о PDA.';

/** Оговорка Кахьи (гл. 12, пачка 5 карты Kahya.md) к двум полюсам Рёдигера; подключается в practiceRoedigerAll.ts. */
export const buildPracticeModelRoedigerPda: PracticeNotesBuilder = (tr) =>
  buildPracticeModelRoediger(tr).map((n) =>
    n.id === 'attachment_assertiveness_poles'
      ? {
          ...n,
          more: [...(n.more ?? []), PDA_ORDER],
          sources: `${n.sources}, [Кахья, гл. 12]`,
        }
      : n,
  );
