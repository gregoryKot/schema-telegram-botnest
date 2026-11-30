import { useRef, useState } from 'react';
import type { TherapyClientSummary } from '../../../../api';
import { ConceptFullscreenSheet, type SheetBack } from '../../ConceptFullscreenSheet';
import { ClientRosterPick } from './ClientRosterPick';

/** Лист «Добавить клиенту»: выбор клиента из списка терапевта; запись дописывает вызывающий, ошибка остаётся на листе. */
export function GuideAddClientSheet({ clients, onAdd, onClose }: {
  clients: TherapyClientSummary[]; onClose: () => void;
  onAdd: (client: TherapyClientSummary) => Promise<void>;
}) {
  const back = useRef<SheetBack | null>(null);
  const [failed, setFailed] = useState(false);
  const pick = (c: TherapyClientSummary) => {
    setFailed(false);
    onAdd(c).then(() => back.current?.(), () => setFailed(true));
  };
  return (
    <ConceptFullscreenSheet title="Добавить клиенту" label="Добавить клиенту" column={680} closeLabel="Закрыть" onClose={onClose} backRef={back} panel>
      <div className="gd-page pa-page" data-no-guide-mark>
        <div className="pa-block">
          <h2 className="pp-hero-title">Кому добавить</h2>
          <p className="ds-sub">Запись попадёт в концептуализацию выбранного клиента.</p>
        </div>
        <ClientRosterPick clients={clients} onPick={pick} />
        {failed && <span className="tb-error" role="alert">Не удалось добавить в концептуализацию</span>}
      </div>
    </ConceptFullscreenSheet>
  );
}
