// Какая запись архива сессий в фокусе и как это отражается в адресе (`?session=<id>`, clientObjectParam).
import { useRef, useState } from 'react';
import type { ClientTab } from './clientSheetTypes';
import { useCardObjectId, useOpenCardObject } from './clientObjectParam';

/**
 * Фокус — из журнала «На сессиях» (`takeFocus`) или из адреса. Раскрыл запись — она в адресе,
 * свернул её — параметр снят. Записи по адресу нет (удалена, чужая) — просто вкладка.
 */
export function useSessionFocus(takeFocus?: () => number | null) {
  const [urlId, setUrlId] = useCardObjectId('session');
  const [focusId, setFocusId] = useState(() => takeFocus?.() ?? urlId);
  const onToggle = (noteId: number, shown: boolean) => setUrlId(shown ? noteId : urlId === noteId ? null : urlId);
  const onMissing = () => { setFocusId(null); if (urlId === focusId) setUrlId(null); };
  return { focusId, setFocusId, onToggle, onMissing };
}

/** Переход из журнала «На сессиях» к записи: вкладка «Сессии», запись в адресе и в фокусе архива (takeSessionFocus — один раз). */
export function useOpenSession(setTab: (t: ClientTab) => void) {
  const focus = useRef<number | null>(null);
  const openObject = useOpenCardObject();
  const openSession = (noteId: number) => { focus.current = noteId; openObject('sessions', noteId); setTab('sessions'); };
  const takeSessionFocus = () => { const id = focus.current; focus.current = null; return id; };
  return { openSession, takeSessionFocus };
}
