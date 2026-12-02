// Режимы SMI-3 (#2079) несли копию раздела своей схемы; копия убрана (аудит «Справочника», K6), отметки на её
// полях переезжают на те же поля раздела схемы. Пары заморожены: связи режима живут в content/modeProposedSchemas.ts.

// prettier-ignore
const MODE_SCHEMA: Readonly<Record<string, string>> = {
  alienated_child: 'social_isolation', anxious_child: 'vulnerability', attention_demanding_child: 'approval_seeking',
  bad_child: 'punitiveness_self', daredevil: 'vulnerability', emotional_daredevil: 'emotion_inhibition_fear',
  emotional_excessiveness: 'emotional_inhibition', failed_child: 'failure', grandiose_child: 'entitlement',
  idealizer: 'mistrust', inhibited_child: 'emotional_inhibition', intimidated_child: 'subjugation',
  non_individualized_child: 'enmeshment', over_diligent_child: 'unrelenting_standards', over_humble: 'entitlement',
  over_merciful: 'punitiveness_others', panicking_child: 'emotion_inhibition_fear', parentified_child: 'self_sacrifice',
  pessimistic_child: 'negativity', punitive_lecturer: 'punitiveness_others', self_permissive: 'punitiveness_self',
  short_falling_child: 'unrelenting_standards', slacker: 'unrelenting_standards', winner: 'failure',
};

/** Поле копии в разделе режима → поле раздела схемы, откуда текст был взят. */
const FIELD: Readonly<Record<string, string>> = {
  goal: 'goal',
  relationship: 'inSession',
  experiential: 'interventions',
  voice: 'voice',
  techniques: 'techniques',
  moreTechniques: 'moreTechniques',
  betweenSessions: 'betweenSessions',
  stuck: 'stuck',
};

// Этого поля не было и в копии: у схемы Негативизм нет образа в «Что делать».
const ABSENT = new Set(['pessimistic_child/experiential']);

export const SMI3_COPY_RENAMES: Readonly<Record<string, string>> =
  Object.fromEntries(
    Object.entries(MODE_SCHEMA).flatMap(([mode, schema]) =>
      Object.entries(FIELD)
        .filter(([from]) => !ABSENT.has(`${mode}/${from}`))
        .map(([from, to]) => [
          `mode:${mode}/${from}`,
          `schema:${schema}/${to}`,
        ]),
    ),
  );
