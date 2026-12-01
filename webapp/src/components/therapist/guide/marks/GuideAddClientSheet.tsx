import { useRef, useState } from 'react';
import type { TherapyClientSummary } from '../../../../api';
import { ConceptFullscreenSheet, type SheetBack } from '../../ConceptFullscreenSheet';
import { ClientRosterPick } from './ClientRosterPick';

const TEXT = {
  add: { title: 'Добавить клиенту', ask: 'Кому добавить', sub: 'Запись попадёт в концептуализацию выбранного клиента.', fail: 'Не удалось добавить в концептуализацию' },
  remove: { title: 'Убрать у клиента', ask: 'У кого убрать', sub: 'Запись уйдёт из концептуализации выбранного клиента.', fail: 'Не удалось убрать из концептуализации' },
} as const;

/** Лист «Добавить клиенту» / «Убрать у клиента»: выбор клиента из списка; запись меняет вызывающий, ошибка остаётся на листе. */
export function GuideAddClientSheet({ clients, onAdd, onClose, mode = 'add' }: {
  clients: TherapyClientSummary[]; onClose: () => void;
  onAdd: (client: TherapyClientSummary) => Promise<void>; mode?: keyof typeof TEXT;
}) {
  const back = useRef<SheetBack | null>(null);
  const [failed, setFailed] = useState(false);
  const text = TEXT[mode];
  const pick = (c: TherapyClientSummary) => {
    setFailed(false);
    onAdd(c).then(() => back.current?.(), () => setFailed(true));
  };
  return (
    <ConceptFullscreenSheet title={text.title} label={text.title} column={680} closeLabel="Закрыть" onClose={onClose} backRef={back} panel>
      <div className="gd-page pa-page" data-no-guide-mark>
        <div className="pa-block">
          <h2 className="pp-hero-title">{text.ask}</h2>
          <p className="ds-sub">{text.sub}</p>
        </div>
        <ClientRosterPick clients={clients} onPick={pick} />
        {failed && <span className="tb-error" role="alert">{text.fail}</span>}
      </div>
    </ConceptFullscreenSheet>
  );
}
