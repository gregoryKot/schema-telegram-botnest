import type { PracticeNotesBuilder } from './types';
import * as care from './practiceTherapistCare';
import { buildPracticeTherapistCulture } from './practiceTherapistCultureNeuro';
import { buildPracticeTherapistSchemas } from './practiceTherapistSchemas';
import { buildPracticeTherapistArntz } from './practiceTherapistArntz';
import { buildPracticeSelfPractice } from './practiceSelfPractice';
import { buildPracticeTherapistSelf } from './practiceTherapistSelf';
import * as wb from './practiceTherapistWellbeingCouples';

/** «Для терапевта»: схемы терапевта, выгорание, самопрактика, заметки Арнтц и Якоб. Собирает practice.ts, порядок на листе прежний. */
export const buildPracticeTherapist: PracticeNotesBuilder = (tr) => [
  ...buildPracticeTherapistSchemas(tr),
  ...buildPracticeTherapistArntz(tr),
  {
    id: 'therapist_wellbeing',
    group: 'therapist',
    title: 'Выгорание и забота терапевта о себе',
    summary:
      'Терапевт выгорает и от лишней вовлечённости, и от отстранения. Беречь силы помогают сострадание вместо слитой эмпатии, супервизия, своя терапия и забота о своих потребностях.',
    points: [
      'Знать свои риски. Сильнее всего выгорание предсказывают Эмоциональная депривация, Покинутость, Эмоциональная скованность, Недоверие / Ожидание жестокого обращения и режим Отстранённого Защитника. Защитник и причина выгорания, и его следствие: круг замыкается, эмпатии становится меньше [Кембридж, гл. 18].',
      'Не «убить добротой». Если давать только понимание, безопасность и заботу, автономия клиента не растёт, а мелкие фрустрации он так и не учится выдерживать. Самопожертвование терапевта это усиливает: границ нет [Кембридж, гл. 18].',
      'Сострадать, а не сливаться. Слитая эмпатия размывает границу между собой и клиентом и истощает. Сострадание Здорового Взрослого — чувствовать вместе, оставаясь собой, и поворачивать к действию. Оно восстанавливает [Кембридж, гл. 18].',
      'Заботиться о себе с четырёх сторон. Профессиональная подпитка: учёба, сообщество коллег. Своя терапия и самопрактика по рабочей тетради (SP/SR). Супервизия с вниманием к своим схемам. Свои базовые потребности: друзья и коллеги, осознанность и самосострадание, движение, природа [Кембридж, рис. 18.1].',
      'Беречь себя в онлайн-работе. Делать перерывы и каждый день бывать на природе. Перед включением компьютера встать, подышать, почувствовать стопы на полу, размять суставы. В кадре двигаться, как вживую: вставать, пересаживаться, обращаясь к Критику или к Уязвимому Ребёнку [Кембридж, бокс 20.1].',
    ],
    voice: wb.wellbeingVoice(tr),
    more: wb.wellbeingMoreAll,
    sources:
      '[Кембридж, гл. 18, рис. 18.1, бокс 20.1], [Хис, гл. 15, 16], [Арнтц ПРЛ, гл. 12], [Фаррелл-Шоу, гл. 3], [Симеоне-ДиФранческо, прил. А], [Рёдигер, гл. 15], [ван Фресвайк, гл. 3, 6], [Хендбук, гл. I.3], [Симпсон, гл. 14]',
  },
  ...care.buildPracticeTherapistCare(tr),
  ...buildPracticeSelfPractice(tr),
  ...buildPracticeTherapistSelf(tr),
  ...buildPracticeTherapistCulture(tr),
];
