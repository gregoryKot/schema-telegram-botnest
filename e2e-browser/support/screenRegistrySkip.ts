// Записи реестра экранов, которые стаб не открывает: id → причина. Строка docs/BACKLOG.md
// «Реестр экранов: сценарии»; открыл запись — убери её отсюда (сверку держит screen-registry.spec.ts).
// Данные клиента заводятся в support/clientData.ts (сверка с сервером), привязка к записи — screenRegistryData.ts.
export const SKIP: Record<string, string> = {
  'address-form-picker':
    'первый вход: стаб отдаёт уже выбранную форму обращения',
  'check-in-sheet':
    'нужен просроченный план в GET /api/plan/pending: в clientData.ts планов нет',
  'consent-screen': 'первый вход: стаб отдаёт принятые согласия',
  'diaries-overlay':
    'нужно задание-дневник от терапевта в GET /api/therapy/tasks: в clientData.ts его нет',
  'donate-nudge': 'показ по дням с регистрации, у чистого клиента не наступает',
  'fallback-text-sheet':
    'открывается только при сбое «Поделиться» (shareCanvasImage бросил)',
  'history-confirm-dialog':
    'нужен план в GET /api/plans/history: в clientData.ts планов нет',
  'join-confirm-sheet': 'приглашению нужна фикстура предпросмотра кода',
  'mode-map-context-menu':
    'нужна карта режимов (GET /api/therapy/my-mode-maps пуст) и долгий тап по узлу',
  'schema-detail-sheet':
    'нужна своя схема (mySchemaIds профиля пуст) или итог колеса детства',
  'client-booking-sheet': 'нужен подключённый терапевт',
  'case-done-screen':
    'финал разбора сохраняет запись дневника режима: POST /api/diary/mode без фикстуры',
  'mode-entry-done':
    'сохранение записи — POST /api/diary/mode без фикстуры стаба',
  'ex-done-page':
    '«Готово» упражнения — после сохранения: POST упражнений без фикстур стаба',
  'childhood-result':
    'оценки детства сохраняет POST /api/childhood-ratings без фикстуры стаба',
  'childhood-delete-dialog':
    'открывается из итога колеса детства (см. childhood-result)',
  'mode-about-sheet': 'открывается из листа своего режима (см. pattern-sheet)',
  'pattern-sheet':
    'нужны свои схемы или режимы: mySchemaIds/myModeIds профиля стаба пусты',
  'my-subscription-row': 'нужна активная подписка',
  'therapist-sections': 'нужен подключённый терапевт',
  'ysq-data-delete-button':
    'нужен пройденный тест: GET /api/ysq-result в стабе null',
  'step-up-dialog': 'нужен аккаунт с 2FA',
  'former-clients-sheet':
    'нужен бывший клиент: без него плитки «Бывшие клиенты» в кабинете нет (former-clients пуст)',
  'former-client-card':
    'открывается из листа «Бывшие клиенты» (см. former-clients-sheet)',
  'mode-map-banner':
    'нужна карта от терапевта: GET /api/therapy/my-mode-maps в стабе пуст',
  'share-pick-sheet':
    'открывается с экрана «Сохранено» дневника режима (см. mode-entry-done)',
};
