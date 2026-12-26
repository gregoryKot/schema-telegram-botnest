// Вынесено из key-rotation-fixtures.ts (правило №10): строки терапевта о клиенте.
export const therapistRows = (therapistId: bigint, clientId: bigint) => {
  const pair = { therapistId, clientId };
  return {
    therapistNote: { ...pair, date: '2026-10-14' },
    guideMark: { ...pair, address: 'rot-e2e' },
    clientConceptualization: pair,
    fullConcept: pair,
    therapyPlanItem: { ...pair, rubric: 'custom' },
    // Фаза без пути не живёт (FK): родитель создаётся вложенным create.
    therapyPathPhase: {
      weeks: 4,
      path: { create: { ...pair, startDate: '2026-10-14' } },
    },
    modeMap: pair,
    therapistCustomMode: { therapistId },
  };
};
