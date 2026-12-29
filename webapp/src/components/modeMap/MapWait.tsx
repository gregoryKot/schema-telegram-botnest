import { useEffect, useState } from 'react';
import { useNodesInitialized } from '@xyflow/react';
import { useModeMapConcept } from './clientConceptContext';
import { ModeMapEditorSkeleton } from './ModeMapEditorSkeleton';

const LIMIT_MS = 1500; // замер холста или ответ не пришёл — редактор всё равно открывается

/** Силуэт поверх редактора, пока палитра без режимов клиента, а фигуры не встали по центру: карта появляется сразу целиком. */
export function MapWait({ empty }: { empty: boolean }) {
  const measured = useNodesInitialized();
  const concept = useModeMapConcept();
  const [open, setOpen] = useState(false);
  const ready = concept !== null && (empty || measured);
  useEffect(() => {
    if (open) return;
    // Вид карты ставится сразу после замера (useInitialViewport): ждём два кадра.
    const timer = setTimeout(() => setOpen(true), ready ? 34 : LIMIT_MS);
    return () => clearTimeout(timer);
  }, [open, ready]);
  return open ? null : <div className="mm2-wait"><ModeMapEditorSkeleton top={false} /></div>;
}
