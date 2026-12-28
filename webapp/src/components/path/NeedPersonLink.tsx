import { useState } from 'react';
import { ExternalLink } from '../../host/ExternalLink';
import { CrisisContactsSheet } from '../../sections/practice/CrisisContactsSheet';
import { useTherapyTarget } from '../therapy/useTherapyTarget';
import { trackTherapyNudge } from '../therapy/trackTherapyNudge';
import { PathMore } from './PathMore';
import { SoloLimits } from './SoloLimits';
import '../../styles/path.css';

/** «Мне нужен человек» — один элемент на все экраны пути: специалист, близкий и телефоны доверия.
 *  `main` — главной кнопкой экрана (экран про Карающего Критика). */
export function NeedPersonLink({ main = false, onShow }: { main?: boolean; onShow?: () => void } = {}) {
  const [open, setOpen] = useState(false);
  const target = useTherapyTarget('need_person');
  const show = () => { trackTherapyNudge('need_person', 'shown'); onShow?.(); setOpen(true); };
  return (
    <>
      <button type="button" className={main ? 'ds-btn ds-btn--lg pt-main' : 'ds-link pt-link'} onClick={show}>Мне нужен человек</button>
      {open && (
        <CrisisContactsSheet
          onClose={() => setOpen(false)}
          extra={(goBack) => target.hidden ? null : target.write ? (
            <ExternalLink className="ds-btn ds-btn--lg pt-person" href={target.write.url} onClick={target.write.onClick}>
              Написать терапевту
            </ExternalLink>
          ) : (
            <>
              <button type="button" className="ds-btn ds-btn--lg pt-person" onClick={() => goBack(target.open)}>
                {target.connected ? 'Мой терапевт' : 'Поговорить со специалистом'}
              </button>
              {!target.connected && (
                <PathMore title="Что можно самостоятельно, а когда нужен специалист" body="pt-limits-body">
                  <SoloLimits />
                </PathMore>
              )}
            </>
          )}
        />
      )}
      {target.sheet}
    </>
  );
}
