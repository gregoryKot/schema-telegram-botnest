import { useEffect, useRef, useState } from 'react';
import { api, type TherapyClientSummary } from '../../api';
import { useTr } from '../../utils/addressForm';
import { detectCrisisAny } from '../../utils/crisisMarkers';
import { CrisisCard } from '../CrisisCard';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import { CLIENT_MEMO_MAX } from '../../../../shared/src/limits/textLimits';
import { useDraftAutosave } from '../../../../shared/src/utils/useDraftAutosave';
import type { ClientDetail } from './clientSheetTypes';
import { memoDraftKey, restoreMemoDraft } from './clientMemoOpen';
import { OverviewClampText } from './OverviewClampText';

interface Props {
  client: TherapyClientSummary;
  detail: Pick<ClientDetail, 'saveSessionInfo'>;
  open: boolean;
}

const MEMO_LINES = 5;

/** «О клиенте»: свободная заметка терапевта, клиент её не видит. Сохранённая — текстом, «Изменить» открывает поле; пустая и
 *  с черновиком — сразу полем. «Сохранить» видна только при правке, пустой текст стирает заметку.
 *  Без open не рисуется: её показывает «Добавить о клиенте» в «⋯» шапки (useMemoOpen). */
export function ClientMemoCard({ client, detail, open }: Props) {
  const tr = useTr();
  const [stored, setStored] = useState(client.memo ?? '');
  const draftKey = memoDraftKey(client); // несохранённое переживает смену вкладки
  const [text, setText] = useState(() => restoreMemoDraft(client) ?? stored);
  const [busy, setBusy] = useState(false); const [failed, setFailed] = useState(false); const [done, setDone] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const dirty = text.trim() !== stored;
  const [editing, setEditing] = useState(stored === '' || dirty);
  const shown = open && editing;
  const shownAtMount = useRef(shown); // раскрыли из «⋯» или нажали «Изменить» — фокус в поле
  useEffect(() => { if (shown && !shownAtMount.current) field.current?.focus(); shownAtMount.current = false; }, [shown]); const clearDraft = useDraftAutosave(draftKey, { text: dirty ? text : '' });

  async function save() {
    const memo = text.trim() || null;
    setBusy(true); setFailed(false);
    const ok = await detail.saveSessionInfo({ memo });
    setBusy(false);
    setFailed(!ok);
    setDone(ok);
    if (!ok) return;
    clearDraft(); // не ждём пассивного эффекта: «Сохранено» уже видно, черновика быть не должно
    setText(memo ?? '');
    setStored(memo ?? '');
    setEditing(memo === null);
    api.trackEvent('cabinet_client_memo_saved', { length: memo?.length ?? 0, cleared: memo === null });
  }

  function cancel() {
    clearDraft();
    setText(stored); setFailed(false); setEditing(false);
  }

  if (!open) return null;

  return (
    <section className="ov-memo" aria-label="О клиенте">
      <div className="ov-memo-h">
        <h3>О клиенте</h3><small>{tr('видишь только ты', 'видите только вы')}</small>
        {done && !dirty && <span className="ds-sub" role="status">Сохранено</span>}
        {!editing && <button type="button" className="ds-link tcp-more" onClick={() => { setDone(false); setEditing(true); }}>Изменить</button>}
      </div>
      {!editing ? <OverviewClampText className="ov-plain" text={stored} lines={MEMO_LINES} /> : (
        <>
          <LimitedTextarea max={CLIENT_MEMO_MAX} className="ds-textarea tsd-area" rows={4} value={text}
            aria-label="О клиенте" ref={field} onChange={(e) => { setText(e.target.value); setDone(false); }} />
          {detectCrisisAny(text) && <CrisisCard surface="note" compact />}
          <div className="gd-acts">
            {(dirty || busy) && <button type="button" className="ds-btn ds-btn--secondary" disabled={busy} aria-busy={busy || undefined} onClick={() => void save()}>Сохранить</button>}
            {stored !== '' && !busy && <button type="button" className="ds-link tcp-more" onClick={cancel}>Отмена</button>}
            {failed && <span className="tb-error" role="alert">{tr('Не удалось сохранить. Текст остался в поле, попробуй ещё раз.', 'Не удалось сохранить. Текст остался в поле, попробуйте ещё раз.')}</span>}
          </div>
        </>
      )}
    </section>
  );
}
