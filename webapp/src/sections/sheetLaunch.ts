import { useEffect, useState } from 'react';

// Запрос «открой лист в «Ещё»» снаружи раздела: живёт в модуле, а не в состоянии роутера —
// «Ещё» может смонтироваться позже запроса и забирает его ровно один раз (как tasksLaunch).
export function createSheetLaunch() {
  let pending = false;
  const listeners = new Set<() => void>();

  const request = (): void => {
    pending = true;
    listeners.forEach((l) => l());
  };

  /** Состояние листа: открывается и своей кнопкой, и запросом снаружи. */
  const useOpen = (): [boolean, (open: boolean) => void] => {
    const [open, setOpen] = useState(false);
    useEffect(() => {
      const onRequest = () => {
        if (!pending) return;
        pending = false;
        setOpen(true);
      };
      listeners.add(onRequest);
      onRequest(); // запрос пришёл до монтирования
      return () => { listeners.delete(onRequest); };
    }, []);
    return [open, setOpen];
  };

  return { request, useOpen };
}
