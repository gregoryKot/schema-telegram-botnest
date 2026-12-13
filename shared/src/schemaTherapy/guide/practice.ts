import type { PracticeNotesBuilder } from './types';
import { buildPracticeAssessmentHandbook as buildPracticeAssessment } from './practiceHandbookWrap';
import { buildPracticeConceptualization } from './practiceConceptualization';
import { buildPracticeCourse } from './practiceCourse';
import { buildPracticeChangeWithLuz as buildPracticeChange } from './practiceLuzHomework';
import { buildPracticeEmdr } from './practiceEmdr';
import { buildPracticeChildren } from './practiceChildren';
import { buildPracticeEndingWithLuz as buildPracticeEndingAll } from './practiceLuzHomework';
import { buildPracticeOnline } from './practiceOnline';
import { buildPracticeSituations } from './practiceSituations';
import { buildPracticeTherapist } from './practiceTherapist';
import { buildPracticeStuckWithPolarities as buildPracticeStuck } from './practiceStuckKelloggPolarities';
import { buildPracticeYoungSessionWithLuz as buildPracticeYoungSession } from './luzSourcesWrap';
import { buildPracticeYoungStart } from './practiceYoungStart';
import { buildPracticeTherapistHeath } from './practiceModeReset';
import { buildPracticeRoedigerAll } from './practiceRoedigerAll';
import { buildPracticeModeStates } from './practiceModeStates';
import { buildPracticeMethodFarrellShaw } from './practiceCriticApproaches';
import { buildPracticeMindfulness } from './practiceMindfulness';
import { buildPracticeMbstWithAdhd as buildPracticeMbst } from './practiceNeuroAdhd';
import { buildPracticeMbstGroup } from './practiceMbstGroup';
import { buildPracticeCouplesWithEmotionalLearning as buildPracticeCouples } from './practiceEmotionalLearning';
import { buildPracticeInfantModes } from './practiceInfantModes';
import { buildPracticeKahyaReissSimpson as buildPracticeKahya } from './practiceKahyaReissSimpson';
import { buildPracticeChairworkKellogg } from './practiceChairworkKellogg';
import { buildPracticeCulturalChairsKellogg } from './practiceCulturalChairsKellogg';
import { buildPracticeAssertivenessKellogg } from './practiceAssertivenessKellogg';
import { buildPracticeChairworkKelloggTrauma } from './practiceChairworkKelloggTrauma';
import { buildPracticeSelfPartsKellogg } from './practiceSelfPartsKellogg';

/** «Для терапевта»: рамка метода, тупики, «болтовня», ошибки в методе; схемы терапевта и выгорание — practiceTherapist.ts, трудные ситуации и группа — practiceSituations.ts; порядок разделов — здесь.
 *  Форма листа: суть, 3–5 пунктов, «Как это звучит» и «Подробнее» — как у режимов и схем. */
export const buildPracticeNotes: PracticeNotesBuilder = (tr) => [
  {
    id: 'frame_additions',
    group: 'method',
    title: 'Что другие книги добавляют к методу',
    summary:
      'Другие книги не меняют основу метода, а достраивают её. Они дают мерку родительской заботы, работу с телом, осторожность в диагностике, карту режимов на стульях и взгляд на Уязвимого Ребёнка как на базовый режим.',
    points: [
      'Сверять заботу с семью паттернами. Локвуд и Сэмсон описали, из чего складывается хорошая родительская забота, и по этой мерке удобно решать, какая техника нужна клиенту сейчас [Хис, гл. 4].',
      'Смотреть на тело. Схема живёт ещё и как телесная привычка: поза, дыхание, напряжение.\nПо телу узнают режим, а в телесных экспериментах складываются новые привычки [Хис, гл. 3].',
      'Не спешить с выводами. В диагностике через чувства и образы контакт с клиентом важнее сбора фактов, а функцию режима не приписывают заранее, по умолчанию [Хис, гл. 2].',
      'Разложить режимы на стульях. Копинговый режим ставят на «главную сцену», Критика и детский режим — в «закулисье».\nКлиент видит, что за привычными мыслями стоит что-то ещё, и при этом его не захлёстывает [Рёдигер, гл. 6].',
      'Держать в уме Уязвимого Ребёнка. В нём живёт большинство схем, поэтому в работе со схемами его считают базовым режимом [Рафаэли, гл. 9].',
    ],
    more: [
      'Семь паттернов Локвуд и Сэмсон [Хис, гл. 4, Локвуд и Сэмсон]: эмоциональная забота и безусловная любовь; лёгкость общения и эмоциональная открытость; поддержка автономии; предоставление автономии; надёжность; внутренняя ценность; уверенность и компетентность.\nПервый паттерн — самый широкий: в него входят привязанность, тепло, доступность в рамках, терпимость к ошибкам, границы и наставничество.\nПаттерны выведены из воспоминаний взрослых о родителях, а не из практики терапевтов. Как применять их — в заметке «Семь паттернов заботы на сессии».',
      'Тело — в окне толерантности [Хис, гл. 3, Бридис и Стартап]. С телом работают безопасно, пока клиент остаётся в окне толерантности, то есть волнение ему по силам.',
      'Смешанные режимы [Хис, гл. 2, Бокинг и Лавендер]. Их ищут отдельно: самокритика, например, может работать как копинг, который держит самооценку.',
      'Два исключения [Рафаэли, гл. 9]. Привилегированность и Недостаточность самоконтроля теснее связаны с Импульсивным Ребёнком, чем с Уязвимым.',
      'Карта режимов на стульях подробно — в технике «Работа со стульями».',
    ],
    sources: '[Хис, гл. 2–4], [Рёдигер, гл. 6], [Рафаэли, гл. 9]',
  },
  ...buildPracticeStuck(tr),
  ...buildPracticeTherapist(tr),
  ...buildPracticeTherapistHeath(tr),
  ...buildPracticeSituations(tr),
  ...buildPracticeOnline(tr),
  ...buildPracticeAssessment(tr),
  ...buildPracticeConceptualization(tr),
  ...buildPracticeCourse(tr),
  ...buildPracticeChange(tr),
  ...buildPracticeEndingAll(tr),
  ...buildPracticeEmdr(tr),
  ...buildPracticeChildren(tr),
  ...buildPracticeYoungStart(tr),
  ...buildPracticeYoungSession(tr),
  ...buildPracticeRoedigerAll(tr),
  ...buildPracticeModeStates(tr),
  ...buildPracticeMethodFarrellShaw(tr),
  ...buildPracticeMindfulness(tr),
  ...buildPracticeMbst(tr),
  ...buildPracticeMbstGroup(tr),
  ...buildPracticeCouples(tr),
  ...buildPracticeInfantModes(tr),
  ...buildPracticeKahya(tr),
  ...buildPracticeChairworkKellogg(tr),
  ...buildPracticeAssertivenessKellogg(tr),
  ...buildPracticeCulturalChairsKellogg(tr),
  ...buildPracticeChairworkKelloggTrauma(tr),
  ...buildPracticeSelfPartsKellogg(tr),
];
