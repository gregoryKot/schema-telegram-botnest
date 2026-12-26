import { api } from '../../api';

export interface FlashcardSendHandlers {
  setSyncFailed: (failed: boolean) => void;
  onSent?: () => void;
  onFailed?: (retry: () => void) => void;
}

/** «Сохранено» на устройстве уже есть; о сервере говорим только по его ответу. */
export function sendFlashcard(body: Parameters<typeof api.createFlashcard>[0], h: FlashcardSendHandlers): void {
  h.setSyncFailed(false);
  void api.createFlashcard(body).then(
    () => h.onSent?.(),
    () => { h.setSyncFailed(true); h.onFailed?.(() => sendFlashcard(body, h)); },
  );
}
