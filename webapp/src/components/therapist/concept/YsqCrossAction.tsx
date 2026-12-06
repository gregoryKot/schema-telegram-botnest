import { useState } from 'react';
import { reportClientError } from '../../../api';

/** Действие строки сверки: добавить схему в концептуализацию или убрать; на время запроса закрыто, сбой уходит в отчёт. */
export function YsqCrossAction({ id, name, inConcept, onAdd, onRemove }: {
  id: string;
  name: string;
  inConcept: boolean;
  onAdd?: (id: string) => Promise<void>;
  onRemove?: (id: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const fn = inConcept ? onRemove : onAdd;
  async function run() {
    if (!fn) return;
    setBusy(true);
    try { await fn(id); } catch (e) { reportClientError({ message: 'ysq cross-check: концептуализация не изменилась', section: 'therapist', error: e }); }
    finally { setBusy(false); }
  }
  const label = inConcept ? `Убрать схему «${name}» из концептуализации` : `Добавить схему «${name}» в концептуализацию`;
  return (
    <>
      {inConcept && <span className="ds-sub">в концептуализации</span>}
      {fn && (
        <button type="button" className="ds-link" disabled={busy} style={{ minHeight: 44 }} aria-label={label} onClick={run}>
          {inConcept ? 'Убрать' : '+ добавить'}
        </button>
      )}
    </>
  );
}
