import { useEffect, useRef, useState } from 'react';
import { api, type TherapyClientSummary } from '../../api';
import { useTr } from '../../utils/addressForm';
import { detectCrisisAny } from '../../utils/crisisMarkers';
import { CrisisCard } from '../CrisisCard';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import { CLIENT_MEMO_MAX } from '../../../../shared/src/limits/textLimits';
import { restoreDraft, useDraftAutosave } from '../../../../shared/src/utils/useDraftAutosave';
import type { ClientDetail } from './clientSheetTypes';

interface Props {
  client: TherapyClientSummary;
  detail: Pick<ClientDetail, 'saveSessionInfo'>;
}

/** «О клиенте»: свободная заметка терапевта, клиент её не видит; «Сохранить» видна только при правке, пустой текст стирает заметку.
 *  Пустая заметка свёрнута в строку «Добавить о клиенте» (К31). */
export function ClientMemoCard({ client, detail }: Props) {
  const tr = useTr();
  const [stored, setStored] = useState(client.memo ?? '');
  const draftKey = `therapist_memo_draft_${client.telegramId}`; // несохранённое переживает смену вкладки
  const [text, setText] = useState(() => restoreDraft<{ text: string }>(draftKey)?.text ?? stored);
  const [busy, setBusy] = useState(false); const [failed, setFailed] = useState(false); const [done, setDone] = useState(false);
  const [open, setOpen] = useState(stored !== '' || text !== stored);
  const field = useRef<HTMLTextAreaElement>(null);
  const [focusField, setFocusField] = useState(false); // раскрыли строку — фокус в поле
  useEffect(() => { if (focusField) field.current?.focus(); }, [focusField]);
  const dirty = text.trim() !== stored; const clearDraft = useDraftAutosave(draftKey, { text: dirty ? text : '' });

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
    api.trackEvent('cabinet_client_memo_saved', { length: memo?.length ?? 0, cleared: memo === null });
  }

  return (
    <section className="pp-block tk-leaf">
      <div className="ds-head-row tk-card-head">
        <h2 className="ds-label tk-sec-label">О клиенте</h2>
        {open && <span className="ds-sub">{tr('видишь только ты', 'видите только вы')}</span>}
      </div>
      {!open ? (
        <button type="button" className="ds-link tk-memo-add" onClick={() => { setOpen(true); setFocusField(true); }}>+ Добавить о клиенте</button>
      ) : <>
      <LimitedTextarea max={CLIENT_MEMO_MAX} className="ds-textarea" rows={4} value={text}
        aria-label="О клиенте" ref={field} onChange={(e) => { setText(e.target.value); setDone(false); }} />
      {detectCrisisAny(text) && <CrisisCard surface="note" compact />}
      <div className="gd-acts">
        {(dirty || busy) && <button type="button" className="ds-btn ds-btn--secondary" disabled={busy} aria-busy={busy || undefined} onClick={() => void save()}>Сохранить</button>}
        {done && !dirty && <span className="ds-sub" role="status">Сохранено</span>}
        {failed && <span className="tb-error" role="alert">{tr('Не удалось сохранить. Текст остался в поле, попробуй ещё раз.', 'Не удалось сохранить. Текст остался в поле, попробуйте ещё раз.')}</span>}
      </div>
      </>}
    </section>
  );
}
