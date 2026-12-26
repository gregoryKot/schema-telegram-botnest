// Вынесено из encryption-policy.ts (правило №10): обе концептуализации случая.
import { Policy, plain, enc } from './encryption-policy';

const TH = 'src/therapy';

export const CONCEPT_FIELD_POLICY: Record<string, Record<string, Policy>> = {
  ClientConceptualization: {
    schemaIds: enc(`${TH}/concept-store.ts`),
    modeIds: enc(`${TH}/concept-store.ts`),
    concernIds: enc(`${TH}/concept-store.ts`),
    earlyExperience: enc(`${TH}/concept-store.ts`),
    unmetNeeds: enc(`${TH}/concept-store.ts`),
    triggers: enc(`${TH}/concept-store.ts`),
    copingStyles: enc(`${TH}/concept-store.ts`),
    goals: enc(`${TH}/concept-store.ts`),
    currentProblems: enc(`${TH}/concept-store.ts`),
    modeTransitions: enc(`${TH}/concept-store.ts`),
    modeMapNodes: enc(`${TH}/concept-store.ts`),
    modeMapEdges: enc(`${TH}/concept-store.ts`),
    modeLinks: enc(`${TH}/concept-store.ts`),
    schemaLinks: enc(`${TH}/concept-store.ts`),
    needLinks: enc(`${TH}/concept-needs.ts`), // колесо потребностей — свой писатель
    history: plain(
      'контейнер снапшотов; чувствительные поля снапшота шифруются попольно (encryptConceptFields)',
    ),
  },
  FullConcept: { data: enc(`${TH}/full-concept.service.ts`) },
};
