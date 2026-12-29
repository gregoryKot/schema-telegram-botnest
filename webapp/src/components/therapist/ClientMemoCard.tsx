import { useEffect, useRef, useState } from 'react';
import { api, type TherapyClientSummary } from '../../api';
import { useTr } from '../../utils/addressForm';
import { detectCrisisAny } from '../../utils/crisisMarkers';
import { CrisisCard } from '../CrisisCard';
import { useScreenShare } from '../appShell/screenShareMode';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import { CLIENT_MEMO_MAX } from '../../../../shared/src/limits/textLimits';
import { useDraftAutosave } from '../../../../shared/src/utils/useDraftAutosave';
import type { ClientDetail } from './clientSheetTypes';
import { memoDraftKey, restoreMemoDraft } from './clientMemoOpen';

interface Props {
  client: TherapyClientSummary;
  detail: Pick<ClientDetail, 'saveSessionInfo'>;
  open: boolean;
}

/** «О клиенте»: свободная заметка терапевта, клиент её не видит. Свёрнута — одна обрезанная строка; раскрыта —
 *  текстом с «Изменить», пустая и с черновиком — сразу полем. При правке — пара «Сохранить» и «Отмена»
 *  («Отмена» у пустой сворачивает), пустой текст стирает заметку. Без open не рисуется: пустую показывает «Добавить о клиенте» в «⋯» шапки (useMemoOpen). */
export function ClientMemoCard({ client, detail, open }: Props) {
  const tr = useTr();
  const sharing = useScreenShare(); // на экран смотрит сам клиент; компонент остаётся, и набранное не теряется
  const [stored, setStored] = useState(client.memo ?? '');
  const draftKey = memoDraftKey(client); // несохранённое переживает смену вкладки
  const [text, setText] = useState(() => restoreMemoDraft(client) ?? stored);
  const [busy, setBusy] = useState(false); const [failed, setFailed] = useState(false); const [done, setDone] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const dirty = text.trim() !== stored;
  const [editing, setEditing] = useState(stored === '' || dirty);
  const [expanded, setExpanded] = useState(stored === '' || dirty);
  const shown = open && expanded && editing;
  const shownAtMount = useRef(shown); // раскрыли из «⋯», строкой или «Изменить» — фокус в поле
  useEffect(() => { if (shown && !shownAtMount.current) field.current?.focus(); shownAtMount.current = false; }, [shown]);
  const clearDraft = useDraftAutosave(draftKey, { text: dirty ? text : '' });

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
    setText(stored); setFailed(false); setEditing(stored === ''); if (stored === '') setExpanded(false);
  }

  if (!open || sharing) return null;
  const preview = !expanded && !dirty && stored !== '';

  return (
    <div className="ov-memo">
      <button type="button" className="ov-memo-line" aria-expanded={expanded} aria-label={preview ? `О клиенте: ${stored}` : undefined}
        onClick={() => setExpanded((v) => !v)}>
        {preview ? stored : expanded ? tr('О клиенте · видишь только ты', 'О клиенте · видите только вы') : dirty ? 'О клиенте · не сохранено' : 'О клиенте'}
      </button>
      {expanded && (
        <div className="ov-memo-body">
          {!editing ? <p className="ov-memo-text">{stored}</p> : (
            <>
              <LimitedTextarea max={CLIENT_MEMO_MAX} className="ds-textarea ov-memo-area" rows={3} value={text}
                aria-label="О клиенте" ref={field} onChange={(e) => { setText(e.target.value); setDone(false); }} />
              {detectCrisisAny(text) && <CrisisCard surface="note" compact />}
            </>
          )}
          <div className="gd-acts">
            {!editing && <button type="button" className="ds-link ov-link" onClick={() => { setDone(false); setEditing(true); }}>Изменить</button>}
            {editing && <button type="button" className="ds-btn ds-btn--secondary" disabled={busy || !dirty} aria-busy={busy || undefined} onClick={() => void save()}>Сохранить</button>}
            {editing && <button type="button" className="ds-btn ds-btn--secondary" disabled={busy} onClick={cancel}>Отмена</button>}
            {done && !dirty && <span className="ds-sub" role="status">Сохранено</span>}
            {failed && <span className="tb-error" role="alert">{tr('Не удалось сохранить. Текст остался в поле, попробуй ещё раз.', 'Не удалось сохранить. Текст остался в поле, попробуйте ещё раз.')}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
