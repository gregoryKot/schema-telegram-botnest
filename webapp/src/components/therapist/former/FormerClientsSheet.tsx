import { useState } from 'react';
import { BottomSheetShell } from '../../BottomSheetShell';
import { EntitySheet } from '../../paper/EntitySheet';
import { PaperAlert } from '../../paper/PaperAlert';
import { SkeletonLines } from '../../Skeleton';
import { useHistorySheet } from '../../../hooks/useHistorySheet';
import { useTr } from '../../../utils/addressForm';
import type { FormerClient } from '../../../../../shared/src/apiTypes';
import type { FormerList } from './useFormerClients';
import { FormerClientCard } from './FormerClientCard';
import { endedLabel, formerName } from './formerClientsModel';
import '../../../styles/former-clients.css';

// Лист «Бывшие клиенты»: только чтение; клиент отключился сам, записи терапевта остались у него.
export function FormerClientsSheet({ list, onRetry, onClose }: { list: FormerList; onRetry: () => void; onClose: () => void }) {
  const tr = useTr();
  const goBack = useHistorySheet(onClose);
  const [open, setOpen] = useState<FormerClient | null>(null);
  return (
    <>
      <BottomSheetShell goBack={goBack} zIndex={300} label="Бывшие клиенты">
        <EntitySheet look="case" title="Бывшие клиенты" compact
          sub={tr(
            'Эти клиенты отключились от тебя. Твои записи о них сохранены и видны только тебе, без права правки. Данных самого клиента здесь нет.',
            'Эти клиенты отключились от вас. Ваши записи о них сохранены и видны только вам, без права правки. Данных самого клиента здесь нет.',
          )} />
        {list.state === 'loading' && <div aria-hidden className="fc-skel"><SkeletonLines widths={['60%', '45%']} /><SkeletonLines widths={['55%', '40%']} /></div>}
        {list.state === 'failed' && <PaperAlert sign="cluster" onRetry={onRetry} title={tr('Не удалось загрузить список. Проверь соединение', 'Не удалось загрузить список. Проверьте соединение')} />}
        {list.state === 'ready' && (
          <ul className="fc-list">
            {list.clients.map((c) => (
              <li key={String(c.telegramId)}>
                <button type="button" className="fc-row" onClick={() => setOpen(c)}>
                  <span className="fc-name">{formerName(c)}</span>
                  <span className="fc-meta">{endedLabel(c.endedAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </BottomSheetShell>
      {open && <FormerClientCard client={open} onClose={() => setOpen(null)} />}
    </>
  );
}
