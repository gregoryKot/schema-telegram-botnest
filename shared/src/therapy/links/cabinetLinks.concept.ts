// Часть реестра связей кабинета (cabinetLinks.ts): обе концептуализации случая.
import type { ModelLinks } from './cabinetLinkTypes';

const REMOVE_CLIENT = { where: 'src/therapy/remove-client.ts' };
const THERAPIST_LEAVES = {
  intended: 'рабочие записи терапевта остаются у него, клиенту не видны',
};
const FULL_SERVICE = { where: 'src/therapy/full-concept.service.ts' };

export const CONCEPT_MODELS: Readonly<Record<string, ModelLinks>> = {
  ClientConceptualization: {
    add: { where: 'src/therapy/concept-append.ts' },
    remove: { where: 'src/therapy/concept-remove.ts' },
    openSource: {
      where: 'webapp/src/components/therapist/concept/ConceptGuideBlock.tsx',
    },
    onParentDelete: REMOVE_CLIENT,
    extra: {
      therapistLeaves: THERAPIST_LEAVES,
      threeSchemaLists: {
        intended:
          'концептуализация, YSQ и «мои схемы» — три смысла; сверку показывает YsqCrossCheck',
      },
    },
  },
  FullConcept: {
    add: FULL_SERVICE,
    // PUT заменяет главу целиком: убранное из главы уходит из базы.
    remove: FULL_SERVICE,
    openSource: {
      where: 'webapp/src/components/therapist/fullConcept/FcQuestionView.tsx',
    },
    onParentDelete: REMOVE_CLIENT,
    extra: { therapistLeaves: THERAPIST_LEAVES },
  },
};
