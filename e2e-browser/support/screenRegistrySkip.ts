// Записи реестра экранов, которые стаб не открывает: id → причина. Строка docs/BACKLOG.md
// «Реестр экранов: сценарии»; открыл запись — убери её отсюда (сверку держит screen-registry.spec.ts). Данные стаба заводятся в support/clientData.ts, liveClientData.ts и др. (сверка с сервером), привязка к записи — screenRegistryData.ts.
export const SKIP: Record<string, string> = {
  'therapist-path-save-template': 'у стаба нет пути терапии (path: null)',
  'client-booking-sheet':
    'лист у клиента владельца практики: eligible — связь с аккаунтом из ADMIN_ID (client-booking.service.ts), а время — GET /api/booking/slots из общего календаря (AvailabilityRule без therapistId) от текущего момента; сверке нужен свой ADMIN_ID и календарь в общей базе джобы migrations',
};
