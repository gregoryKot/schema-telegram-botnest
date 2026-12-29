import { useState } from 'react';
import { api, reportClientError } from '../api';
import { useAddressForm, useTr } from '../utils/addressForm';
import { trackSheetDownload, type SheetPlace } from '../../../shared/src/share/sheetAnalytics';
import type { SheetRequest } from './sheets/request';
import { deliverSheet } from './deliverSheet';
import { isFilled } from './sheetLinks';

/** Нажатие «Скачать PDF»: занятость, понятная строка вместо молчаливого отказа и событие. */
export function useSheetDownload(place: SheetPlace) {
  const form = useAddressForm();
  const tr = useTr();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function download(request: SheetRequest) {
    if (busy) return;
    setBusy(true);
    setNote(null);
    try {
      const outcome = await deliverSheet(request, form, () => setBusy(false));
      if (outcome === 'browser_only') setNote(tr('Здесь файл не скачать. Открой schemehappens.ru в браузере, там лист скачается.', 'Здесь файл не скачать. Откройте schemehappens.ru в браузере, там лист скачается.'));
      else if (outcome === 'press_again') setNote(tr('Лист готов. Нажми «Скачать PDF» ещё раз.', 'Лист готов. Нажмите «Скачать PDF» ещё раз.'));
      else if (outcome !== 'cancelled') trackSheetDownload(api, { sheet: request.id, filled: isFilled(request), place });
    } catch (error) {
      reportClientError({ message: 'sheet pdf failed', section: 'practice', error });
      setNote(tr('Лист не собрался. Проверь связь и попробуй ещё раз. Не помогло? Обнови страницу.', 'Лист не собрался. Проверьте связь и попробуйте ещё раз. Не помогло? Обновите страницу.'));
    } finally {
      setBusy(false);
    }
  }
  return { busy, note, download };
}
