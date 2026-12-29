import { BottomSheetShell } from '../../BottomSheetShell';
import { SheetHead } from '../../SheetHead';
import { PaperAlert } from '../../paper/PaperAlert';
import { SkeletonLines } from '../../Skeleton';
import { useHistorySheet } from '../../../hooks/useHistorySheet';
import { useTr } from '../../../utils/addressForm';
import type { FormerClient } from '../../../../../shared/src/apiTypes';
import { useFormerClientData } from './useFormerClientData';
import { FormerSections } from './FormerSections';
import { endedLabel, formerName } from './formerClientsModel';
import '../../../styles/former-clients.css';

// Карточка бывшего клиента: только чтение, ни одной кнопки записи.
export function FormerClientCard({ client, onClose }: { client: FormerClient; onClose: () => void }) {
  const tr = useTr();
  const goBack = useHistorySheet(onClose);
  const { data, retry } = useFormerClientData(client.urlCode);
  return (
    <BottomSheetShell goBack={goBack} zIndex={310} label={formerName(client)}>
      <SheetHead kind="sheet" title={formerName(client)} onBack={goBack} />
      <div className="fc-meta">{endedLabel(client.endedAt)}</div>
      <p className="fc-note">{tr(
        'Клиент отключился. Твои записи сохранены и видны только тебе; данных самого клиента здесь нет.',
        'Клиент отключился. Ваши записи сохранены и видны только вам; данных самого клиента здесь нет.',
      )}</p>
      {/* Место держится и без записей: окно не сжимается, когда ответ пустой. */}
      <div className="fc-data">
      {data.state === 'loading' && <div aria-hidden className="fc-skel"><SkeletonLines widths={['40%', '85%', '70%']} /><SkeletonLines widths={['35%', '80%']} /></div>}
      {data.state === 'failed' && <PaperAlert sign="cluster" onRetry={retry} title={tr('Не удалось загрузить записи. Проверь соединение', 'Не удалось загрузить записи. Проверьте соединение')} />}
      {data.state === 'ready' && <FormerSections data={data.data} />}
      </div>
    </BottomSheetShell>
  );
}
