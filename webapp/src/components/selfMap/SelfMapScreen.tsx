import { useEffect, useMemo, useRef } from 'react';
import { PathHeader } from '../path/PathHeader';
import { PathMore } from '../path/PathMore';
import { usePathStep } from '../path/usePathStep';
import { MapFocusBlocks } from './MapFocusBlocks';
import { SelfAnswerRemove } from '../path/SelfAnswerRemove';
import { MapActions } from './MapActions';
import { MapDetails, type MapDetailsProps } from './MapDetails';
import type { MapFocus } from '../../../../shared/src/map/mapFocus';
import { glue } from '../../../../shared/src/utils/typo';
import { sheetEnter } from '../../hooks/openSheets';
import '../../styles/self-map.css';

/**
 * «Моя карта»: кто поддерживает, кто выходит вперёд, кого прикрывает — и одна главная кнопка.
 * Карта не рисуется руками, складывается из разборов; дорожки и схемы — под «Подробнее о карте».
 */
export function SelfMapScreen({ focus, refreshKey, lastAnswerId = null, onBack, onReply, onAnswerRemoved, onSupport, onNewCase, onPlan, ...details }: MapDetailsProps & {
  focus: MapFocus;
  refreshKey?: number;
  lastAnswerId?: number | null;
  onAnswerRemoved?: () => void;
  onBack: () => void;
  onReply: () => void;
  onSupport: () => void;
  onNewCase: () => void;
  onPlan: () => void;
}) {
  const { step } = usePathStep({ refreshKey });
  const pattern = useMemo(() => focus.pattern && glue(focus.pattern), [focus.pattern]);
  // После ответа себе карта перечиталась: новая фраза — наверху.
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => { if (refreshKey) page.current?.scrollIntoView?.({ block: 'start' }); }, [refreshKey]);
  return (
    <div ref={sheetEnter} className="ex2-screen">
      <div ref={page} className={step === 5 ? 'pt-page pt-page--plan' : 'pt-page'}>
        <PathHeader onBack={onBack} step={step} label="Закрыть" />
        <h1 className="pt-title">Моя карта</h1>
        {pattern && <p className="pt-lead">{pattern}</p>}
        <MapFocusBlocks focus={focus} remove={lastAnswerId !== null && onAnswerRemoved && (
          <SelfAnswerRemove id={lastAnswerId} onRemoved={onAnswerRemoved} className="sm-remove" />
        )} />
        <PathMore title="Подробнее о карте" body="sm-details">
          <MapDetails {...details} />
        </PathMore>
        <MapActions focus={focus} onReply={onReply} onSupport={onSupport} onNewCase={onNewCase}
          onPlan={step === 5 ? onPlan : undefined} done={step === 'done'} />
      </div>
    </div>
  );
}
