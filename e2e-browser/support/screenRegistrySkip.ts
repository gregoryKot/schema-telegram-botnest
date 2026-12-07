// Записи реестра экранов, которые стаб не открывает: id → причина. Строка docs/BACKLOG.md
// «Реестр экранов: сценарии»; открыл запись — убери её отсюда (сверку держит screen-registry.spec.ts).
// Данные клиента заводятся в support/clientData.ts (сверка с сервером), привязка к записи — screenRegistryData.ts.
export const SKIP: Record<string, string> = {
  'diaries-overlay':
    'нужно задание-дневник от терапевта в GET /api/therapy/tasks: в clientData.ts его нет',
  'donate-nudge': 'показ по дням с регистрации, у чистого клиента не наступает',
  'fallback-text-sheet':
    'открывается только при сбое «Поделиться» (shareCanvasImage бросил)',
  'mode-map-context-menu':
    'нужна карта режимов (GET /api/therapy/my-mode-maps пуст) и долгий тап по узлу',
  'client-booking-sheet':
    'кнопка видна при eligible клиента владельца практики: ClientBookingOverview из booking-контроллера, нужна связь «клиент владельца» в сверке',
  'my-subscription-row': 'нужна активная подписка',
  'step-up-dialog': 'нужен аккаунт с 2FA',
  'former-clients-sheet':
    'нужен клиент, ушедший сам (связь ended/client_left): сверка заводит двух пользователей и три ручки (приглашение, join, DELETE relation)',
  'former-client-card':
    'открывается из листа «Бывшие клиенты» (см. former-clients-sheet)',
  'mode-map-banner':
    'нужна карта от терапевта: GET /api/therapy/my-mode-maps непуст — сверка заводит терапевта, клиента, связь и карту',
};
