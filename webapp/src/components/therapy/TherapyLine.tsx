import { useEffect } from 'react';
import type { TherapyNudgePlace } from '../../../../shared/src/analytics/therapyNudge';
import { ExternalLink } from '../../host/ExternalLink';
import { Limits } from '../art/NeedArt';
import { glue } from '../../../../shared/src/utils/typo';
import { trackTherapyNudge } from './trackTherapyNudge';
import { useTherapyBridgeTexts } from './useTherapyBridgeTexts';
import { useTherapyTarget } from './useTherapyTarget';
import '../../styles/therapy-bridge.css';

interface Props {
  place: TherapyNudgePlace;
  /** Строка для клиента без своего терапевта; клиенту с терапевтом — lineTherapist (он уже в терапии). */
  text: string;
  className?: string;
  /** Блоком со знаком, как предупреждение на входе (TherapyCaution compact), а не строкой по центру. */
  block?: boolean;
}

// Карточка TherapyNote (shared/src/components, без аналитики) стоит только в «Мне плохо» (FlashcardSteps): «если нужна
// терапия» на каждом шаге мешала бы пути «мне плохо прямо сейчас». Остальные места — эта строка с листом и событиями.
export function TherapyLine({ place, text, className, block }: Props) {
  const t = useTherapyBridgeTexts();
  const target = useTherapyTarget(place);
  const { hidden } = target;
  useEffect(() => {
    if (!hidden) trackTherapyNudge(place, 'shown');
  }, [place, hidden]);
  if (hidden) return null;
  const line = glue(target.connected ? t.lineTherapist : text);
  const link = target.write
    ? <ExternalLink className="th-link" href={target.write.url} onClick={target.write.onClick}>{t.linkWrite}</ExternalLink>
    : <button type="button" className="th-link" onClick={target.open}>{t.linkTalk}</button>;
  return (
    <>
      {block ? (
        <div className={`ds-aside th-caution th-caution--compact ${className ?? ''}`.trim()} role="note">
          <span className="th-caution-sign" aria-hidden="true"><Limits size="row" /></span>
          <p className="ds-aside-lead">{line}</p>
          <p className="th-caution-body">{link}</p>
        </div>
      ) : (
        <p className={className ? `th-line ${className}` : 'th-line'}>{line} {link}</p>
      )}
      {target.sheet}
    </>
  );
}
