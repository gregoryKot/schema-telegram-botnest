import { OCD_SECTIONS } from './ocdSections';
import { ocdComorbidity, ocdDifferential } from './ocdMore';
import type { ConcernGuideBuilder } from './types';

/** ОКР: Кембридж гл. 13 (боксы 13.1–13.3, табл. 13.2) плюс Янг, Хис, Арнтц; работа — ocdSections.ts. */
export const buildOcdGuide: ConcernGuideBuilder = (tr) => ({
  id: 'ocd',
  name: 'ОКР',
  goal: 'Отличать голос страха от голоса Здорового Взрослого и дойти до чувств, которые прячутся за ритуалами',
  essence:
    'ОКР держится на двух переоценках: насколько велика опасность и насколько клиент за неё отвечает. Ядро — вина и ответственность [Кембридж, гл. 13]. Гиперответственность звучит так: «без ритуала подруга заразится, и это будет моя вина» [Кембридж, гл. 13, бокс 13.1].',
  comorbidity: ocdComorbidity,
  differential: ocdDifferential,
  modeIds: [
    'vulnerable_child',
    'guilt_critic',
    'punitive_critic',
    'compulsive_oc',
    'worrying_oc',
    'avoidant_protector',
    'healthy_adult',
    'overcontroller',
    // Неофициальные режимы (вне ALL_MODES): сводка Эдвардса (2022) относит их к этому расстройству.
    'reassurance_seeker',
    'covert_compulsive_oc',
  ],
  modeModel:
    'Уязвимый Ребёнок боится опасности, вины и ответственности. Критик раздувает ответственность. Компульсивный Гиперконтролёр переоценивает риск и выполняет ритуалы. Избегающий Защитник обходит триггеры и подавляет мысли [Кембридж, гл. 13, бокс 13.2]. Ритуал держит риск под контролем и прикрывает Уязвимого Ребёнка от Критика [Кембридж, гл. 13].',
  schemaIds: [
    'vulnerability',
    'defectiveness',
    'emotional_deprivation',
    'abandonment',
    'dependence',
  ],
  ...OCD_SECTIONS,
  voice: [
    tr(
      'Сейчас говорит голос, который всегда кричит об опасности. Давай пересадим его на другой стул и спросим, чего он боится.',
      'Сейчас говорит голос, который всегда кричит об опасности. Давайте пересадим его на другой стул и спросим, чего он боится.',
    ),
  ],
  sources:
    '[Кембридж, гл. 2, 13, 18, 20], [Янг, гл. 1, 5, 7, 8], [Хис, гл. 5, 6], [Арнтц, 2.3.9, 5.4.4]',
});
