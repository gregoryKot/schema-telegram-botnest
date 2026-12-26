// «Удалить случай / цель»: пустое уходит сразу, записанное — через подтверждение.
import { useState } from 'react';
import { HistoryConfirmDialog } from '../../HistoryConfirmDialog';
import type { Doc, FcQuestion } from './fcTypes';

interface Props {
  remove: NonNullable<FcQuestion['remove']>;
  doc: Doc;
  onChange: (next: Doc) => void;
  onGo: (id: string) => void;
}

export function FcRemove({ remove, doc, onChange, onGo }: Props) {
  const [asking, setAsking] = useState(false);
  const run = () => { onChange(remove.run(doc)); onGo(remove.to); };
  return (
    <>
      <button type="button" className="ds-link fc-guide" onClick={() => (remove.written ? setAsking(true) : run())}>{remove.label}</button>
      {asking && (
        <HistoryConfirmDialog
          title={remove.title} message="Записанное здесь удалится из разбора."
          confirmLabel="Удалить" cancelLabel="Оставить"
          onConfirm={run} onCancel={() => setAsking(false)}
        />
      )}
    </>
  );
}
