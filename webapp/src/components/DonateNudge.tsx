import { readLocal, writeLocal } from '../../../shared/src/utils/safeLocalStorage';
import { useEffect, useState } from 'react';
import { useHistorySheet } from '../hooks/useHistorySheet';
import { useTr } from '../utils/addressForm';
import { Dialog } from './Dialog';
import { EntryBrand, EntryHead } from './paper/EntryHead';
import { ExternalLink } from '../host/ExternalLink';
import '../styles/sheet-tasks.css';

// Periodic in-app donate nudge (like a soft onboarding reminder). Shows at most
// once every ~30 days, never to a brand-new user (skips the very first session),
// and is fully dismissible. State is a couple of localStorage timestamps.
const SHOWN_KEY = 'donateNudgeAt';
const SEEN_KEY = 'donateNudgeSeen';
const PERIOD = 30 * 24 * 60 * 60 * 1000;

export function DonateNudge({ blocked = false }: { blocked?: boolean } = {}) {
  // Показывать ли — выводится на маунте (lazy-init), а не через setState в
  // эффекте (react-hooks/set-state-in-effect). Побочный эффект (пометить
  // brand-new юзера) остаётся в эффекте.
  const [show, setShow] = useState(() => {
    const seen = readLocal(SEEN_KEY);
    if (!seen) return false; // brand-new — don't nag
    // Give new users a few days before the first nudge.
    if (Date.now() - Number(seen) < 3 * 24 * 60 * 60 * 1000) return false;
    const last = Number(readLocal(SHOWN_KEY) || 0);
    return Date.now() - last > PERIOD;
  });

  useEffect(() => {
    // Впервые видим юзера — фиксируем момент, чтобы отсчитывать «пару дней».
    if (!readLocal(SEEN_KEY)) writeLocal(SEEN_KEY, String(Date.now()));
  }, []);

  if (!show || blocked) return null;

  // Mounted only while the sheet is visible, so useHistorySheet's history push
  // happens exactly once per appearance (not on every app load).
  return <DonateNudgeSheet onClose={() => setShow(false)} />;
}

// Окно входа, а не лист снизу: та же шапка-лист, что у согласий (солома и знак продукта — просьба
// о самом продукте), кольцо автофокуса только с клавиатуры (Dialog).
function DonateNudgeSheet({ onClose }: { onClose: () => void }) {
  const tr = useTr();
  const goBack = useHistorySheet(onClose);
  const close = () => { writeLocal(SHOWN_KEY, String(Date.now())); goBack(); };
  return (
    <Dialog label="Поддержать проект" onClose={close} closeOnEscape zIndex={200}>
      <EntryHead look={{}} art={<EntryBrand />} title="Поддержать проект" />
      <p className="sk-dialog-text">
        {tr('«Всё по схеме» бесплатное и без рекламы. Если оно тебе помогает — поддержи развитие любой суммой. Это правда помогает.', '«Всё по схеме» бесплатное и без рекламы. Если оно вам помогает — поддержите развитие любой суммой. Это правда помогает.')}
      </p>
      <div className="sk-dialog-actions">
        <button type="button" onClick={close} className="ds-btn ds-btn--secondary">Позже</button>
        <ExternalLink href="/donate" onClick={close} className="ds-btn sk-nudge-link">Поддержать</ExternalLink>
      </div>
    </Dialog>
  );
}
