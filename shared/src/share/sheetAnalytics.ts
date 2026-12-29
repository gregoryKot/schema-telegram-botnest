// Событие «скачали печатный лист». Текста и ответов в нём нет: только какой лист,
// пустой или заполненный и откуда нажали. Белый список — src/analytics/sheet-events.constants.ts.
export const SHEET_DOWNLOAD_EVENT = 'sheet_download';

export type SheetPlace = 'exercise' | 'diary' | 'task' | 'assign' | 'concept';

export function trackSheetDownload(
  api: { trackEvent: (name: string, meta?: Record<string, unknown>) => void },
  meta: { sheet: string; filled: boolean; place: SheetPlace },
): void {
  api.trackEvent(SHEET_DOWNLOAD_EVENT, meta);
}
