// Известные дыры базы знаний (.claude/rules/knowledge-base.md, раздел 4): только убывают.
// Закрыл дыру связью — удали строку здесь; новая строка todo — только с записью в docs/BACKLOG.md.

export interface KbGap {
  /** theory — так устроена теория; todo — контент ещё не связан. */
  kind: 'theory' | 'todo';
  why: string;
}

const HEALTHY = 'здоровый режим — цель работы, а не следствие схемы';

/** Режимы, которых нет ни в одном SchemaGuide.modeIds. */
export const MODES_WITHOUT_SCHEMA: Readonly<Record<string, KbGap>> = {
  healthy_adult: { kind: 'theory', why: HEALTHY },
  happy_child: { kind: 'theory', why: HEALTHY },
  good_parent: { kind: 'theory', why: HEALTHY },
  predator: {
    kind: 'theory',
    why: 'режим из модели для правонарушителей (Bernstein, Arntz & de Vos 2007), литература не выводит его из конкретной схемы',
  },
};

const PHASE =
  'её зовёт только фаза терапии, а фазы разделом не считаются (решение дирижёра)';

/** Техники, которых нет ни в одном поле techniques раздела. */
export const TECHNIQUES_WITHOUT_SECTION: Readonly<Record<string, KbGap>> = {
  online_chairwork: {
    kind: 'theory',
    why: 'формат видеосессии для любой работы со стульями: не зависит от режима или схемы',
  },
  mode_dialogue_imagery: {
    kind: 'theory',
    why: 'тот же диалог режимов, что на стульях, с закрытыми глазами: вариант формы для любого режима',
  },
  life_line: {
    kind: 'theory',
    why: 'сбор истории в начале терапии у любого клиента; ' + PHASE,
  },
  validation_levels: {
    kind: 'theory',
    why: 'позиция терапевта на любой сессии, как и ограниченное родительство: конкретного режима у неё нет',
  },
  chain_analysis: {
    kind: 'todo',
    why: 'нужно упоминание разбора поступка по звеньям в статье о ПРЛ или разделе режима (Линехан, 1993, гл. 9)',
  },
  stop_rewind_explore: {
    kind: 'todo',
    why: 'нужно упоминание ментализации в статье о ПРЛ или разделе Агрессора (Бейтман и Фонаги, 2016, гл. 6)',
  },
  two_axis_check: {
    kind: 'theory',
    why: 'приём против черно-белого мышления у любого клиента [Арнтц ПРЛ, гл. 6]: конкретного режима или схемы книга не называет',
  },
  need_cycle: {
    kind: 'theory',
    why: 'разбор любой расстроившей ситуации от чувства к потребности [Арнтц ПРЛ, гл. 6]: не зависит от режима или схемы',
  },
  progress_by_mode: {
    kind: 'theory',
    why:
      'плановый обзор курса у любого клиента [Фаррелл-Шоу, модуль 13]; ' +
      PHASE,
  },
  guess_the_mode: {
    kind: 'theory',
    why:
      'знакомство с моделью режимов на первой фазе у любого клиента [Арнтц ПРЛ, гл. 3]; ' +
      PHASE,
  },
};

const THERAPIST = 'текст говорит о схеме самого терапевта, а не клиента';
const WORD =
  'слово стоит в бытовом значении (чувство), а не как название схемы';
const SUBTYPE =
  'речь о подтипе Гиперконтролёра, который уже стоит в modeIds; поиск по основам не узнал форму слова';

/**
 * Название в тексте записи без связи в поле: `вид:id→id`. Виды: schema и concern, phase — режим в
 * modeIds; mode — схема, чей modeIds не содержит режим; technique:<вид>:<id> — техника в полях техник.
 * Здоровые режимы (theory в MODES_WITHOUT_SCHEMA) не ищутся: цель работы называют везде.
 */
export const TEXT_MENTIONS_WITHOUT_LINK: Readonly<Record<string, KbGap>> = {
  'schema:entitlement→vulnerable_child': {
    kind: 'theory',
    why: 'текст объясняет, что при «чистой» схеме режима нет, а при вторичной он принадлежит исходной схеме',
  },
  'mode:vulnerable_child→entitlement': {
    kind: 'theory',
    why: 'текст называет схему исключением: у Привилегированности своего Уязвимого Ребёнка нет',
  },
  'concern:narcissism→impulsive_child': {
    kind: 'theory',
    why: 'противопоставление: стратегическую ложь Манипулятора отличают от спонтанной лжи Импульсивного Ребёнка',
  },
  'concern:depression→overcontroller': { kind: 'theory', why: SUBTYPE },
  'concern:anxiety→overcontroller': { kind: 'theory', why: SUBTYPE },
  'mode:lonely_child→mistrust': {
    kind: 'theory',
    why: 'различение: Недоверие проверяют отдельно, чтобы не спутать его с одиночеством',
  },
  'mode:undisciplined_child→unrelenting_standards': {
    kind: 'theory',
    why: 'текст о слове «недисциплинированный»: оно может отражать Жёсткие стандарты терапевта',
  },
  'mode:compliant_surrenderer→social_isolation': {
    kind: 'theory',
    why: 'схема названа в пункте про Избегающего Защитника, а не про Капитулянта',
  },
  'mode:helpless_surrenderer→vulnerability': { kind: 'theory', why: WORD },
  'mode:helpless_surrenderer→self_sacrifice': {
    kind: 'theory',
    why: THERAPIST,
  },
  'mode:detached_protector→failure': { kind: 'theory', why: THERAPIST },
  'mode:angry_protector→subjugation': { kind: 'theory', why: THERAPIST },
  'mode:self_aggrandiser→vulnerability': { kind: 'theory', why: WORD },
  'mode:self_aggrandiser→subjugation': { kind: 'theory', why: THERAPIST },
  'mode:self_aggrandiser→self_sacrifice': { kind: 'theory', why: THERAPIST },
  'technique:concern:neurodivergence→healthy_adult_imagery': {
    kind: 'theory',
    why: '«нейронормативный образ Здорового Взрослого» — представление о норме, а не техника в воображении',
  },
};

/** Неофициальные режимы (#2079), которых не называет ни одна схема и ни один запрос. */
const PROPOSED_HEALTHY: KbGap = { kind: 'theory', why: HEALTHY };
const PROPOSED_CRITIC: KbGap = {
  kind: 'theory',
  why: 'Критик в табл. 1 Эдвардса (2022) описан через поведение взрослого рядом с ребёнком; со схемой статья его не связывает',
};
const PROPOSED_RUMINATION: KbGap = {
  kind: 'theory',
  why: 'руминация — процесс мышления; этот вариант Эдвардс (2022) не выводит из конкретной схемы',
};
const PROPOSED_COPING: KbGap = {
  kind: 'theory',
  why: 'копинг у Эдвардса (2022) описан без схемы, которую он обслуживает: связь без источника была бы догадкой',
};

export const PROPOSED_MODES_WITHOUT_LINKS: Readonly<Record<string, KbGap>> = {
  desperate_child: {
    kind: 'theory',
    why: 'у Эдвардса (2022) режим смешивает в себе другие уязвимые режимы, своей схемы у него нет',
  },
  authentic_child: PROPOSED_HEALTHY,
  contented_child: PROPOSED_HEALTHY,
  playful_child: PROPOSED_HEALTHY,
  creative_child: PROPOSED_HEALTHY,
  self_pity_victim: PROPOSED_COPING,
  self_sacrificer: PROPOSED_COPING,
  passive_resistor: PROPOSED_COPING,
  rolling_stone: PROPOSED_COPING,
  spaced_out_protector: PROPOSED_COPING,
  deceptive_protector: PROPOSED_COPING,
  complaining_protector: PROPOSED_COPING,
  social_overcompensator: PROPOSED_COPING,
  comic_protector: PROPOSED_COPING,
  hypervigilant_clinger: PROPOSED_COPING,
  care_seeking: PROPOSED_COPING,
  detached_self_stimulator: PROPOSED_COPING,
  rebel: PROPOSED_COPING,
  over_analyzer: PROPOSED_RUMINATION,
  counterfactual_ruminator: PROPOSED_RUMINATION,
  post_mortem_ruminator: PROPOSED_RUMINATION,
  angry_ruminator: PROPOSED_RUMINATION,
  overcompensatory_daydreamer: PROPOSED_RUMINATION,
  neglectful_critic: PROPOSED_CRITIC,
  indulgent_critic: PROPOSED_CRITIC,
  naive_critic: PROPOSED_CRITIC,
  overanxious_critic: PROPOSED_CRITIC,
  overprotective_critic: PROPOSED_CRITIC,
  invalidating_critic: PROPOSED_CRITIC,
  rejecting_critic: PROPOSED_CRITIC,
  abandoning_critic: PROPOSED_CRITIC,
  blaming_critic: PROPOSED_CRITIC,
  shaming_critic: PROPOSED_CRITIC,
  controlling_critic: PROPOSED_CRITIC,
  abusive_critic: PROPOSED_CRITIC,
  chaotic_critic: PROPOSED_CRITIC,
};
