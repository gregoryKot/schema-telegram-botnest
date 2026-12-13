import type { PracticeNotesBuilder } from './types';
import { buildAssessArntz } from './practiceAssessArntz';
import { storySignalMore } from './practiceAssessMore';
import { buildDiagnosticsHeathWithLuz as buildPracticeDiagnosticsHeath } from './practiceLuzQuestionnaires';
import { strengthsHeathDosbor } from './heathDosborMore';
/** Оценка по Арнтц и Хис (гл. 1, 4) в одном списке: practiceAssessment.ts не растёт. */
export const buildAssessAll: PracticeNotesBuilder = (tr) => [
  ...buildAssessArntz(tr),
  ...buildPracticeDiagnosticsHeath(tr),
];

/** «Подробнее» к story_as_mode_signal с дополнениями Хис (гл. 1). */
export const storySignalMoreAll: string[] = [
  ...storySignalMore,
  'Что слушать в рассказе [Хис, гл. 1]. На Уязвимого Ребёнка указывают чувства в словах, лице и теле: страх, одиночество, опущенный взгляд, качание ногой. На Критика — явная и скрытая самокритика, требования к себе. На копинговые режимы (самовозвеличивание, подчинение, отстранённость) — собственные ощущения терапевта от контакта. На Здорового Взрослого — сильные стороны и интерес к переменам.',
  'Как клиент отвечает на вопрос «что с вами сейчас происходит» [Хис, гл. 1]. Слёзы без чувства указывают на Отстранённого Защитника и Эмоциональную депривацию. Извинения, улыбка и «я в порядке» говорят о страхе, что чувства испугают терапевта: Послушный Капитулянт при Самопожертвовании, Эмоциональной депривации или Покорности. Рыдания о том, что никто раньше этого не говорил, — Уязвимый Ребёнок.',
  'Не торопить [Хис, гл. 1]. Если момент неподходящий, сначала дать выговориться и подстроиться под настроение; потом назвать увиденное в теле и спросить о чувстве. Вмешательство не вовремя подрывает доверие.',
].concat(strengthsHeathDosbor);
