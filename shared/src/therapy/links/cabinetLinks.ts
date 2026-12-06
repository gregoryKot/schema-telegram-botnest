// Реестр связей кабинета терапевта: у каждой сущности — где её добавляют, убирают, открывают источник
// и что с ней при удалении клиента или уходе терапевта. Сверка — cabinetLinks.test.ts; опись дыр — docs/open/cabinet-links.md.
import type { GuideArticleKind } from '../../schemaTherapy/guide/address/addressFormat';

/** Путь в коде, причина «так задумано» или код дыры из описи. */
export type LinkRule =
  { where: string } | { intended: string } | { hole: `CL${number}` };

type Links<A extends string> = Readonly<Record<A, LinkRule>> & {
  /** Связи сверх обязательных действий: дыры и решения из описи. */
  extra?: Readonly<Record<string, LinkRule>>;
};
export type ViewLinks = Links<'add' | 'remove' | 'openSource'>;
export type ModelLinks = Links<
  'add' | 'remove' | 'openSource' | 'onParentDelete'
>;

const at = (where: string): LinkRule => ({ where });
const why = (intended: string): LinkRule => ({ intended });
const hole = (code: `CL${number}`): LinkRule => ({ hole: code });
const cab = (file: string): LinkRule =>
  at(`webapp/src/components/therapist/${file}`);

const REMOVE_CLIENT = at('src/therapy/remove-client.ts');
/** Открытый объект карточки — в адресе (?session=, ?item=, ?map=, ?task=). */
const CARD_OBJECT_URL = cab('clientObjectParam.ts');
const GUIDE_IS_SOURCE = why('справочник — сам источник');
/** Имена схем, режимов, потребностей и техник из данных открывают запись справочника. */
const GUIDE_TERMS = at('webapp/src/components/therapist/guide/GuideTerm.tsx');
const CLIENT_WRITES = why(
  'пишет клиент в своём приложении: терапевт видит, но не правит',
);

/** Модели Prisma связи терапевт↔клиент (поле therapistId или assignedBy). */
export const CABINET_MODELS: Readonly<Record<string, ModelLinks>> = {
  TherapyRelation: {
    add: at('src/therapy/therapy-invite.service.ts'),
    remove: REMOVE_CLIENT,
    openSource: why(
      'связь и есть источник: карточка клиента открывается из списка',
    ),
    onParentDelete: at('src/therapy/end-therapist-relations.ts'),
  },
  UserTask: {
    add: at('src/therapy/assigned-task.ts'),
    remove: at('src/therapy/assigned-task.ts'),
    openSource: at('webapp/src/components/therapist/ClientTasksTab.tsx'),
    onParentDelete: at('src/therapy/end-therapist-relations.ts'),
    extra: {
      completeToPlan: at('src/therapy/assigned-task.ts'),
      catalogSource: at(
        'webapp/src/components/taskCreate/TaskCatalogSection.tsx',
      ),
    },
  },
  TherapistNote: {
    add: at('src/therapy/session-note-create.ts'),
    remove: at('src/therapy/note-plan-link.ts'),
    openSource: at('webapp/src/components/therapist/SessionNoteExtras.tsx'),
    onParentDelete: REMOVE_CLIENT,
    extra: {
      assignTask: at('webapp/src/components/therapist/ClientSessionsTab.tsx'),
    },
  },
  TherapyPlanItem: {
    add: at('src/therapy/therapy-plan.service.ts'),
    remove: at('src/therapy/therapy-plan.remove.ts'),
    openSource: at('webapp/src/components/therapist/plan/planSource.ts'),
    onParentDelete: REMOVE_CLIENT,
    extra: {
      sourceExists: at('src/therapy/dto/guide-address.validator.ts'),
      conceptRemoved: why(
        'пункт живёт сам: адрес ведёт в справочник, а не в концептуализацию',
      ),
      giveTask: why(
        '«Дать заданием» — только у «Между сессиями»: остальное делают на сессии',
      ),
    },
  },
  TherapyPath: {
    add: at('src/therapy/therapy-path.service.ts'),
    remove: at('src/therapy/therapy-path.service.ts'),
    openSource: cab('plan/path/PathDraftSheet.tsx'),
    onParentDelete: REMOVE_CLIENT,
  },
  GuideMark: {
    add: at('webapp/src/components/therapist/guide/marks/useGuideMarking.tsx'),
    remove: cab('guide/marks/GuideMarksBlock.tsx'),
    openSource: cab('guide/marks/GuideMarksBlock.tsx'),
    onParentDelete: REMOVE_CLIENT,
  },
  ClientConceptualization: {
    add: at('src/therapy/concept-append.ts'),
    remove: at('src/therapy/concept-remove.ts'),
    openSource: cab('concept/ConceptGuideBlock.tsx'),
    onParentDelete: REMOVE_CLIENT,
    extra: {
      therapistLeaves: why(
        'рабочие записи терапевта остаются у него, клиенту не видны',
      ),
      threeSchemaLists: why(
        'концептуализация, YSQ и «мои схемы» — три смысла; сверку показывает YsqCrossCheck',
      ),
    },
  },
  TherapistCustomMode: {
    add: at('src/therapy/mode-maps.service.ts'),
    remove: at('src/therapy/mode-maps.service.ts'),
    openSource: why('свой режим терапевта: раздела справочника у него нет'),
    onParentDelete: at('src/bot/account.delete.ts'),
  },
  ModeMap: {
    add: at('src/therapy/mode-maps.service.ts'),
    remove: at('src/therapy/mode-maps.service.ts'),
    openSource: at('webapp/src/components/modeMap/NodeGuideLink.tsx'),
    onParentDelete: REMOVE_CLIENT,
    extra: {
      nodeRemove: why(
        'карта — вид, концептуализация — источник: режим убирают в концептуализации',
      ),
    },
  },
};

/** Вкладки карточки клиента (ключи — ClientTab из webapp/src/components/therapist/clientTabRoute.ts). */
export const CABINET_TABS: Readonly<Record<string, ViewLinks>> = {
  overview: {
    add: why('сводка: своих записей не создаёт'),
    remove: why('сводка: своих записей не создаёт'),
    openSource: at('webapp/src/components/therapist/ClientOverviewTab.tsx'),
    extra: {
      search: at('webapp/src/components/commandPalette/caseworkRows.ts'),
      guideTerms: GUIDE_TERMS,
    },
  },
  concept: {
    add: at('webapp/src/components/therapist/ClientConceptTab.tsx'),
    remove: at('webapp/src/components/therapist/ClientConceptTab.tsx'),
    openSource: cab('concept/ConceptGuideBlock.tsx'),
    extra: { guideTerms: GUIDE_TERMS },
  },
  plan: {
    add: at('webapp/src/components/therapist/plan/usePlanAdd.ts'),
    remove: at('webapp/src/components/therapist/plan/usePlanItems.ts'),
    openSource: at('webapp/src/components/therapist/plan/planSource.ts'),
    extra: { deepLink: CARD_OBJECT_URL },
  },
  mode_map: {
    add: at('webapp/src/components/modeMap/ModeMapTab.tsx'),
    remove: at('webapp/src/components/modeMap/ModeMapTab.tsx'),
    openSource: at('webapp/src/components/modeMap/NodeGuideLink.tsx'),
    extra: { deepLink: CARD_OBJECT_URL },
  },
  sessions: {
    add: at('webapp/src/components/therapist/ClientSessionsTab.tsx'),
    remove: at('webapp/src/components/therapist/SessionArchive.tsx'),
    openSource: at('webapp/src/components/therapist/SessionNoteExtras.tsx'),
    extra: { deepLink: CARD_OBJECT_URL, guideTerms: GUIDE_TERMS },
  },
  tasks: {
    add: at('webapp/src/components/therapist/ClientTasksTab.tsx'),
    remove: at('webapp/src/components/therapist/ClientTasksTab.tsx'),
    openSource: at('webapp/src/components/therapist/ClientTasksTab.tsx'),
    extra: {
      deepLink: CARD_OBJECT_URL,
      guideTerms: at('webapp/src/components/therapist/TaskTitleText.tsx'),
    },
  },
  ysq: {
    add: at('webapp/src/components/therapist/concept/YsqCrossAction.tsx'),
    remove: CLIENT_WRITES,
    openSource: why('результат теста клиента — сам источник'),
    extra: { guideTerms: GUIDE_TERMS },
  },
  client_notes: {
    add: CLIENT_WRITES,
    remove: CLIENT_WRITES,
    openSource: at('webapp/src/components/therapist/NoteCard.tsx'),
    extra: {
      guideTerms: GUIDE_TERMS,
      inPlan: why('в план — с рубрик листа режима и схемы'),
    },
  },
};

const CONCEPT_KIND: ViewLinks = {
  add: at('webapp/src/components/therapist/guide/useDetailConceptAdd.ts'),
  remove: at('webapp/src/components/therapist/guide/GuideClientsBlock.tsx'),
  openSource: GUIDE_IS_SOURCE,
  extra: {
    inPlan: at('webapp/src/components/therapist/guide/GuidePlanClients.tsx'),
  },
};
/** Виды, которые из справочника идут только в план: снимают в «Плане работы», туда ведёт «В плане у» листа. */
const PLAN_KIND: ViewLinks = {
  add: at('webapp/src/components/therapist/guide/guidePlanAction.tsx'),
  remove: why(
    'пункт снимают в «Плане работы» клиента: туда ведёт «В плане у» на листе (GuidePlanClients.tsx)',
  ),
  openSource: GUIDE_IS_SOURCE,
  extra: {
    concept: why(
      'концептуализация держит только схемы, режимы, запросы и потребности',
    ),
  },
};

/** Виды записей справочника: «добавить» — в концептуализацию или план клиента. */
export const GUIDE_KIND_LINKS: Readonly<Record<GuideArticleKind, ViewLinks>> = {
  mode: CONCEPT_KIND,
  schema: CONCEPT_KIND,
  concern: CONCEPT_KIND,
  need: {
    ...PLAN_KIND,
    extra: {
      concept: why(
        'потребность в концептуализации ставят на колесе холста (WheelProvider), не с листа',
      ),
    },
  },
  technique: {
    ...PLAN_KIND,
    add: at('webapp/src/components/therapist/guide/guidePlan.ts'),
    extra: {
      ...PLAN_KIND.extra,
      giveTask: why(
        'задания из справочника — раздел «Между сессиями» режима и схемы',
      ),
    },
  },
  phase: PLAN_KIND,
  note: PLAN_KIND,
};

/** Все правила реестра с подписью «Сущность.действие» — для сверки. */
export function cabinetLinkRules(): [string, LinkRule][] {
  const groups = {
    ...CABINET_MODELS,
    ...prefixed('tab:', CABINET_TABS),
    ...prefixed('guide:', GUIDE_KIND_LINKS),
  };
  return Object.entries(groups).flatMap(([name, { extra, ...base }]) =>
    Object.entries({ ...base, ...extra }).map(
      ([action, rule]): [string, LinkRule] => [`${name}.${action}`, rule],
    ),
  );
}

function prefixed<T>(
  p: string,
  rec: Readonly<Record<string, T>>,
): Record<string, T> {
  return Object.fromEntries(Object.entries(rec).map(([k, v]) => [p + k, v]));
}
