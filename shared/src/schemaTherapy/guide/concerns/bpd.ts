import { BPD_COMORBIDITY } from './bpdComorbidity';
import { buildBpdTail } from './bpdEducation';
import { BPD_ALL_SECTIONS } from './bpdRelationship';
import type { ConcernGuideBuilder } from './types';
import { bpdDifferentialTail } from './bpdYoung';
import { BPD_ORIGINS, bpdCritY, bpdDiffY } from './bpdYoung2';

/** Пограничное расстройство личности: суть, критерии, истоки, спутники, дифференциальная; остальные разделы — bpdSections.ts, bpdEducation.ts. */
export const buildBpdGuide: ConcernGuideBuilder = (tr) => ({
  id: 'bpd',
  name: 'Пограничное расстройство личности',
  goal: 'Не только успокоить жизнь, но изменить личность: ослабить схемы и режимы, вырастить Здорового Взрослого',
  essence:
    'Нестабильность почти во всём: настроение быстро меняется, отношения бросает из крайности в крайность, образ себя размыт, поступки импульсивны, часто случаются вспышки гнева и кризисы.\nМногие клиенты умны и талантливы, но способности не раскрываются: учёба обрывается, работа не держится или намного ниже их уровня. \nРиск самоповреждения и суицида высок, около 10% погибают от попытки [Paris, 1993]. Близким и помогающим трудно: бывает, что они сдаются, а терапевты без рабочего метода выгорают [Арнтц ПРЛ, гл. 1].',
  criteria: [
    'Диагноз ставят по DSM-5: нужно не меньше пяти из девяти признаков, которые держатся с ранней взрослости и видны в разных обстоятельствах. Общее у всех признаков — нестабильность в отношениях, образе себя, чувствах и поступках [Арнтц ПРЛ, гл. 1].',
    'Отношения: отчаянные попытки не допустить, чтобы бросили, даже когда угроза только кажется; близкого то превозносят, то обесценивают.',
    'Образ себя: представление о том, кто я и чего хочу, резко меняется; внутри — хроническая пустота.',
    'Чувства: настроение отзывается на любую мелочь и за несколько часов проходит через тоску, раздражение, тревогу; гнев сильный, несоразмерный поводу и плохо управляемый.',
    'Поступки: рискованная импульсивность хотя бы в двух сферах — деньги, секс, вещества, вождение, еда; повторяющиеся суицидальные угрозы, жесты, попытки или самоповреждение.',
    ...bpdCritY,
  ],
  origins: BPD_ORIGINS,
  comorbidity: BPD_COMORBIDITY,
  differential: [
    'Выраженные биполярное расстройство, психотическое расстройство и СДВГ становятся основным диагнозом, а ПРЛ — сопутствующим: сначала помогают с ними. Короткий психотический эпизод в ответ на стресс при ПРЛ бывает и диагноз не меняет [Арнтц ПРЛ, гл. 2].',
    ...bpdDifferentialTail,
    ...bpdDiffY,
  ],
  // Режимы и схемы — те, что названы в «Режимной модели» (bpdSections.ts).
  modeIds: [
    'detached_protector',
    'abandoned_child',
    'angry_child',
    'impulsive_child',
    'undisciplined_child',
    'punitive_critic',
    'healthy_adult',
    'happy_child',
    'vulnerable_child',
    'angry_protector',
  ],
  schemaIds: ['abandonment', 'mistrust', 'defectiveness', 'dependence'],
  ...BPD_ALL_SECTIONS,
  ...buildBpdTail(tr),
  sources:
    '[Арнтц ПРЛ, гл. 1–12, прил. А], [Арнтц, 9.5.1], [Хис, гл. 20], [Янг, гл. 1, 9], [Симеоне-ДиФранческо, гл. 2], [Рафаэли, гл. 25], Giesen-Bloo J., van Dyck R., Spinhoven P., van Tilburg W., Dirksen C., van Asselt T., Kremer I., Nadort M., Arntz A. Outpatient psychotherapy for borderline personality disorder: randomized trial of schema-focused therapy vs transference-focused psychotherapy. Archives of General Psychiatry, 2006, 63, 649–658. Nadort M., Arntz A., Smit J. H., Giesen-Bloo J., Eikelenboom M., Spinhoven P., van Asselt T., Wensing M., van Dyck R. Implementation of outpatient schema therapy for borderline personality disorder with versus without crisis support by the therapist outside office hours: a randomized trial. Behaviour Research and Therapy, 2009, 47, 961–973. Videler A., van Alphen S., van Royen R. и др. Schema therapy for personality disorders in older adults: a multiple-baseline study. Aging & Mental Health, 2017, 22(6), 738–747',
});
