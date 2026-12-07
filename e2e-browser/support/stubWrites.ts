// Ответы ручек сохранения клиенту (сайт шлёт их из экранов реестра: дневник режима, безопасное место);
// сверку держит test/browser-stub-contract.e2e-spec.ts (через FIXTURES).
export const WRITE_FIXTURES: Record<string, unknown> = {
  // diary.controller.ts createModeDiary: сохранённая запись; заполнено только то, что шлёт сайт с первого шага.
  'POST /api/diary/mode': {
    id: 1,
    userId: 1,
    createdAt: '2026-01-01T09:00:00.000Z',
    modeId: 'vulnerable_child',
    situation: 'Спор',
    thoughts: null,
    feelings: null,
    bodyFeelings: null,
    actions: null,
    actualNeed: null,
    childhoodMemories: null,
    healthyResponse: null,
    fromCase: false,
  },
  // exercises.controller.ts upsertSafePlace: строка UserSafePlace с расшифрованным описанием.
  'POST /api/safe-place': {
    userId: 1,
    description: 'Дача. Вижу: Веранда',
    updatedAt: '2026-01-01T09:00:00.000Z',
  },
};
