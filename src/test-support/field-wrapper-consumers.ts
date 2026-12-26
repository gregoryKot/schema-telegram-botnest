// Потребители освобождённых полей без своей детекции: причина на каждую пару
// «файл → компонент». Новая пара краснит трипваер, протухшая — тоже.
const CONCEPT = 'концептуализация терапевта, не текст клиента';
const PLAN = 'терапевт: план работы с клиентом';
const CHIPS = '«своё» тело/импульс: детекция в useCaseQuickFlow';
const CODE = 'одноразовый код восстановления';
const GRAPH = 'shared/src/therapy/conceptGraph';
const THERAPIST = 'webapp/src/components/therapist';

export const WRAPPER_CONSUMERS: Record<string, string> = {
  [`${GRAPH}/ConceptModeEditor.tsx → ConceptAliasField`]: CONCEPT,
  [`${GRAPH}/ConceptModeEditor.tsx → ConceptTextField`]: CONCEPT,
  [`${GRAPH}/ConceptSchemaEditor.tsx → ConceptTextField`]: CONCEPT,
  [`${GRAPH}/ConceptStrategy.tsx → ConceptTextField`]: CONCEPT,
  [`${THERAPIST}/concept/ConceptBlankText.tsx → ConceptArea`]: CONCEPT,
  [`${THERAPIST}/concept/ConceptLegacyNotes.tsx → ConceptArea`]: CONCEPT,
  [`${THERAPIST}/plan/session/PlanGoalLine.tsx → ConceptArea`]: PLAN,
  [`${THERAPIST}/plan/session/SessionRow.tsx → PlanItemForm`]: PLAN,
  [`${THERAPIST}/plan/session/PlanListRow.tsx → PlanItemForm`]: PLAN,
  [`${THERAPIST}/plan/path/PhaseAddItem.tsx → PlanItemForm`]: PLAN,
  [`${THERAPIST}/SessionWorkBlock.tsx → SessionWorkItemCard`]:
    'терапевт: итоги сессии',
  'webapp/src/components/AppShell.tsx → CommandPalette':
    'поиск по страницам и клиентам',
  'webapp/src/components/SettingsSheet.tsx → NameSection': 'имя в настройках',
  'webapp/src/components/SettingsSheet.tsx → AddressSection':
    'настройка обращения, не дневник',
  'webapp/src/components/caseFlow/CaseFeelStep.tsx → CaseChipGrid': CHIPS,
  'webapp/src/components/caseFlow/CaseImpulseStep.tsx → CaseChipGrid': CHIPS,
  'webapp/src/pages/TwoFactorChallengePage.tsx → RecoveryCodeField': CODE,
  'webapp/src/pages/login/CodeEntry.tsx → RecoveryCodeField': CODE,
};
