import { useEffect, useRef, useState } from 'react';
import { PathHeader } from './PathHeader';
import { NeedPersonLink } from './NeedPersonLink';
import { QuickPracticeSheet } from '../practice/QuickPracticeSheet';
import { CrisisContactsSheet } from '../../sections/practice/CrisisContactsSheet';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { FocusTrap } from '../FocusTrap';
import { sheetEnter } from '../../hooks/openSheets';
import { useTr } from '../../utils/addressForm';
import { api } from '../../api';
import { CrisisCard } from '../CrisisCard';
import { CriticPhrase } from './CriticPhrase';
import { haptic } from '../../haptic';
import { PUNITIVE_MODE_ID, buildPunitiveSupport } from '../../../../shared/src/mode/modePlainWords';
import { buildChildSupport } from '../../../../shared/src/path/childSupport';
import { modeClinicalName } from '../../../../shared/src/mode/modeDisplayName';
import { SELF_MAP_LINK_EVENT, type SelfMapLinkTarget } from '../../../../shared/src/share/analytics';
import '../../styles/path.css';

const track = (to: SelfMapLinkTarget) => { void api.trackEvent(SELF_MAP_LINK_EVENT, { to }); };

/** Экран поддержки: Карающему Критику не отвечают, детскую часть в работу не зовут — фраза говорится себе,
 *  рядом человек. С карты открывается листом (CriticSheet), после дневника с Критиком — вместо «Запись сохранена». */
export function CriticContent({ modeId = PUNITIVE_MODE_ID, from, onBack, onMap, onSaid, crisis }: {
  modeId?: string; from: 'map' | 'diary'; onBack: () => void; onMap?: () => void; onSaid?: () => void; crisis?: boolean;
}) {
  const tr = useTr();
  // События у детской части свои: в /stats она не смешивается с Критиком.
  const who = modeId === PUNITIVE_MODE_ID ? 'critic' : 'child';
  const text = who === 'critic' ? buildPunitiveSupport(tr) : buildChildSupport(modeId, tr);
  const [open, setOpen] = useState<'breath' | 'help' | null>(null);
  useEffect(() => { track(from === 'map' ? who : 'critic_diary'); }, [from, who]);
  const act = (kind: 'breath' | 'help') => {
    haptic.tap();
    track(kind === 'breath' ? `${who}_breathe` : `${who}_help`);
    setOpen(kind);
  };
  return (
    <div className="pt-page">
      <PathHeader onBack={onBack} step={null} label="Закрыть" right={onMap
        ? <button type="button" className="ds-link pt-link" onClick={onMap}>Моя карта</button>
        : <span className="pt-head-step">Моя карта</span>} />
      <h1 className="pt-title">Вышел {modeClinicalName(modeId)}</h1>
      {from === 'diary' && <p className="pt-lead">Запись сохранена.</p>}
      <p className="pt-lead">{text.about}</p>
      {crisis && <CrisisCard surface="schema" />}
      <CriticPhrase modeId={modeId} title={text.title} phrase={text.phrase} onSaid={() => { track(`${who}_say`); onSaid?.(); }} />
      <div className="pt-end">
        <NeedPersonLink main onShow={() => track(`${who}_person`)} />
        <button type="button" className="ds-link pt-link" onClick={() => act('breath')}>Подышать одну минуту</button>
        <button type="button" className="ds-link ds-link--danger pt-link" onClick={() => act('help')}>Мне очень плохо</button>
      </div>
      {open === 'breath' && <QuickPracticeSheet id="breathing" caution={false} onClose={() => setOpen(null)} />}
      {open === 'help' && <CrisisContactsSheet onClose={() => setOpen(null)} />}
    </div>
  );
}

export function CriticSheet({ modeId = PUNITIVE_MODE_ID, onClose, onSaved }: { modeId?: string; onClose: () => void; onSaved?: () => void }) {
  const saved = useRef(false);
  const goBack = useHistorySheet(() => { onClose(); if (saved.current) onSaved?.(); });
  return (
    <FocusTrap label={modeClinicalName(modeId)}>
      <div ref={sheetEnter} className="ex2-screen">
        <CriticContent modeId={modeId} from="map" onBack={() => goBack()} onMap={() => goBack()} onSaid={() => { saved.current = true; }} />
      </div>
    </FocusTrap>
  );
}
