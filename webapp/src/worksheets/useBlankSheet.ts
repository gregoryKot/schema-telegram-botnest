import { useEffect, useState } from 'react';
import type { SheetRequest } from './sheets/request';
import type { AddressForm } from './sheetLinks';
import { makePdf } from './pdf/makePdf';

/** Бланк готовится сразу, чтобы нажатие было обычной ссылкой на файл: так его скачивает любой мобильный браузер. */
export function useBlankSheet(request: SheetRequest, form: AddressForm) {
  const [file, setFile] = useState<{ url: string; name: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify(request);
  useEffect(() => {
    let url: string | null = null;
    let gone = false;
    makePdf(JSON.parse(key) as SheetRequest, form).then((f) => {
      if (gone) return;
      url = URL.createObjectURL(f);
      setFile({ url, name: f.name });
    }).catch(() => { if (!gone) setFailed(true); });
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [key, form, attempt]);
  return { file, failed, retry: () => { setFailed(false); setAttempt((n) => n + 1); } };
}
