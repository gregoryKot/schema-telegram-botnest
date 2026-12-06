import { useState } from 'react';
import { PaperAlert } from '../../paper/PaperAlert';
import { SkeletonLines } from '../../Skeleton';
import { useHistorySheet } from '../../../hooks/useHistorySheet';
import { useTr } from '../../../utils/addressForm';
import { useDialogA11y } from '../../../../../shared/src/utils/dialogA11y';
import type { FormerClient } from '../../../../../shared/src/apiTypes';
import type { FormerList } from './useFormerClients';
import { FormerClientCard } from './FormerClientCard';
import { FormerClientTile } from './FormerClientTile';
import '../../../styles/therapist-clients.css';
import '../../../styles/former-clients.css';

// Страница архива «Бывшие клиенты» поверх списка: плитки сливы (как в «Приглашения и архив»), только чтение;
// клиент отключился сам, записи терапевта остались у него.
export function FormerClientsSheet({ list, onRetry, onClose }: { list: FormerList; onRetry: () => void; onClose: () => void }) {
  const tr = useTr();
  const goBack = useHistorySheet(onClose);
  const dialogA11y = useDialogA11y();
  const [open, setOpen] = useState<FormerClient | null>(null);
  const count = list.state === 'ready' && list.clients.length > 0 ? `\u00a0· ${list.clients.length}` : '';
  return (
    <>
      <div {...dialogA11y} className="fc-page" aria-label="Бывшие клиенты">
        <div className="ds-page gr-page tc-page">
          <button type="button" className="ds-back fc-back" onClick={goBack}>← Все клиенты</button>
          <div className="pp-block pp-block--head tc-hero"><div className="pp-hero-body">
            <div className="ds-eyebrow">Архив</div>
            <h1 className="pp-hero-title">Бывшие клиенты{count}</h1>
            <p className="pp-hero-text">{tr('Твои записи сохранены — только чтение, видны только тебе.', 'Ваши записи сохранены — только чтение, видны только вам.')}</p>
          </div></div>
          {list.state === 'loading' && <div aria-hidden className="fc-skel"><SkeletonLines widths={['60%', '45%']} /><SkeletonLines widths={['55%', '40%']} /></div>}
          {list.state === 'failed' && <PaperAlert sign="cluster" onRetry={onRetry} title={tr('Не удалось загрузить список. Проверь соединение', 'Не удалось загрузить список. Проверьте соединение')} />}
          {list.state === 'ready' && list.clients.length === 0 && <p className="ds-sub fc-empty-note">Пока никого. Здесь окажутся клиенты, которые отключатся.</p>}
          {list.state === 'ready' && list.clients.length > 0 && (
            <div className="gr-column"><div className="gr-wrap"><div className="gr-list gr-list--cards"><div className="gr-rows">
              {list.clients.map((c) => <FormerClientTile key={String(c.telegramId)} client={c} onOpen={setOpen} />)}
            </div></div></div></div>
          )}
        </div>
      </div>
      {open && <FormerClientCard client={open} onClose={() => setOpen(null)} />}
    </>
  );
}
