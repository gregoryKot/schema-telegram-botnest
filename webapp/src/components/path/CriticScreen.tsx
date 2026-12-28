import { useEffect, useState } from 'react';
import { PathHeader } from './PathHeader';
import { NeedPersonLink } from './NeedPersonLink';
import { QuickPracticeSheet } from '../practice/QuickPracticeSheet';
import { CrisisContactsSheet } from '../../sections/practice/CrisisContactsSheet';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { FocusTrap } from '../FocusTrap';
import { sheetEnter } from '../../hooks/openSheets';
import { useTr } from '../../utils/addressForm';
import { api } from '../../api';
import { haptic } from '../../haptic';
import { buildPunitiveSupport } from '../../../../shared/src/mode/modePlainWords';
import { modeClinicalName } from '../../../../shared/src/mode/modeDisplayName';
import { SELF_MAP_LINK_EVENT, type SelfMapLinkTarget } from '../../../../shared/src/share/analytics';
import '../../styles/path.css';

const track = (to: SelfMapLinkTarget) => { void api.trackEvent(SELF_MAP_LINK_EVENT, { to }); };

/** Экран про Карающего Критика: с ним не спорят, фраза говорится себе, рядом — человек.
 *  С карты открывается листом (CriticSheet), после дневника встаёт вместо «Запись сохранена». */
export function CriticContent({ from, onBack, onMap }: { from: 'map' | 'diary'; onBack: () => void; onMap?: () => void }) {
  const tr = useTr();
  const text = buildPunitiveSupport(tr);
  const [open, setOpen] = useState<'breath' | 'help' | null>(null);
  useEffect(() => { track(from === 'map' ? 'critic' : 'critic_diary'); }, [from]);
  const act = (kind: 'breath' | 'help') => {
    haptic.tap();
    track(kind === 'breath' ? 'critic_breathe' : 'critic_help');
    setOpen(kind);
  };
  return (
    <div className="pt-page">
      <PathHeader onBack={onBack} step={null} label="Закрыть" right={onMap
        ? <button type="button" className="ds-link pt-link" onClick={onMap}>Моя карта</button>
        : <span className="pt-head-step">Моя карта</span>} />
      <h1 className="pt-title">Вышел {modeClinicalName('punitive_critic')}</h1>
      {from === 'diary' && <p className="pt-lead">Запись сохранена.</p>}
      <p className="pt-lead">{text.about}</p>
      <div className="pt-field">
        <h2 className="pt-field-title">{text.title}</h2>
        <p>{text.phrase}</p>
      </div>
      <div className="pt-end">
        <NeedPersonLink main onShow={() => track('critic_person')} />
        <button type="button" className="ds-link pt-link" onClick={() => act('breath')}>Подышать одну минуту</button>
        <button type="button" className="ds-link ds-link--danger pt-link" onClick={() => act('help')}>Мне очень плохо</button>
      </div>
      {open === 'breath' && <QuickPracticeSheet id="breathing" caution={false} onClose={() => setOpen(null)} />}
      {open === 'help' && <CrisisContactsSheet onClose={() => setOpen(null)} />}
    </div>
  );
}

export function CriticSheet({ onClose }: { onClose: () => void }) {
  const goBack = useHistorySheet(onClose);
  return (
    <FocusTrap label="Карающий Критик">
      <div ref={sheetEnter} className="ex2-screen">
        <CriticContent from="map" onBack={() => goBack()} />
      </div>
    </FocusTrap>
  );
}
