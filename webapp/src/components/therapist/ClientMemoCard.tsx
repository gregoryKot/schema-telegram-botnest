import { useEffect, useRef, useState } from 'react';
import { api, type TherapyClientSummary } from '../../api';
import { useTr } from '../../utils/addressForm';
import { detectCrisisAny } from '../../utils/crisisMarkers';
import { CrisisCard } from '../CrisisCard';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import { CLIENT_MEMO_MAX } from '../../../../shared/src/limits/textLimits';
import { useDraftAutosave } from '../../../../shared/src/utils/useDraftAutosave';
import { clearDraftAt } from '../../../../shared/src/utils/drafts';
import type { ClientDetail } from './clientSheetTypes';
import { legacyMemoDraftKey, memoDraftKey, restoreMemoDraft } from './clientMemoOpen';
import { TabFold } from './TabFold';

interface Props {
  client: TherapyClientSummary;
  detail: Pick<ClientDetail, 'saveSessionInfo'>;
  open: boolean;
}

/** «О клиенте»: свободная заметка терапевта, клиент её не видит; «Сохранить» видна только при правке, пустой текст стирает заметку.
 *  Без open не рисуется: её показывает «Добавить о клиенте» в «⋯» шапки (useMemoOpen). Свёртка: сохранённая без черновика — закрыта. */
export function ClientMemoCard({ client, detail, open }: Props) {
  const tr = useTr();
  const [stored, setStored] = useState(client.memo ?? '');
  const draftKey = memoDraftKey(client); // несохранённое переживает смену вкладки
  const [text, setText] = useState(() => restoreMemoDraft(client) ?? stored);
  // Черновик под старым ключом по id уже в поле — дальше он живёт под кодом (иначе всплыл бы после сохранения).
  useEffect(() => { if (legacyMemoDraftKey(client) !== draftKey) clearDraftAt(legacyMemoDraftKey(client)); }, [client, draftKey]);
  const [busy, setBusy] = useState(false); const [failed, setFailed] = useState(false); const [done, setDone] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const openAtMount = useRef(open); // раскрыли строку — фокус в поле
  useEffect(() => { if (open && !openAtMount.current) field.current?.focus(); }, [open]);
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

  if (!open) return null;

  return (
    <TabFold title="О клиенте" sub={stored ? 'есть заметка' : undefined} defaultOpen={stored === '' || dirty}>
      <div className="ov-fold-stack">
        <span className="ds-sub">{tr('видишь только ты', 'видите только вы')}</span>
        <LimitedTextarea max={CLIENT_MEMO_MAX} className="ds-textarea tsd-area" rows={4} value={text}
          aria-label="О клиенте" ref={field} onChange={(e) => { setText(e.target.value); setDone(false); }} />
        {detectCrisisAny(text) && <CrisisCard surface="note" compact />}
        <div className="gd-acts">
          {(dirty || busy) && <button type="button" className="ds-btn ds-btn--secondary" disabled={busy} aria-busy={busy || undefined} onClick={() => void save()}>Сохранить</button>}
          {done && !dirty && <span className="ds-sub" role="status">Сохранено</span>}
          {failed && <span className="tb-error" role="alert">{tr('Не удалось сохранить. Текст остался в поле, попробуй ещё раз.', 'Не удалось сохранить. Текст остался в поле, попробуйте ещё раз.')}</span>}
        </div>
      </div>
    </TabFold>
  );
}
