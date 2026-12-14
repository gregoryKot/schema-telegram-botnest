import { NEURODIVERGENCE_SECTIONS as sec } from './neurodivergenceSections';
import { NEURODIVERGENCE_MODES as md } from './neurodivergenceModes';
import { NEURODIVERGENCE_SESSIONS as ss } from './neurodivergenceSessions';
import { NEURODIVERGENCE_TRAUMA as tm } from './neurodivergenceTrauma';
import type { ConcernGuideBuilder } from './types';

/** Нейроотличные клиенты (аутизм, СДВГ, дислексия, диспраксия) по карте docs/guide-sources/Kahya.md: ядро — пачка 1, режимы — 2, сессия — 3. */
export const buildNeurodivergenceGuide: ConcernGuideBuilder = (tr) => ({
  id: 'neurodivergence',
  name: 'Нейроотличные клиенты: аутизм, СДВГ',
  goal: 'Лечить сопутствующий дистресс и раны среды, а не сам нейротип',
  essence: [
    'Речь о клиентах с нейроразвитийными различиями — аутизмом, СДВГ, дислексией, диспраксией — и сопутствующими трудностями: тревогой, депрессией, травмой, выгоранием.\n\nМишень терапии — не нейроотличность, а дистресс, который чаще всего вырос из разрыва между потребностями ребёнка и средой, где он рос [Кахья, гл. 1].\n\nВрождённые особенности и среда взаимодействуют на всём пути развития, поэтому одна рамка не объясняет всё [Кахья, разд. 1].',
    ss.essence,
    md.essence,
  ].join('\n\n'),
  origins: [
    'Сенсорная нужда, которую взрослые не замечают и стыдят, — типичная дорога к схемам.\n\nЕсли ребёнка с отвращением к еде заставляют есть, ругают за «капризы» и колючую форму, он узнаёт: «мои ощущения не в счёт, чувства нельзя» — отсюда Покорность и Эмоциональная скованность; упрёки «вечно ты всё усложняешь» добавляют Дефективность, а нехватка поддержки — Эмоциональную депривацию [Кахья, гл. 1].',
    ss.origins,
    md.origins,
    tm.origins,
  ].join('\n\n'),
  modeIds: [
    'vulnerable_child',
    'detached_protector',
    'compliant_surrenderer',
    'helpless_surrenderer',
    'overcontroller',
    'angry_child',
    'punitive_critic',
    'demanding_critic',
    'healthy_adult',
    'undisciplined_child',
    'impulsive_child',
  ],
  schemaIds: [
    'subjugation',
    'emotional_inhibition',
    'defectiveness',
    'emotional_deprivation',
    'failure',
    'mistrust',
    'negativity',
    'social_isolation',
    'abandonment',
    'insufficient_self_control',
    'unrelenting_standards',
  ],
  modeModel: [
    'Тот же ребёнок, которого кормят насильно, учится уходить от ужаса и отвращения в диссоциацию — так складывается Отстранённый Защитник, — и не сопротивляться, сдаваться — Послушный Капитулянт [Кахья, гл. 1].\n\nДальние стрессоры (травля, дискриминация, школа) питают схемы, ближние — усвоенное неприятие себя — звучат голосом Карающего или Требовательного Критика [Кахья, гл. 4].',
    ...md.modeModel,
    ...ss.modeModel,
  ].join('\n\n'),
  techniques: [
    'limited_reparenting',
    'empathic_confrontation',
    'imagery_rescripting',
    'chairwork',
    'inner_home_resourcing',
  ],
  ...sec,
  comorbidity: [...(sec.comorbidity ?? []), ...tm.comorbidity],
  differential: [
    ...(sec.differential ?? []),
    ...md.differential,
    ...ss.differential,
  ],
  inSession: [sec.inSession, md.inSession, ss.inSession].join('\n\n'),
  course: [...(sec.course ?? []), ...ss.course],
  crisis: [...ss.crisis, ...tm.crisis],
  relationship: [
    ...(sec.relationship ?? []),
    ...md.relationship,
    ...ss.relationship,
  ],
  psychoeducation: [
    ...(sec.psychoeducation ?? []),
    ...ss.psychoeducation,
    ...tm.psychoeducation,
  ],
  formats: ss.formats,
  stuck: [sec.stuck, md.stuck].join('\n\n'),
  voice: [
    tr(
      'Твоему телу тогда правда было невыносимо. Давай вместе разберёмся, что ему было нужно и что нужно сейчас.',
      'Вашему телу тогда правда было невыносимо. Давайте вместе разберёмся, что ему было нужно и что нужно сейчас.',
    ),
  ],
  sources: '[Кахья, разд. 1, разд. 2, гл. 1, 2, 3, 4, 5, 11, 13]',
});
