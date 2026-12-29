import { Suspense, useState } from 'react';
import { PathCard } from '../../components/path/PathCard';
import { usePathStep } from '../../components/path/usePathStep';
import { PathScreen, PlanSheet } from '../../components/path/lazyPath';
import { trackHomeTile } from './trackHomeTile';

/** Карточка пути на «Сегодня» и что она открывает. Без карточки (ведёт терапевт) сохранённый план — тихой ссылкой. */
export function useTodayPath({ refreshKey, hidden, onTracker, onCase, onMap }: {
  refreshKey?: number;
  hidden: boolean; // задание терапевта на экране (или не загрузилось): путь ведёт он, карточки нет
  onTracker: () => void;
  onCase: () => void;
  onMap: () => void;
}) {
  const path = usePathStep({ refreshKey });
  const [open, setOpen] = useState<'path' | 'plan' | null>(null);
  const shown = !hidden && (path.step !== null || path.pending);
  const close = () => { setOpen(null); void path.reload(); };
  const card = shown ? (
    <PathCard step={path.step} pending={path.pending}
      onOpen={() => { trackHomeTile('path'); setOpen(path.step === 'done' ? 'plan' : 'path'); }} />
  ) : undefined;
  const layer = (
    <Suspense fallback={null}>
      {!shown && path.facts?.planSaved && <button type="button" className="ds-link pt-link" onClick={() => { trackHomeTile('path'); setOpen('plan'); }}>Мой план на трудный день</button>}
      {open === 'path' && <PathScreen onClose={close} actions={{ tracker: onTracker, case: onCase, map: onMap }} />}
      {open === 'plan' && <PlanSheet onClose={close} withTherapist={!path.own} />}
    </Suspense>
  );
  return { step: path.step, firstEver: path.firstEver, shown, card, layer, reload: path.reload };
}
